"use client";
import { useCategories } from "./catalogue";
import { useEffect, useState, useRef } from "react";
import { codes, nativeNames } from "./languages";
import { Lang, locale } from "./model";
import { Download } from "lucide-react";
import { useList, QuoteRows, productName, quantityText } from "./quote-list";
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
      data.set("locale", codes[l]);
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
              "Слишком много запросов. Повторите попытку позже.",
              "عدد الطلبات كبير. يرجى المحاولة لاحقًا.",
            )
          : body.error === "products"
            ? t(
                "Listeyi kontrol edin. Bir ürün artık yayında olmayabilir.",
                "Check your list. A product may no longer be available.",
                "Проверьте список. Возможно, один из товаров больше недоступен.",
                "يرجى مراجعة القائمة، فقد يكون أحد المنتجات غير متاح.",
              )
            : body.error === "file" || res.status === 413
              ? t(
                  "Şifresiz bir PDF veya XLSX seçin. En fazla 10 MB.",
                  "Choose an unencrypted PDF or XLSX up to 10 MB.",
                  "Выберите незашифрованный файл PDF или XLSX размером до 10 МБ.",
                  "اختر ملف PDF أو XLSX غير مشفّر بحجم لا يتجاوز 10 ميغابايت.",
                )
              : res.status === 422
                ? t(
                    "Zorunlu alanları ve miktarı kontrol edin.",
                    "Check required fields and quantity.",
                    "Проверьте обязательные поля и количество.",
                    "تحقق من الحقول المطلوبة والكمية.",
                  )
                : t(
                    "Kayıt doğrulanamadı. Tekrar deneyin.",
                    "Could not confirm receipt. Please retry.",
                    "Не удалось подтвердить получение. Повторите попытку.",
                    "تعذّر تأكيد الاستلام. يرجى المحاولة مجددًا.",
                  ),
      );
    } catch {
      setError(
        t(
          "Bağlantı hatası. Bilgileriniz korundu, tekrar deneyin.",
          "Connection failed. Your details are preserved. Please retry.",
          "Нет соединения. Введённые данные сохранены. Повторите попытку.",
          "تعذّر الاتصال. احتفظنا بالبيانات المدخلة، يرجى المحاولة مجددًا.",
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
    window.addEventListener("erka-language-change", preserve);
    return () => window.removeEventListener("erka-language-change", preserve);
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
                "Ваш запрос на каталог зарегистрирован.",
                "تم تسجيل طلب الكتالوج.",
              )
            : quote
              ? t(
                  "Teklif talebiniz kaydedildi.",
                  "Your quote request was recorded.",
                  "Ваш запрос на коммерческое предложение зарегистрирован.",
                  "تم تسجيل طلب عرض السعر.",
                )
              : t(
                  "Toptan satış başvurunuz kaydedildi.",
                  "Your wholesale enquiry was recorded.",
                  "Ваша заявка на оптовую закупку зарегистрирована.",
                  "تم تسجيل طلب الشراء بالجملة.",
                )}
        </h2>
        <p>
          {t(
            "Referans numarası",
            "Reference number",
            "Номер обращения",
            "الرقم المرجعي",
          )}{" "}
          <strong>{ref}</strong>
        </p>
        {file && (
          <p>
            {t(
              "Dosyanız güvenlik kontrolü için bekliyor.",
              "Your file is awaiting a security check.",
              "Файл ожидает проверки безопасности.",
              "ملفك بانتظار الفحص الأمني.",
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
        <h2>
          {t(
            "Talep bilgileri",
            "Enquiry details",
            "Данные запроса",
            "تفاصيل الطلب",
          )}
        </h2>
        <p>
          {t(
            "Gönderdiğiniz bilgiler ERKA sistemine kaydedilir. Taslağı indirmek talep oluşturmaz.",
            "Submitting saves your details in ERKA’s system. Downloading a draft does not submit it.",
            "После отправки данные сохранятся в системе ERKA. При скачивании черновика запрос не отправляется.",
            "تُحفظ بياناتك في نظام ERKA عند الإرسال. تنزيل المسودة لا يرسل الطلب.",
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
              t(
                "En az bir palet seçin.",
                "Minimum one pallet.",
                "Минимальный заказ — одна палета.",
                "الحد الأدنى للطلب منصة نقالة واحدة.",
              ),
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
                    quantityText(quantity, unit, l),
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
                    : el instanceof HTMLInputElement && el.type === "checkbox"
                      ? el.checked
                        ? t("Evet", "Yes", "Да", "نعم")
                        : t("Hayır", "No", "Нет", "لا")
                      : el.name
                        ? data.get(el.name)
                        : el.value;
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
                  {t(
                    "Teklif listem",
                    "Quote list",
                    "Список для запроса",
                    "قائمة عرض السعر",
                  )}{" "}
                  ({list.lines.length})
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
                  "Часть товаров не загрузилась. Проверьте список.",
                  "تعذّر تحميل بعض المنتجات. يرجى مراجعة القائمة.",
                )}
              </p>
            )}
            {!batch && !!list.lines.length && (
              <a className="link" href={url(13) + "?list=1"}>
                {t(
                  "Teklif listemi kullan",
                  "Use my quote list",
                  "Использовать мой список",
                  "استخدام قائمتي",
                )}{" "}
                ({list.lines.length})
              </a>
            )}
            <a className="link" href={locale(l).products}>
              {t(
                "Katalogdan ürün seç",
                "Choose products from the catalogue",
                "Выбрать товары из каталога",
                "اختيار منتجات من الكتالوج",
              )}
            </a>
          </div>
        )}
        {field("company", t("Firma", "Company", "Компания", "الشركة"))}
        {field(
          "contact",
          t("Ad soyad", "Full name", "Имя и фамилия", "الاسم الكامل"),
        )}
        {field(
          "email",
          t(
            "İş e-postası",
            "Business email",
            "Рабочая эл. почта",
            "البريد الإلكتروني للعمل",
          ),
          true,
          "email",
        )}
        {!cat &&
          field(
            "phone",
            t("Telefon", "Phone", "Телефон", "الهاتف"),
            false,
            "tel",
          )}
        {id === 14 ? (
          <label>
            {t(
              "Firma ülkesi",
              "Company country",
              "Страна регистрации компании",
              "بلد الشركة",
            )}
            <input
              value={t("Türkiye", "Türkiye", "Турция", "تركيا")}
              readOnly
            />
            <input type="hidden" name="country" value="Türkiye" />
          </label>
        ) : (
          field(
            "country",
            cat
              ? t("Satış ülkesi", "Sales market", "Рынок сбыта", "سوق البيع")
              : t(
                  "Firma ülkesi",
                  "Company country",
                  "Страна регистрации компании",
                  "بلد الشركة",
                ),
          )
        )}
        {quote &&
          field(
            "destination",
            t(
              "Varış ülkesi",
              "Destination country",
              "Страна назначения",
              "بلد الوجهة",
            ),
          )}
        {!cat &&
          field(
            "city",
            quote
              ? t(
                  "Şehir veya liman",
                  "City or port",
                  "Город или порт",
                  "المدينة أو الميناء",
                )
              : t(
                  "Teslim şehri",
                  "Delivery city",
                  "Город доставки",
                  "مدينة التسليم",
                ),
            !quote,
          )}
        {id === 14 && (
          <>
            <label>
              {t("Satış kanalı", "Sales channel", "Канал продаж", "قناة البيع")}{" "}
              *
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
                        "Торговая сеть,Местный магазин,Оптовая компания,Дилер,Экспортёр,Интернет-магазин,Другое",
                        "سلسلة متاجر,متجر محلي,تاجر جملة,موزّع,مصدّر,تجارة إلكترونية,أخرى",
                      ).split(",")[i]
                    }
                  </option>
                ))}
              </select>
            </label>
            {field(
              "frequency",
              t("Alım sıklığı", "Frequency", "Частота закупок", "وتيرة الشراء"),
              false,
            )}
          </>
        )}
        {!batch && (
          <>
            <label>
              {name(5)}
              {!quote ? " *" : ""}
              <select name="category" required={!quote}>
                <option value="">
                  {t("Seçin", "Select", "Выберите", "اختر")}
                </option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[l]}
                  </option>
                ))}
              </select>
            </label>
            {field(
              "brand",
              t("Marka", "Brand", "Бренды", "العلامات التجارية"),
              false,
            )}
          </>
        )}
        {cat ? (
          <label>
            {t(
              "Katalog dili",
              "Catalogue language",
              "Язык каталога",
              "لغة الكتالوج",
            )}{" "}
            *
            <select required name="language">
              <option value="">—</option>
              {nativeNames.map((n, i) => (
                <option key={n} value={n} lang={codes[i]}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            {quote &&
              !batch &&
              field(
                "barcode",
                t("Barkod", "Barcode", "Штрихкод", "الباركود"),
                false,
              )}
            {quote &&
              !batch &&
              field(
                "item",
                t(
                  "Ürün ve ambalaj",
                  "Item and pack size",
                  "Товар и фасовка",
                  "المنتج وحجم العبوة",
                ),
                !file,
              )}
            {!quote && (
              <label className="discuss">
                <input
                  name="discuss"
                  type="checkbox"
                  value="yes"
                  checked={discuss}
                  onChange={(e) => setDiscuss(e.target.checked)}
                />
                {t(
                  "Miktarı görüşelim",
                  "To be discussed",
                  "Обсудим дополнительно",
                  "تُحدَّد لاحقًا",
                )}
              </label>
            )}
            {!discuss &&
              !batch &&
              field(
                "quantity",
                quote
                  ? t("Miktar", "Quantity", "Количество", "الكمية")
                  : t("Palet sayısı", "Pallets", "Палеты", "منصات نقالة"),
                quote ? !file : true,
                "number",
              )}
            {quote && !batch && (
              <label>
                {t("Birim", "Unit", "Единица измерения", "الوحدة")}
                <select name="unit">
                  {t(
                    "Koli,Adet,Palet,Tır,Konteyner",
                    "Cases,Units,Pallets,Trucks,Containers",
                    "Коробки,Штуки,Палеты,Фуры,Контейнеры",
                    "كراتين,قطع,منصات نقالة,شاحنات,حاويات",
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
                "Список закупок • Файл прилагается при отправке",
                "قائمة المشتريات • يُرفق الملف عند الإرسال",
              )}{" "}
              <bdi>(PDF / XLSX, 10 MB)</bdi>
              <span className="upload-choice">
                <span>
                  {t("Dosya seç", "Choose file", "Выбрать файл", "اختيار ملف")}
                </span>
                <bdi>
                  {file ||
                    t(
                      "Dosya seçilmedi",
                      "No file chosen",
                      "Файл не выбран",
                      "لم يتم اختيار ملف",
                    )}
                </bdi>
                <input
                  type="file"
                  name="list"
                  accept=".pdf,.xlsx"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    const bad =
                      f &&
                      (f.size > 10485760 || !/[.](pdf|xlsx)$/i.test(f.name));
                    e.target.setCustomValidity(
                      bad
                        ? t(
                            "PDF veya XLSX seçin, en fazla 10 MB.",
                            "Choose PDF or XLSX up to 10 MB.",
                            "Выберите PDF или XLSX размером до 10 МБ.",
                            "اختر ملف PDF أو XLSX بحجم لا يتجاوز 10 ميغابايت.",
                          )
                        : "",
                    );
                    setFile(!bad && f ? f.name : "");
                    e.target.reportValidity();
                  }}
                />
              </span>
            </label>
          </>
        )}
        <label className="full">
          {t(
            "Ek bilgiler",
            "Requirements",
            "Дополнительные требования",
            "متطلبات إضافية",
          )}
          <textarea name="notes" maxLength={2000} />
        </label>
        {reselect && !file && (
          <p className="full" role="alert">
            {t(
              "Dil değişti. Dosyayı tekrar seçin.",
              "Language changed. Please select your file again.",
              "Язык изменён. Выберите файл ещё раз.",
              "تغيّرت اللغة. يرجى اختيار الملف مجددًا.",
            )}
          </p>
        )}
        <button
          type="submit"
          disabled={!active || sending}
          className="btn outline full"
        >
          <Download />
          {t(
            "Taslağı indir",
            "Download draft",
            "Скачать черновик",
            "تنزيل المسودة",
          )}
        </button>
        <button
          id="send"
          type="submit"
          disabled={!active || sending}
          className="btn full"
        >
          {sending
            ? t("Kaydediliyor…", "Saving…", "Сохранение…", "جارٍ الحفظ…")
            : t(
                "Talebi gönder",
                "Submit enquiry",
                "Отправить запрос",
                "إرسال الطلب",
              )}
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
              "Скачивание началось. Запрос не отправлен.",
              "بدأ التنزيل. لم يُرسل الطلب.",
            )}
          </p>
        )}
      </form>
    </div>
  );
}
