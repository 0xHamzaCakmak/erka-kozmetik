import type { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { staff, audit } from "../../../server/auth";
import { rows, transaction } from "../../../server/db";
import { origin, handle, json, fail } from "../../../server/http";
import { types } from "../../../product-meta.json";

const text = (max: number) => z.string().trim().min(1).max(max);
const positive = z.coerce.number().int().positive().max(2147483647);
const measure = z.union([z.literal("").transform(() => null), positive]);
const common = {
  revision: z.coerce.number().int().min(0),
  published: z.enum(["0", "1"]).transform((x) => x === "1"),
  description_tr: z.string().trim().max(1500),
  description_en: z.string().trim().max(1500),
};
const sku = text(40).regex(/^[A-Za-z0-9._-]+$/);
const schema = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("brand"),
    name: text(120),
    sort_order: z.coerce.number().int().min(0).max(999999),
    original: z.union([z.literal(""), positive]),
  }),
  z.object({
    ...common,
    kind: z.literal("product"),
    original: z.union([z.literal(""), sku]),
    sku,
    barcode: z
      .string()
      .trim()
      .regex(/^(?:\d{8,14})?$/)
      .transform((x) => x || null),
    brand_id: positive,
    category_id: z.coerce.number().int().min(21).max(37),
    product_type: text(64).refine((k) => Object.hasOwn(types, k)),
    name_tr: text(250),
    name_en: text(250),
    units_per_case: measure,
    cases_per_pallet: measure,
    units_per_pallet: measure,
    case_grams: measure,
  }),
]);

async function prepare(file: File, logo: boolean) {
  if (file.size > 5 * 1024 * 1024) fail(413, "size");
  const buffer = Buffer.from(await file.arrayBuffer());
  const kind =
    buffer[0] === 0xff && buffer[1] === 0xd8
      ? "jpeg"
      : buffer.readUInt8(0) === 137
        ? "png"
        : buffer.toString("ascii", 0, 4) === "RIFF"
          ? "webp"
          : null;
  if (!kind) fail(422, "image");
  try {
    const source = sharp(buffer, {
      limitInputPixels: 24000000,
      failOn: "error",
    });
    const meta = await source.metadata();
    if (meta.format !== kind || (meta.pages ?? 1) > 1) throw Error();
    const limit = logo ? 600 : 1200;
    return await source
      .rotate()
      .resize(limit, limit, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90 })
      .toBuffer();
  } catch {
    fail(422, "image");
  }
}

export function POST(r: NextRequest) {
  return handle(async () => {
    origin(r, 5400000);
    const user = await staff(r);
    if (user.role === "sales") fail(403, "role");
    const form = await r.formData().catch(() => fail(422, "invalid"));
    const result = schema.safeParse(Object.fromEntries(form));
    if (!result.success) fail(422, "invalid");
    const data = result.data;
    const isBrand = data.kind === "brand";
    if (Boolean(data.original) !== Boolean(data.revision))
      fail(422, "revision");
    const file = form.get("file");
    const image =
      file instanceof File && file.size ? await prepare(file, isBrand) : null;
    const table = isBrand ? "brands" : "products",
      field = isBrand ? "logo" : "image",
      key = isBrand ? "id" : "sku";
    try {
      const saved = await transaction(async (c) => {
        const { original, revision, kind, ...values } = data;
        const fields: Record<string, unknown> = { ...values };
        let previous: string | null = null;
        if (original) {
          const [current] = await rows<{
            revision: number;
            path: string | null;
            units_per_case?: number;
            cases_per_pallet?: number;
            units_per_pallet?: number;
          }>(
            `SELECT *,${field} path FROM ${table} WHERE ${key}=? FOR UPDATE`,
            [original],
            c,
          );
          if (!current || current.revision !== revision) fail(409, "refresh");
          previous = current.path;
          fields.revision = revision + 1;
          if (
            !isBrand &&
            data.units_per_case &&
            data.cases_per_pallet &&
            data.units_per_pallet &&
            data.units_per_case * data.cases_per_pallet !==
              data.units_per_pallet &&
            (data.units_per_case !== current.units_per_case ||
              data.cases_per_pallet !== current.cases_per_pallet ||
              data.units_per_pallet !== current.units_per_pallet)
          )
            fail(422, "pallet");
        } else if (
          !isBrand &&
          data.units_per_case &&
          data.cases_per_pallet &&
          data.units_per_pallet &&
          data.units_per_case * data.cases_per_pallet !== data.units_per_pallet
        )
          fail(422, "pallet");
        if (image) {
          const id = randomUUID();
          await c.execute(
            "INSERT INTO catalogue_images(id,payload) VALUES(?,?)",
            [id, image],
          );
          fields[field] = "/api/catalogue/?image=" + id;
        } else if (form.get("remove") === "1") fields[field] = null;
        let target = original;
        if (original)
          await c.query(`UPDATE ${table} SET ? WHERE ${key}=?`, [
            fields,
            original,
          ]);
        else {
          const [res] = await c.query<import("mysql2").ResultSetHeader>(
            `INSERT INTO ${table} SET ?`,
            [fields],
          );
          target = isBrand ? res.insertId : data.sku;
        }
        if (field in fields && previous?.startsWith("/api/catalogue/?image="))
          await c.execute("DELETE FROM catalogue_images WHERE id=?", [
            previous.split("=")[1],
          ]);
        await audit(
          c,
          user.id,
          kind + (original ? ".edit" : ".create"),
          String(target),
          {
            published: data.published,
            image: field in fields,
            name: isBrand ? data.name : data.sku,
          },
        );
        return isBrand ? target : data.sku;
      });
      revalidatePath("/", "layout");
      return json({ ok: true, key: saved });
    } catch (e) {
      if ((e as { code?: string }).code === "ER_DUP_ENTRY")
        fail(409, isBrand ? "brandExists" : "productExists");
      if ((e as { code?: string }).code === "ER_NO_REFERENCED_ROW_2")
        fail(422, "invalid");
      throw e;
    }
  });
}
export function GET(r: NextRequest) {
  return handle(async () => {
    const id = r.nextUrl.searchParams.get("image");
    if (!id || !z.uuid().safeParse(id).success) fail(404, "missing");
    const path = "/api/catalogue/?image=" + id;
    const [media] = await rows<{ payload: Buffer; visible: number }>(
      `SELECT payload,(EXISTS(SELECT 1 FROM brands WHERE logo=? AND published=1)
     OR EXISTS(SELECT 1 FROM products p JOIN brands b ON b.id=p.brand_id WHERE p.image=? AND p.published=1 AND b.published=1)) visible
      FROM catalogue_images WHERE id=?`,
      [path, path, id],
    );
    if (!media) fail(404, "missing");
    if (!media.visible && (await staff(r)).role === "sales") fail(403, "role");
    return new Response(new Uint8Array(media.payload), {
      headers: {
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-cache",
      },
    });
  });
}
