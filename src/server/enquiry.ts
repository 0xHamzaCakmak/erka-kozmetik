import { z } from "zod";
import { randomBytes } from "node:crypto";
import { rows, transaction } from "./db";
import { inspect } from "./files";
import { deadlines } from "./calendar";
import { fail, hash, json, origin, throttle } from "./http";
const text = (max: number) => z.string().trim().min(2).max(max);
const optional = (max: number) => z.string().trim().max(max).default("");
const schema = z
  .object({
    kind: z.enum(["quote", "wholesale", "catalogue"]),
    locale: z.enum(["tr", "en"]),
    company: text(150),
    contact: text(100),
    email: z.string().trim().email().max(254),
    country: text(100),
    destination: optional(100),
    city: optional(120),
    phone: optional(35),
    brand: optional(120),
    category: optional(2),
    channel: optional(40),
    item: optional(250),
    quantity: optional(24),
    unit: optional(1),
    language: optional(12),
    notes: optional(2000),
    barcode: optional(32),
    frequency: optional(80),
    discuss: optional(3),
  })
  .strict();
export const domestic = (s: string) =>
  ["tr", "turkiye", "turkey", "tur", "türkiye"].includes(
    s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""),
  );
export async function submit(r: Request) {
  origin(r, 10700000);
  await throttle(r, "submit", 30);
  const key = r.headers.get("idempotency-key");
  if (!key || !z.uuid().safeParse(key).success) fail(400, "key");
  const form = await r.formData().catch(() => fail(400, "form"));
  const files = form.getAll("list");
  if (files.length > 1) fail(422, "file");
  form.delete("list");
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) fail(422, "invalid");
  const { kind, locale, ...info } = parsed.data;
  const f = files[0];
  const hasFile = f instanceof File && !!f.name;
  const category = info.category ? Number(info.category) : null;
  if (
    category !== null &&
    (!Number.isInteger(category) || category < 21 || category > 37)
  )
    fail(422, "category");
  const quantity = Number(info.quantity);
  if (
    info.quantity &&
    (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e12)
  )
    fail(422, "quantity");
  if (kind === "catalogue") {
    if (
      !category ||
      !["English", "Türkçe"].includes(info.language) ||
      hasFile ||
      info.phone
    )
      fail(422, "invalid");
  } else if (kind === "wholesale") {
    if (
      !domestic(info.country) ||
      !category ||
      info.city.length < 2 ||
      ![
        "chain",
        "market",
        "wholesaler",
        "dealer",
        "exporter",
        "online",
        "other",
      ].includes(info.channel)
    )
      fail(422, "invalid");
    if (info.discuss !== "yes" && !(quantity >= 1)) fail(422, "pallet");
    info.unit = "2";
    info.destination = "TR";
  } else {
    if (
      info.destination.length < 2 ||
      !["0", "1", "2", "3", "4"].includes(info.unit)
    )
      fail(422, "invalid");
    if (
      (!hasFile || info.item || info.quantity) &&
      (!quantity || info.item.length < 2)
    )
      fail(422, "product");
    if (info.unit === "2" && quantity && quantity < 1) fail(422, "pallet");
  }
  const attachment = hasFile ? await inspect(f) : null;
  const queue =
    kind === "catalogue"
      ? "catalogue"
      : domestic(info.destination)
        ? "domestic"
        : "export";
  const payload = JSON.stringify(info);
  const fingerprint = hash(
    JSON.stringify([
      kind,
      locale,
      payload,
      attachment?.filename,
      attachment && hash(attachment.data),
    ]),
  );
  const now = new Date(),
    [warn, due] = deadlines(now);
  const ref = "ERKA-" + randomBytes(10).toString("hex").toUpperCase();
  try {
    await transaction(async (c) => {
      const [notice] = await rows<{ revision: number }>(
        "SELECT revision FROM pages WHERE code='P17'",
        [],
        c,
      );
      await c.execute(
        "INSERT INTO enquiries(ref,request_key,fingerprint,kind,queue,locale,details,category_id,notice,created_at,warn_at,due_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
        [
          ref,
          key,
          fingerprint,
          kind,
          queue,
          locale,
          payload,
          category,
          "P17-v" + notice.revision,
          now,
          warn,
          due,
        ],
      );
      if (attachment)
        await c.execute(
          "INSERT INTO attachments(ref,filename,payload) VALUES(?,?,?)",
          [ref, attachment.filename, attachment.data],
        );
      await c.execute(
        "INSERT INTO outbox(ref,event,available) VALUES(?,'received',UTC_TIMESTAMP()),(?,'team',UTC_TIMESTAMP())",
        [ref, ref],
      );
    });
    return json({ ref }, 201);
  } catch (e) {
    if ((e as { code?: string }).code !== "ER_DUP_ENTRY") throw e;
    const [existing] = await rows<{ ref: string; fingerprint: string }>(
      "SELECT ref,fingerprint FROM enquiries WHERE request_key=?",
      [key],
    );
    if (!existing || existing.fingerprint !== fingerprint)
      fail(409, "duplicate");
    return json({ ref: existing.ref });
  }
}
