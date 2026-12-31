import { spawn } from "node:child_process";
import nodemailer from "nodemailer";
import { db, rows } from "../src/server/db";
const env = process.env;
function scan(data: Buffer): Promise<number | null> {
  return new Promise((resolve) => {
    const child = spawn(env.CLAMDSCAN!, ["--no-summary", "-"], {
      windowsHide: true,
      timeout: 45000,
      stdio: ["pipe", "ignore", "ignore"],
    });
    child.on("error", () => resolve(null));
    child.stdin.on("error", () => resolve(null));
    child.on("close", (code) => resolve(code));
    child.stdin.end(data);
  });
}
async function run() {
  const c = await db().getConnection();
  try {
    const [lock] = await rows<{ ok: number }>(
      "SELECT GET_LOCK('erka_worker',0) ok",
      [],
      c,
    );
    if (!lock.ok) return;
    await c.query("DELETE FROM sessions WHERE expires_at<UTC_TIMESTAMP()");
    await c.query("DELETE FROM throttles WHERE expires_at<UTC_TIMESTAMP()");
    for (const [event, col] of [
      ["warning", "warn_at"],
      ["overdue", "due_at"],
    ]) {
      await c.execute(
        "INSERT INTO outbox(ref,event,available) SELECT ref,?,UTC_TIMESTAMP() FROM enquiries WHERE " +
          col +
          "<=UTC_TIMESTAMP() AND first_reply IS NULL AND state NOT IN ('closed','spam','lost','won','sent') ON DUPLICATE KEY UPDATE event=outbox.event",
        [event],
      );
    }
    if (env.CLAMDSCAN) {
      const files = await rows<{ ref: string }>(
        "SELECT ref FROM attachments WHERE scan='pending' LIMIT 10",
        [],
        c,
      );
      for (const { ref } of files) {
        const [file] = await rows<{ payload: Buffer }>(
          "SELECT payload FROM attachments WHERE ref=?",
          [ref],
          c,
        );
        const result = await scan(file.payload);
        if (result === 0 || result === 1)
          await c.execute("UPDATE attachments SET scan=? WHERE ref=?", [
            result === 0 ? "clean" : "rejected",
            ref,
          ]);
        else
          console.warn("Scanner unavailable. Attachment remains quarantined.");
      }
    } else console.log("Scanning inactive. Quarantine retained.");
    if (
      !env.SMTP_HOST ||
      !env.SMTP_USER ||
      !env.SMTP_PASSWORD ||
      !env.MAIL_FROM
    ) {
      console.log("SMTP inactive. Queue retained.");
      return;
    }
    const port = Number(env.SMTP_PORT || 587);
    const transport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: true,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
      connectionTimeout: 10000,
      socketTimeout: 20000,
    });
    const jobs = await rows<{
      id: number;
      ref: string;
      queue: string;
      event: string;
      details: { email: string };
      locale: string;
      attempts: number;
      first_reply: Date | null;
      state: string;
    }>(
      "SELECT o.id,o.event,o.attempts,e.ref,e.queue,e.details,e.locale,e.first_reply,e.state FROM outbox o JOIN enquiries e ON o.ref=e.ref WHERE o.delivered IS NULL AND o.available<=UTC_TIMESTAMP() ORDER BY o.id LIMIT 25",
      [],
      c,
    );
    for (const job of jobs) {
      const customer = job.event === "received";
      const to = customer
        ? job.details.email
        : job.event === "overdue"
          ? env.MANAGER_EMAIL
          : env[job.queue.toUpperCase() + "_EMAIL"];
      if (
        !customer &&
        job.event !== "team" &&
        (job.first_reply ||
          ["closed", "spam", "sent", "won", "lost"].includes(job.state))
      ) {
        await c.execute("DELETE FROM outbox WHERE id=? AND delivered IS NULL", [
          job.id,
        ]);
        continue;
      }
      try {
        if (!to) throw Error("Missing recipient");
        await transport.sendMail({
          from: env.MAIL_FROM,
          to,
          subject: "ERKA • " + job.ref,
          text:
            (customer
              ? ((
                  {
                    tr: "Talebiniz kaydedildi. Referans numaranız",
                    ru: "Ваш запрос зарегистрирован. Номер обращения",
                    ar: "تم تسجيل طلبك. الرقم المرجعي",
                  } as Record<string, string>
                )[job.locale] ?? "Your enquiry was recorded. Reference")
              : job.queue + " / " + job.event) +
            " " +
            job.ref,
        });
        await c.execute(
          "UPDATE outbox SET delivered=UTC_TIMESTAMP() WHERE id=?",
          [job.id],
        );
      } catch {
        await c.execute(
          "UPDATE outbox SET attempts=attempts+1,available=TIMESTAMPADD(MINUTE,?,UTC_TIMESTAMP()) WHERE id=?",
          [Math.min(1440, 2 ** Math.min(11, job.attempts)), job.id],
        );
        console.warn("Notification deferred", job.id);
      }
    }
  } finally {
    await c.query("SELECT RELEASE_LOCK('erka_worker')");
    c.release();
  }
}
run()
  .catch((e) => {
    console.error("Worker error", e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => db().end());
