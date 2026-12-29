"use client";
import { useCategories } from "./catalogue";
import { useEffect, useState, useRef } from "react";
import { Lang, locale } from "./model";
import { Download } from "lucide-react";
import { useList, QuoteRows, productName, unitNames } from "./quote-list";
import type { Product } from "./server/products";
export default function Draft({
  id,
  l,
  products,
}: {
  id: number;
  l: Lang;
  products: Product[];
}) {
  const list = useList(products);
  const [fromList, selectList] = useState(false);
  const batch = fromList && list.lines.length > 0;
  useEffect(() => {
    request.current = "";
    setReady(false);
    setError("");
  }, [list.lines]);
  const cats = useCategories();
  const { t, name, url } = locale(l);
  const [file, setFile] = useState(""),
    [ready, setReady] = useState(false);
  const [active, activate] = useState(false);
  const [reselect, warn] = useState(false);

  const request = useRef("");
  const lock = useRef(false);
  const [sending, setSending] = useState(false);
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const [discuss, setDiscuss] = useState(false);
  async function send(data: FormData) {
    if (lock.current || ref) return;
    lock.current = true;
    setSending(true);
    setError("");
    setReady(false);
    try {
      if (!request.current) request.current = crypto.randomUUID();
      data.set("kind", quote ? "quote" : cat ? "catalogue" : "wholesale");
      data.set("locale", l ? "en" : "tr");
      if (!file) data.delete("list");
      if (batch) data.set("products", JSON.stringify(list.lines));
      const res = await fetch("/api/enquiries/", {
        method: "POST",
        headers: { "Idempotency-Key": request.current },
        body: data,
      });
      const body = await res.json();
      if (res.ok && body.ref) {
        if (batch) list.clear();
        setRef(body.ref);
        sessionStorage.removeItem("draft-" + id);
        return;
      }
      setError(
        res.status === 429
          ? t(
              "Çok sayıda deneme. Birkaç dakika sonra tekrar deneyin.",
              "Too many requests. Try again later.",
            )
          : body.error === "products"
            ? t(
                "Listeyi kontrol edin. Bir ürün artık yayında olmayabilir.",
                "Check your list. A product may no longer be available.",
              )
            : body.error === "file" || res.status === 413
              ? t(
                  "Şifresiz bir PDF veya XLSX seçin. En fazla 10 MB.",
                  "Choose an unencrypted PDF or XLSX up to 10 MB.",
                )
              : res.status === 422
                ? t(
                    "Zorunlu alanları ve miktarı kontrol edin.",
                    "Check required fields and quantity.",
                  )
                : t(
                    "Kayıt doğrulanamadı. Tekrar deneyin.",
                    "Could not confirm receipt. Please retry.",
                  ),
      );
    } catch {
      setError(
        t(
          "Bağlantı hatası. Bilgileriniz korundu, tekrar deneyin.",
          "Connection failed. Your details are preserved. Please retry.",
        ),
      );
    } finally {
      lock.current = false;
      setSending(false);
    }
  }
  const quote = id === 13,
    cat = id === 15;
  useEffect(() => {
    if (ref) return;
    const p = new URLSearchParams(location.search);
    selectList(id === 13 && p.get("list") === "1");
    const form = document.querySelector("form")!;
    for (const key of ["brand", "category", "item"]) {
      const field = form.elements.namedItem(key) as HTMLInputElement;
      if (field) field.value = p.get(key) || "";
    }
    const saved = sessionStorage.getItem("draft-" + id);
    if (saved) {
      sessionStorage.removeItem("draft-" + id);
      const data = JSON.parse(saved);
      for (const el of form.querySelectorAll<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >("[name]")) {
        if (el.type === "file") continue;
        if (el instanceof HTMLInputElement && el.type === "checkbox") {
          el.checked = data.discuss === "yes";
          setDiscuss(el.checked);
        } else if (data[el.name] != null) el.value = data[el.name];
      }
      warn(data.hasFile);
    }
    activate(true);
    function preserve() {
      sessionStorage.setItem(
        "draft-" + id,
        JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          hasFile:
            !!form.querySelector<HTMLInputElement>("[type=file]")?.files
              ?.length,
        }),
      );
    }
    const switcher = document.querySelector(".language");
    switcher?.addEventListener("click", preserve);
    return () => switcher?.removeEventListener("click", preserve);
  }, [id, ref]);
  function field(key: string, label: string, required = true, type = "text") {
    return (
      <label>
        {label}
        {required ? " *" : ""}
        <input
          name={key}
          type={type}
          required={required}
          maxLength={
            (
              {
                company: 150,
                contact: 100,
                country: 100,
                destination: 100,
                brand: 120,
                item: 250,
                city: 120,
                phone: 35,
                frequency: 80,
                barcode: 32,
              } as Record<string, number>
            )[key] || 254
          }
          minLength={type === "number" ? undefined : 2}
          min={type === "number" ? (quote ? 0.01 : 1) : undefined}
          step={type === "number" ? "any" : undefined}
        />
      </label>
    );
  }
  if (ref)
    return (
      <div className="receipt" role="status">
        <h2>
          {cat
            ? t(
                "Katalog talebiniz kaydedildi.",
                "Your catalogue request was recorded.",
              )
            : quote
              ? t(
                  "Teklif talebiniz kaydedildi.",
                  "Your quote request was recorded.",
                )
              : t(
                  "Toptan satış başvurunuz kaydedildi.",
                  "Your wholesale enquiry was recorded.",
                )}
        </h2>
        <p>
          {t("Referans numarası", "Reference number")} <strong>{ref}</strong>
        </p>
        {file && (
          <p>
            {t(
              "Dosyanız güvenlik kontrolü için bekliyor.",
              "Your file is awaiting a security check.",
            )}
          </p>
        )}
        <a className="btn" href={url(0)}>
          {name(0)}
        </a>
      </div>
    );
  return (
    <div className="draft">
      <aside>
        <h2>{t("Talep bilgileri", "Enquiry details")}</h2>
        <p>
          {t(
            "Gönderdiğiniz bilgiler ERKA sistemine kaydedilir. Taslağı indirmek talep oluşturmaz.",
            "Submitting saves your details in ERKA’s system. Downloading a draft does not submit it.",
          )}
        </p>
        <a className="link" href={url(16)}>
          {name(16)}
        </a>
      </aside>
      <form
        onChange={() => {
          request.current = "";
          setError("");
          setReady(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const quantity = e.currentTarget.elements.namedItem(
            "quantity",
          ) as HTMLInputElement | null;
          if (
            quantity &&
            quantity.value &&
            data.get("unit") === "2" &&
            Number(quantity.value) < 1
          ) {
            quantity.setCustomValidity(
              t("En az bir palet seçin.", "Minimum one pallet."),
            );
            quantity.reportValidity();
            quantity.setCustomValidity("");
            return;
          }
          if ((e.nativeEvent as SubmitEvent).submitter?.id === "send") {
            void send(data);
            return;
          }
          const lines = [
            name(id),
            ...(batch
              ? list.lines.map(({ sku, quantity, unit }) => {
                  const p = products.find((x) => x.sku === sku)!;
                  return [
                    sku,
                    p.barcode,
                    productName(p, l),
                    quantity + " " + unitNames[unit][l],
                  ]
                    .filter(Boolean)
                    .join(" · ");
                })
              : []),
            ...Array.from(e.currentTarget.querySelectorAll("label")).map(
              (label) => {
                const el = label.querySelector<
                  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
                >("input,select,textarea")!;
                const value =
                  el instanceof HTMLSelectElement
                    ? el.selectedOptions[0]?.text
                    : data.get(el.name);
                return (
                  (label.firstChild?.textContent || label.textContent) +
                  " — " +
                  (el.type === "file" ? file : value || "")
                );
              },
            ),
          ];
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }),
          );
          a.download = "ERKA.txt";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
          setReady(true);
        }}
      >
        {quote && (
          <div className="full">
            {batch && (
              <>
                <h2>
                  {t("Teklif listem", "Quote list")} ({list.lines.length})
                </h2>
                <fieldset disabled={sending}>
                  <QuoteRows l={l} products={products} list={list} />
                </fieldset>
              </>
            )}
            {list.missing && (
              <p role="alert">
                {t(
                  "Bazı seçimler yüklenemedi. Lütfen listeyi kontrol edin.",
                  "Some items could not be loaded. Please check your list.",
                )}
              </p>
            )}
            {!batch && !!list.lines.length && (
              <a className="link" href={url(13) + "?list=1"}>
                {t("Teklif listemi kullan", "Use my quote list")} (
                {list.lines.length})
              </a>
            )}
            <a className="link" href={locale(l).products}>
              {t("Katalogdan ürün seç", "Choose products from the catalogue")}
            </a>
          </div>
        )}
        {field("company", t("Firma", "Company"))}
        {field("contact", t("Ad soyad", "Full name"))}
        {field("email", t("İş e-postası", "Business email"), true, "email")}
        {!cat && field("phone", t("Telefon", "Phone"), false, "tel")}
        {id === 14 ? (
          <label>
            {t("Firma ülkesi", "Company country")}
            <input name="country" value="Türkiye" readOnly />
          </label>
        ) : (
          field(
            "country",
            cat
              ? t("Satış ülkesi", "Sales market")
              : t("Firma ülkesi", "Company country"),
          )
        )}
        {quote &&
          field("destination", t("Varış ülkesi", "Destination country"))}
        {!cat &&
          field(
            "city",
            quote
              ? t("Şehir veya liman", "City or port")
              : t("Teslim şehri", "Delivery city"),
            !quote,
          )}
        {id === 14 && (
          <>
            <label>
              {t("Satış kanalı", "Sales channel")} *
              <select name="channel" required>
                <option value="">—</option>
                {[
                  "chain",
                  "market",
                  "wholesaler",
                  "dealer",
                  "exporter",
                  "online",
                  "other",
                ].map((v, i) => (
                  <option key={v} value={v}>
                    {
                      t(
                        "Zincir,Yerel market,Toptancı,Bayi,İhracatçı,E-ticaret,Diğer",
                        "Chain,Local market,Wholesaler,Dealer,Exporter,E-commerce,Other",
                      ).split(",")[i]
                    }
                  </option>
                ))}
              </select>
            </label>
            {field("frequency", t("Alım sıklığı", "Frequency"), false)}
          </>
        )}
        {!batch && (
          <>
            <label>
              {name(5)}
              {!quote ? " *" : ""}
              <select name="category" required={!quote}>
                <option value="">{t("Seçin", "Select")}</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[l]}
                  </option>
                ))}
              </select>
            </label>
            {field("brand", t("Marka", "Brand"), false)}
          </>
        )}
        {cat ? (
          <label>
            {t("Katalog dili", "Catalogue language")} *
            <select required name="language">
              <option value="">—</option>
              <option>English</option>
              <option>Türkçe</option>
            </select>
          </label>
        ) : (
          <>
            {quote && !batch && field("barcode", t("Barkod", "Barcode"), false)}
            {quote &&
              !batch &&
              field("item", t("Ürün ve ambalaj", "Item and pack size"), !file)}
            {!quote && (
              <label className="discuss">
                <input
                  name="discuss"
                  type="checkbox"
                  value="yes"
                  checked={discuss}
                  onChange={(e) => setDiscuss(e.target.checked)}
                />
                {t("Miktarı görüşelim", "To be discussed")}
              </label>
            )}
            {!discuss &&
              !batch &&
              field(
                "quantity",
                quote ? t("Miktar", "Quantity") : t("Palet sayısı", "Pallets"),
                quote ? !file : true,
                "number",
              )}
            {quote && !batch && (
              <label>
                {t("Birim", "Unit")}
                <select name="unit">
                  {t(
                    "Koli,Adet,Palet,Tır,Konteyner",
                    "Cases,Units,Pallets,Trucks,Containers",
                  )
                    .split(",")
                    .map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <label className="full" id="list">
              {t(
                "Ürün listesi • Gönderirken dosya eklenir",
                "Buying list • Attached on submission",
              )}{" "}
              (PDF / XLSX, 10 MB)
              <input
                type="file"
                name="list"
                accept=".pdf,.xlsx"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  const bad =
                    f && (f.size > 10485760 || !/[.](pdf|xlsx)$/i.test(f.name));
                  e.target.setCustomValidity(
                    bad
                      ? t(
                          "PDF veya XLSX seçin, en fazla 10 MB.",
                          "Choose PDF or XLSX up to 10 MB.",
                        )
                      : "",
                  );
                  setFile(!bad && f ? f.name : "");
                  e.target.reportValidity();
                }}
              />
            </label>
          </>
        )}
        <label className="full">
          {t("Ek bilgiler", "Requirements")}
          <textarea name="notes" maxLength={2000} />
        </label>
        {reselect && !file && (
          <p className="full" role="alert">
            {t(
              "Dil değişti. Dosyayı tekrar seçin.",
              "Language changed. Please select your file again.",
            )}
          </p>
        )}
        <button
          type="submit"
          disabled={!active || sending}
          className="btn outline full"
        >
          <Download />
          {t("Taslağı indir", "Download draft")}
        </button>
        <button
          id="send"
          type="submit"
          disabled={!active || sending}
          className="btn full"
        >
          {sending
            ? t("Kaydediliyor…", "Saving…")
            : t("Talebi gönder", "Submit enquiry")}
        </button>
        {error && (
          <p className="full" role="alert">
            {error}
          </p>
        )}
        {ready && (
          <p role="status" className="full">
            {t(
              "İndirme başlatıldı. Talep gönderilmedi.",
              "Download started. No enquiry was sent.",
            )}
          </p>
        )}
      </form>
    </div>
  );
}
