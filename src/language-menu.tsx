"use client";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import { useEffect, useRef, useState, useId } from "react";
import { codes, nativeNames, productUrls, type Lang } from "./languages";
import { links } from "./model";

export default function LanguageMenu({
  l,
  id,
  compact = false,
}: {
  l: Lang;
  id: number;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const outer = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const urls = id === -1 ? productUrls : links[id].url;
  const label = ["Dil seçin", "Select language", "Выберите язык", "اختر اللغة"][
    l
  ];
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!outer.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <div
      className={"language-picker" + (compact ? " compact" : "")}
      ref={outer}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const items = Array.from(e.currentTarget.querySelectorAll("a"));
          const current = items.indexOf(e.target as HTMLAnchorElement);
          const next =
            current < 0
              ? e.key === "ArrowUp"
                ? items.length - 1
                : 0
              : (current + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                items.length;
          setOpen(true);
          requestAnimationFrame(() => items[next]?.focus());
        }
      }}
    >
      <button
        ref={trigger}
        className={compact ? "catalog-switch" : "language"}
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        title={label}
        aria-label={label + " · " + nativeNames[l]}
        onClick={() => setOpen(!open)}
      >
        {!compact && <Globe2 size={17} />}
        <bdi dir="ltr">{codes[l].toUpperCase()}</bdi>
        <ChevronDown size={14} />
      </button>
      <div id={panel} hidden={!open} className="language-options">
        {codes.map((code, i) => (
          <a
            key={code}
            lang={code}
            hrefLang={code}
            href={urls[i]}
            aria-current={l === i ? "page" : undefined}
            onClick={(e) => {
              if (l === i) {
                e.preventDefault();
                setOpen(false);
                trigger.current?.focus();
                return;
              }
              e.currentTarget.search = location.search;
              e.currentTarget.hash = location.hash;
              if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
              document.cookie =
                "language=" + code + "; Path=/; SameSite=Lax; Max-Age=31536000";
              window.dispatchEvent(new Event("erka-language-change"));
            }}
          >
            <bdi dir="ltr">{code.toUpperCase()}</bdi>
            <bdi>{nativeNames[i]}</bdi>
            {l === i && <Check size={16} />}
          </a>
        ))}
      </div>
    </div>
  );
}
