"use client";
import { useState, useEffect } from "react";
import { links } from "../../model";
type User = { username: string; id: number; role: string };
type RecordRow = {
  ref: string;
  kind: string;
  queue: string;
  state: string;
  details: Record<string, string>;
  created_at: string;
  owner_id: number | null;
  revision: number;
  filename: string;
  scan: string;
  pending: number;
  due_at: string;
  first_reply: string;
};
type Page = { code: string; revision: number; content: string[][] };
type Brand = { name: string; published: number };
type Log = {
  id: number;
  username: string;
  action: string;
  target: string;
  at_time: string;
};
const states = {
  new: "Yeni",
  review: "İncelemede",
  replied: "İlk yanıt verildi",
  quoted: "Teklif verildi",
  waiting: "Beklemede",
  won: "Kazanıldı",
  lost: "Kaybedildi",
  sent: "Katalog iletildi",
  closed: "Kapandı",
  spam: "Spam",
};
const queues = {
  domestic: "Yurt içi",
  export: "İhracat",
  catalogue: "Katalog",
};
const labels: Record<string, string> = {
  company: "Firma",
  contact: "Yetkili",
  email: "E-posta",
  phone: "Telefon",
  country: "Ülke",
  city: "Şehir",
  destination: "Varış",
  category: "Kategori",
  brand: "Marka",
  item: "Ürün",
  quantity: "Miktar",
  unit: "Birim",
  language: "Dil",
  channel: "Kanal",
  notes: "Notlar",
  barcode: "Barkod",
  frequency: "Sıklık",
  discuss: "Miktar görüşülecek",
};
const date = (s: string) =>
  new Date(s).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
