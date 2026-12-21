import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { rows, transaction } from "./db";
import { staff, login, logout, audit, changePassword } from "./auth";
import { fail, json, origin } from "./http";
import { pages } from "../content.json";
export async function dashboard(r: NextRequest) {
  const user = await staff(r);
  const view = r.nextUrl.searchParams.get("view");
  if (view === "profile") return json({ user, items: [] });
  if (view === "audit") {
    if (user.role !== "admin") fail(403, "role");
    return json({
      user,
      items: await rows(
        "SELECT a.*,s.username FROM audit a JOIN staff s ON a.staff_id=s.id ORDER BY a.id DESC LIMIT 100",
      ),
    });
  }
  if (view === "content") {
    if (user.role === "sales") fail(403, "role");
    return json({
      user,
      items: await rows(
        "SELECT code,revision,content FROM pages ORDER BY code",
      ),
      versions: await rows(
        "SELECT code,revision,created_at FROM page_versions ORDER BY revision DESC LIMIT 500",
      ),
      brands: await rows("SELECT * FROM brands ORDER BY id"),
    });
  }
  if (user.role === "editor") return json({ user, items: [] });
  const page = Math.max(
    0,
    Math.min(
      100000,
      Math.floor(Number(r.nextUrl.searchParams.get("page")) || 0),
    ),
  );
  const queue = r.nextUrl.searchParams.get("queue") || "";
  const items = await rows(
    `SELECT e.ref,e.kind,e.queue,e.locale,e.details,e.state,e.created_at,e.first_reply,e.due_at,e.owner_id,e.revision,a.filename,a.scan,(SELECT COUNT(*) FROM outbox o WHERE o.ref=e.ref AND delivered IS NULL) pending FROM enquiries e LEFT JOIN attachments a ON e.ref=a.ref WHERE (?='' OR e.queue=?) ORDER BY e.created_at DESC,e.ref LIMIT 51 OFFSET ?`,
    [queue, queue, page * 50],
  );
  return json({
    user,
    items: items.slice(0, 50),
    more: items.length > 50,
    owners: await rows(
      "SELECT id,username FROM staff WHERE active=1 AND role<>'editor'",
    ),
  });
}
const action = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("login"),
    username: z.string().max(120),
    password: z.string().max(256),
    code: z.string().max(8).default(""),
  }),
  z.object({ action: z.literal("logout") }),
  z.object({
    action: z.literal("password"),
    current: z.string().min(1).max(256),
    next: z.string().max(256),
    setup: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  }),
  z.object({
    action: z.literal("restore"),
    code: z.string().length(3),
    revision: z.number().int(),
    version: z.number().int(),
  }),
  z.object({
    action: z.literal("update"),
    ref: z.string().regex(/^ERKA-[0-9A-F]{20}$/),
    revision: z.number().int(),
    state: z.enum([
      "new",
      "review",
      "replied",
      "quoted",
      "waiting",
      "won",
      "lost",
      "sent",
      "closed",
      "spam",
    ]),
    owner: z.number().int().positive().nullable(),
  }),
  z.object({
    action: z.literal("page"),
    code: z.string().length(3),
    revision: z.number().int(),
    content: z.array(
      z.tuple([
        z.string(),
        z.string().trim().min(1).max(4000),
        z.string().trim().min(1).max(4000),
      ]),
    ),
  }),
  z.object({
    action: z.literal("brand"),
    name: z.string().trim().min(1).max(120),
    published: z.boolean(),
  }),
]);
export async function mutate(r: NextRequest) {
  origin(r, 150000);
  const parsed = action.safeParse(await r.json().catch(() => null));
  if (!parsed.success) fail(422, "invalid");
  const data = parsed.data;
  if (data.action === "login")
    return login(r, data.username, data.password, data.code);
  if (data.action === "logout") return logout(r);
  if (data.action === "password")
    return changePassword(r, data.current, data.next, data.setup);
  const user = await staff(r);
  await transaction(async (c) => {
    if (data.action === "update") {
      if (user.role === "editor") fail(403, "role");
      const [record] = await rows<{ revision: number; kind: string }>(
        "SELECT revision,kind FROM enquiries WHERE ref=? FOR UPDATE",
        [data.ref],
        c,
      );
      if (!record || record.revision !== data.revision) fail(409, "refresh");
      if (
        data.owner &&
        !(
          await rows(
            "SELECT id FROM staff WHERE id=? AND active=1 AND role<>'editor'",
            [data.owner],
            c,
          )
        ).length
      )
        fail(422, "owner");
      if (data.state === "sent" && record.kind !== "catalogue")
        fail(422, "state");
      await c.execute(
        "UPDATE enquiries SET state=?,owner_id=?,revision=revision+1,first_reply=IF(?='replied',COALESCE(first_reply,UTC_TIMESTAMP(3)),first_reply) WHERE ref=?",
        [data.state, data.owner, data.state, data.ref],
      );
      await audit(c, user.id, "update", data.ref, {
        state: data.state,
        owner: data.owner,
      });
    } else {
      if (user.role === "sales") fail(403, "role");
      if (data.action === "brand") {
        await c.execute(
          "INSERT INTO brands(name,published) VALUES(?,?) ON DUPLICATE KEY UPDATE published=?",
          [data.name, data.published, data.published],
        );
        await audit(c, user.id, "brand", data.name, {
          published: data.published,
        });
      } else {
        const content =
          data.action === "restore"
            ? (
                await rows<{ content: string[][] }>(
                  "SELECT content FROM page_versions WHERE code=? AND revision=?",
                  [data.code, data.version],
                  c,
                )
              )[0]?.content
            : data.content;
        if (!content) fail(404, "missing");
        const template = pages.find((p) => p.id === data.code);
        if (
          !template ||
          template.rows.length !== content.length ||
          template.rows.some((r, i) => r[0] !== content[i][0])
        )
          fail(422, "invalid");
        const [row] = await rows<{ revision: number }>(
          "SELECT revision FROM pages WHERE code=? FOR UPDATE",
          [data.code],
          c,
        );
        if (!row || data.revision !== row.revision) fail(409, "refresh");
        await c.execute(
          "INSERT INTO page_versions SELECT code,revision,content,?,UTC_TIMESTAMP() FROM pages WHERE code=?",
          [user.id, data.code],
        );
        await c.execute(
          "UPDATE pages SET content=?,revision=revision+1 WHERE code=?",
          [JSON.stringify(content), data.code],
        );
        if (data.code.startsWith("K"))
          await c.execute(
            "UPDATE categories SET name_tr=?,name_en=? WHERE code=?",
            [content[0][1], content[0][2], data.code],
          );
        await audit(c, user.id, data.action, data.code, {
          revision: row.revision + 1,
        });
      }
    }
  });
  if (data.action !== "update") revalidatePath("/", "layout");
  return json({ ok: true });
}
export async function download(r: NextRequest) {
  const u = await staff(r);
  if (u.role === "editor") fail(403, "role");
  const ref = r.nextUrl.searchParams.get("ref");
  const file = await transaction(async (c) => {
    const [f] = await rows<{ filename: string; payload: Buffer }>(
      "SELECT filename,payload FROM attachments WHERE ref=? AND scan='clean'",
      [ref],
      c,
    );
    if (!f || !ref) fail(404, "missing");
    await audit(c, u.id, "download", ref);
    return f;
  });
  return new Response(new Uint8Array(file.payload), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        "attachment; filename*=UTF-8''" + encodeURIComponent(file.filename),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