export default function Admin() {
  const [setup, setSetup] = useState("");
  const [data, set] = useState<{
    user: User;
    items: unknown[];
    owners: User[];
    more: boolean;
    brands: Brand[];
    versions: { code: string; revision: number; created_at: string }[];
  } | null>();
  const [view, select] = useState("sales"),
    [q, filter] = useState(""),
    [page, number] = useState(0);
  const [notice, msg] = useState(""),
    [busy, lock] = useState(false);
  async function refresh(next = view, queue = q, index = page) {
    const r = await fetch(
      "/api/admin/?view=" + next + "&queue=" + queue + "&page=" + index,
      { cache: "no-store" },
    );
    if (r.status === 401) {
      set(null);
      return;
    }
    if (!r.ok) throw Error("Veriler alınamadı.");
    const json = await r.json();
    if (json.user.role === "editor" && next === "sales")
      return refresh("content");
    select(next);
    filter(queue);
    number(index);
    set(json);
  }
  useEffect(() => {
    const match = /^#setup=([a-f0-9]{64})$/.exec(location.hash);
    if (match) {
      setSetup(match[1]);
      return;
    }
    refresh().catch(() => {
      msg("Bağlantı kurulamadı.");
      set(null);
    });
  }, []);
  async function save(action: string, values: object = {}) {
    lock(true);
    msg("");
    try {
      const r = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...values }),
      });
      if (!r.ok) {
        if (r.status === 401) set(null);
        if (action === "password" && (r.status === 403 || r.status === 422)) {
          msg(
            r.status === 422
              ? "Yeni şifrenizi kontrol edin."
              : setup
                ? "Geçici şifre hatalı veya bağlantı geçersiz."
                : "Mevcut şifre yanlış.",
          );
          return;
        }
        msg(
          r.status === 409
            ? "Kayıt değişti. Yenileyin."
            : r.status === 401
              ? "Oturumu ve giriş bilgilerinizi kontrol edin."
              : r.status === 429
                ? "Çok fazla deneme. Daha sonra tekrar deneyin."
                : "İşlem tamamlanamadı.",
        );
        return;
      }
      if (action === "logout" || action === "password") {
        if (action === "password") {
          setSetup("");
          history.replaceState(null, "", location.pathname);
          msg("Şifreniz değiştirildi. Yeni şifrenizle giriş yapın.");
        }
        select("sales");
        filter("");
        number(0);
        set(null);
        return;
      }
      await refresh(action === "login" ? "sales" : view);
      if (action !== "login") msg("Kaydedildi.");
    } catch {
      msg("Bağlantı kurulamadı.");
    } finally {
      lock(false);
    }
  }
  function show(v: string, q = "", p = 0) {
    msg("");
    refresh(v, q, p).catch(() => msg("Yenileme başarısız."));
  }
  return (
    <main className="console">
      <div className="wrap">
        <div className="between">
          <a href="/tr/">
            <img src="/logo.png" width="130" height="42" alt="ERKA" />
          </a>
          {data && (
            <button onClick={() => save("logout")}>
              {data.user.username} · Çıkış
            </button>
          )}
        </div>
        {notice && <p role="status">{notice}</p>}
        {setup ? (
          <Profile
            user={{ username: "erka-admin", role: "admin", id: 0 }}
            initial
            busy={busy}
            submit={(values) => save("password", { ...values, setup })}
          />
        ) : data === undefined ? (
          <p>Yükleniyor…</p>
        ) : !data ? (
          <form
            className="access"
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              save("login", Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <h1>Yönetici girişi</h1>
            <label>
              Kullanıcı adı
              <input name="username" autoComplete="username" required />
            </label>
            <label>
              Parola
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
              />
            </label>
            <details>
              <summary>İki aşamalı doğrulama kullananlar</summary>
              <label>
                Doğrulama kodu
                <input
                  name="code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                />
              </label>
            </details>
            <button disabled={busy} className="btn">
              Giriş yap
            </button>
          </form>
        ) : (
          <>
            <div className="actions tabs">
              {Object.entries({
                sales: "Talepler",
                content: "İçerik ve markalar",
                audit: "İşlem geçmişi",
                profile: "Profil",
              })
                .filter(
                  ([v]) =>
                    v === "profile" ||
                    data.user.role === "admin" ||
                    (data.user.role === "editor"
                      ? v === "content"
                      : v === "sales"),
                )
                .map(([v, title]) => (
                  <button
                    key={v}
                    onClick={() => show(v)}
                    className={view === v ? "btn" : "btn outline"}
                  >
                    {title}
                  </button>
                ))}
            </div>
            {view === "profile" ? (
              <Profile
                user={data.user}
                busy={busy}
                submit={(values) => save("password", values)}
              />
            ) : view === "sales" ? (
              <>
                <div className="between">
                  <h1>Satış talepleri</h1>
                  <select
                    aria-label="Kuyruk"
                    value={q}
                    onChange={(e) => show(view, e.target.value)}
                  >
                    <option value="">Tüm kuyruklar</option>
                    {Object.entries(queues).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                {!data.items.length && <p>Bu kuyrukta talep bulunmuyor.</p>}
                {(data.items as RecordRow[]).map((x) => (
                  <details key={x.ref + "-" + x.revision}>
                    <summary>
                      <span>
                        {x.details.company} ·{" "}
                        {queues[x.queue as keyof typeof queues]} ·{" "}
                        {states[x.state as keyof typeof states]}
                        <small>
                          {x.ref} · {date(x.created_at)}
                        </small>
                      </span>
                    </summary>
                    <div className="record">
                      <dl>
                        {Object.entries(x.details)
                          .filter(([, v]) => v)
                          .map(([k, v]) => (
                            <div key={k}>
                              <dt>{labels[k]}</dt>
                              <dd>
                                {k === "category"
                                  ? links[+v]?.name[0]
                                  : k === "unit"
                                    ? [
                                        "Koli",
                                        "Adet",
                                        "Palet",
                                        "Tır",
                                        "Konteyner",
                                      ][+v]
                                    : v}
                              </dd>
                            </div>
                          ))}
                      </dl>
                      <div>
                        <p>
                          {x.kind === "quote"
                            ? "Teklif"
                            : x.kind === "wholesale"
                              ? "Toptan satış"
                              : "Katalog"}{" "}
                          · Bekleyen bildirim {x.pending}
                        </p>
                        {x.first_reply ? (
                          <p>İlk yanıt {date(x.first_reply)}</p>
                        ) : (
                          x.due_at && <p>Yanıt hedefi {date(x.due_at)}</p>
                        )}
                        {x.filename &&
                          (x.scan === "clean" ? (
                            <a
                              className="link"
                              href={"/api/attachment/?ref=" + x.ref}
                            >
                              {x.filename}
                            </a>
                          ) : (
                            <p>
                              {x.filename} ·{" "}
                              {x.scan === "pending"
                                ? "Tarama bekliyor"
                                : "Reddedildi"}
                            </p>
                          ))}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            save("update", {
                              ref: x.ref,
                              state: f.get("state"),
                              owner: Number(f.get("owner")) || null,
                              revision: x.revision,
                            });
                          }}
                        >
                          <label>
                            Durum
                            <select name="state" defaultValue={x.state}>
                              {Object.entries(states)
                                .filter(
                                  ([k]) =>
                                    k !== "sent" || x.kind === "catalogue",
                                )
                                .map(([k, v]) => (
                                  <option key={k} value={k}>
                                    {v}
                                  </option>
                                ))}
                            </select>
                          </label>
                          <label>
                            Sorumlu
                            <select
                              name="owner"
                              defaultValue={x.owner_id || ""}
                            >
                              <option value="">Atanmadı</option>
                              {data.owners.map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.username}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button disabled={busy} className="btn">
                            Güncelle
                          </button>
                        </form>
                      </div>
                    </div>
                  </details>
                ))}
                <div className="between">
                  {page > 0 && (
                    <button onClick={() => show(view, q, page - 1)}>
                      Önceki
                    </button>
                  )}
                  {data.more && (
                    <button onClick={() => show(view, q, page + 1)}>
                      Sonraki
                    </button>
                  )}
                </div>
              </>
            ) : view === "content" ? (
              <>
                <h1>İçerik yönetimi</h1>
                <details>
                  <summary>Markalar</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save("brand", {
                        name: new FormData(e.currentTarget).get("name"),
                        published: true,
                      });
                    }}
                  >
                    <label>
                      Yeni marka
                      <input required name="name" maxLength={120} />
                    </label>
                    <button disabled={busy} className="btn">
                      Ekle ve yayınla
                    </button>
                  </form>
                  {data.brands.map((b) => (
                    <div className="between" key={b.name}>
                      {b.name}
                      <button
                        disabled={busy}
                        onClick={() =>
                          save("brand", {
                            name: b.name,
                            published: !b.published,
                          })
                        }
                      >
                        {b.published ? "Gizle" : "Yayınla"}
                      </button>
                    </div>
                  ))}
                </details>
                {(data.items as Page[]).map((p) => (
                  <details key={p.code + p.revision}>
                    <summary>
                      {p.code} · {p.content[0][1]}
                    </summary>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        save("page", {
                          code: p.code,
                          revision: p.revision,
                          content: p.content.map(([k], i) => [
                            k,
                            f.get("tr" + i),
                            f.get("en" + i),
                          ]),
                        });
                      }}
                    >
                      {data.versions.some((v) => v.code === p.code) && (
                        <label>
                          Önceki sürümler
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              const version = Number(e.target.value);
                              e.target.value = "";
                              if (
                                version &&
                                confirm("Seçilen sürüm yeniden yayınlansın mı?")
                              )
                                save("restore", {
                                  code: p.code,
                                  revision: p.revision,
                                  version,
                                });
                            }}
                          >
                            <option value="">Sürüm seçin</option>
                            {data.versions
                              .filter((v) => v.code === p.code)
                              .map((v) => (
                                <option key={v.revision} value={v.revision}>
                                  {v.revision} · {date(v.created_at)}
                                </option>
                              ))}
                          </select>
                        </label>
                      )}
                      {p.content.map(([k, tr, en], i) => (
                        <div key={i} className="record full">
                          <label>
                            {k} · TR
                            <textarea
                              required
                              name={"tr" + i}
                              defaultValue={tr}
                            />
                          </label>
                          <label>
                            {k} · EN
                            <textarea
                              required
                              name={"en" + i}
                              defaultValue={en}
                            />
                          </label>
                        </div>
                      ))}
                      <button className="btn" disabled={busy}>
                        Kaydet ve yayınla
                      </button>
                    </form>
                  </details>
                ))}
              </>
            ) : (
              <>
                <h1>İşlem geçmişi</h1>
                {(data.items as Log[]).map((x) => (
                  <p key={x.id}>
                    {date(x.at_time)} · {x.username} · {x.action} · {x.target}
                  </p>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Profile({
  user,
  initial = false,
  busy,
  submit,
}: {
  user: User;
  initial?: boolean;
  busy: boolean;
  submit: (values: { current: string; next: string }) => void;
}) {
  const [error, setError] = useState("");
  const [visible, toggle] = useState(false);
  return (
    <section className="profile">
      <h1>Profil</h1>
      <div className="profile-grid">
        <aside>
          <strong>{user.username}</strong>
          <span>
            {{ admin: "Yönetici", sales: "Satış", editor: "Editör" }[user.role]}
          </span>
          <p>
            {initial
              ? "İlk giriş için kalıcı şifrenizi belirleyin. Bu bağlantı 15 dakika geçerlidir."
              : "Şifrenizi değiştirdiğinizde tüm cihazlardaki oturumlarınız kapanır."}
          </p>
        </aside>
        <form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const current = String(fields.get("current")),
              next = String(fields.get("next"));
            if (next !== fields.get("repeat"))
              return setError("Yeni şifreler eşleşmiyor.");
            if (next === current)
              return setError(
                "Yeni şifreniz mevcut şifrenizden farklı olmalı.",
              );
            if (
              Array.from(next).length < 15 ||
              Array.from(next).length > 128 ||
              !next.trim()
            )
              return setError("15–128 karakterlik bir şifre seçin.");
            setError("");
            submit({ current, next });
          }}
        >
          <h2>{initial ? "Şifre belirle" : "Şifre değiştir"}</h2>
          <input type="hidden" autoComplete="username" value={user.username} />
          <label>
            {initial ? "Geçici şifre" : "Mevcut şifre"}
            <input
              type={visible ? "text" : "password"}
              name="current"
              required
              autoComplete="current-password"
            />
          </label>
          <label>
            Yeni şifre
            <input
              type={visible ? "text" : "password"}
              name="next"
              required
              autoComplete="new-password"
            />
            <small>15–128 karakter kullanın.</small>
          </label>
          <label>
            Yeni şifreyi tekrarlayın
            <input
              type={visible ? "text" : "password"}
              name="repeat"
              required
              autoComplete="new-password"
            />
          </label>
          <label className="reveal">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => toggle(e.target.checked)}
            />{" "}
            Şifreleri göster
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="btn">
            {busy ? "Kaydediliyor…" : "Şifreyi kaydet"}
          </button>
        </form>
      </div>
    </section>
  );
}
