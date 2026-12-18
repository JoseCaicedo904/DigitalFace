import { useEffect, useRef, useState, type TouchEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Home,
  List,
  Maximize,
  Minimize,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { BrochureSlide, chapters, studio } from "@/components/brochure/Slides";
import "@/components/brochure/brochure.css";
import { StructuredData } from "@/components/seo/StructuredData";
import { trackEvent } from "@/lib/analytics";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { useLocale } from "@/i18n/LocaleProvider";
import { localePath, storeLocale } from "@/i18n/locale";
import content from "@/i18n/content/brochure.json";
import { organizationSchema, websiteSchema } from "@/lib/structuredData";

const count = chapters.length;
const number = (n: number) => String(n).padStart(2, "0");

export default function Brochure() {
  const { locale } = useLocale();
  const { search } = useLocation();
  // The static HTML is always the reader. Switch only after hydration.
  const [print, setPrint] = useState(false);
  useEffect(() => {
    setPrint(new URLSearchParams(search).get("print") === "true");
  }, [search]);
  if (!print) return <Reader />;
  return (
    <main
      className="df-reader df-print"
      lang={locale}
      aria-label={content[locale].reader}
    >
      {chapters.map(({ id }, index) => (
        <BrochureSlide key={id} index={index} locale={locale} print />
      ))}
    </main>
  );
}

function Reader() {
  const { locale, path } = useLocale();
  const t = content[locale];
  const other = locale === "en" ? "es" : "en";
  const { state } = useLocation();
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [supported, setSupported] = useState(false);
  const [failed, setFailed] = useState(false);
  const reader = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const finger = useRef<{ x: number; y: number } | null>(null);
  const chapterName = (i: number) => t[chapters[i].id].section;
  const fullLabel = fullscreen ? t.closeFull : t.full;
  usePageMetadata(t.title, t.description, {
    image: studio,
    imageAlt: "DigitalFace",
  });

  useEffect(() => {
    const page = state?.brochureIndex;
    if (Number.isInteger(page) && page >= 0 && page < count) setIndex(page);
  }, [state, locale]);

  function advance(delta: number) {
    setIndex((i) => Math.max(0, Math.min(count - 1, i + delta)));
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        reader.current?.querySelector("dialog[open]")
      )
        return;
      switch (e.key) {
        case "ArrowRight":
          advance(1);
          break;
        case "ArrowLeft":
          advance(-1);
          break;
        case "Home":
          setIndex(0);
          break;
        case "End":
          setIndex(count - 1);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    const onFull = () =>
      setFullscreen(document.fullscreenElement === reader.current);
    setSupported(
      Boolean(document.fullscreenEnabled && reader.current?.requestFullscreen),
    );
    onFull();
    document.addEventListener("fullscreenchange", onFull);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFull);
    };
  }, []);
  useEffect(() => {
    if (stage.current) stage.current.scrollTop = 0;
  }, [index]);

  async function toggleFull() {
    try {
      setFailed(false);
      if (document.fullscreenElement) await document.exitFullscreen();
      else await reader.current?.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }

  function start(e: TouchEvent) {
    const point = e.touches[0];
    finger.current =
      e.touches.length === 1 &&
      !(e.target as Element).closest("a,button,dialog")
        ? { x: point.clientX, y: point.clientY }
        : null;
  }
  function end(e: TouchEvent) {
    const from = finger.current;
    finger.current = null;
    if (!from || e.touches.length || window.getSelection()?.toString()) return;
    const stop = e.changedTouches[0];
    const dx = stop.clientX - from.x;
    if (
      Math.abs(dx) > 50 &&
      Math.abs(dx) > 1.5 * Math.abs(stop.clientY - from.y)
    )
      advance(dx < 0 ? 1 : -1);
  }

  return (
    <main
      ref={reader}
      className="df-reader"
      lang={locale}
      aria-label={t.reader}
    >
      <StructuredData
        id="organization"
        data={[organizationSchema(locale), websiteSchema(locale)]}
      />
      <div className="df-frame">
        <div
          ref={stage}
          className="df-stage"
          tabIndex={0}
          role="region"
          aria-label={chapterName(index)}
          onTouchStart={start}
          onTouchEnd={end}
          onTouchCancel={() => {
            finger.current = null;
          }}
        >
          {chapters.map(({ id }, i) => (
            <BrochureSlide
              key={id}
              index={i}
              locale={locale}
              hidden={index !== i}
            />
          ))}
          <div className="df-tools">
            <Link to={path("/")} aria-label={t.home} title={t.home}>
              <Home aria-hidden="true" />
            </Link>
            <Link
              className="df-lang"
              lang={other}
              to={localePath(other, "/brochure")}
              state={{ brochureIndex: index }}
              onClick={() => storeLocale(other)}
              aria-label={t.language}
              title={t.language}
            >
              {other.toUpperCase()}
            </Link>
            {supported && (
              <button
                data-act="fullscreen"
                type="button"
                onClick={toggleFull}
                title={fullLabel}
                aria-label={fullLabel}
              >
                {fullscreen ? (
                  <Minimize aria-hidden="true" />
                ) : (
                  <Maximize aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
        {failed && (
          <div role="alert" className="df-error">
            {t.unavailable}
          </div>
        )}
        <nav aria-label={t.reader} className="df-bar">
          <button
            type="button"
            data-act="contents"
            aria-label={t.contents}
            aria-haspopup="dialog"
            onClick={() => menu.current?.showModal()}
          >
            <List aria-hidden="true" />
            {t.contents}
          </button>
          <div className="df-track">
            {chapters.map(({ id }, i) => (
              <button
                key={id}
                type="button"
                data-page={i + 1}
                aria-current={index === i ? "page" : undefined}
                aria-label={number(i + 1) + " · " + chapterName(i)}
                title={chapterName(i)}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <a
            className="df-download"
            href={"/downloads/" + t.pdfFile}
            hrefLang="es"
            download={t.pdfFile}
            title={t.download}
            aria-label={t.download}
            onClick={() => trackEvent("brochure_download_click")}
          >
            <Download aria-hidden="true" />
            <span>{t.download}</span>
            <span aria-hidden="true">
              {locale === "en" ? "PDF (ES)" : "PDF"}
            </span>
          </a>
          <progress
            className="df-progress"
            aria-label={t.page}
            value={index + 1}
            max={count}
          />
          <div className="df-counter" aria-live="polite" aria-atomic="true">
            <span className="sr-only">{t.page} </span>
            {number(index + 1)}
            <span> / {number(count)}</span>
            <span className="sr-only"> · {chapterName(index)}</span>
          </div>
          <button
            type="button"
            data-act="prev"
            aria-label={t.prev}
            title={t.prev}
            aria-disabled={index === 0}
            onClick={() => advance(-1)}
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            data-act="next"
            aria-label={t.next}
            title={t.next}
            aria-disabled={index === count - 1}
            onClick={() => advance(1)}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </nav>
        <dialog
          className="df-index"
          ref={menu}
          aria-labelledby="df-index-heading"
          onClick={(e) => {
            if (e.target === e.currentTarget) menu.current?.close();
          }}
        >
          <div>
            <div className="df-index-top">
              <h2 id="df-index-heading">{t.contents}</h2>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => menu.current?.close()}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            {chapters.map(({ id }, i) => (
              <button
                type="button"
                key={id}
                data-page={i + 1}
                aria-current={index === i ? "page" : undefined}
                onClick={() => {
                  menu.current?.close();
                  setIndex(i);
                }}
              >
                <span>{number(i + 1)}</span>
                {chapterName(i)}
                <ArrowRight aria-hidden="true" />
              </button>
            ))}
          </div>
        </dialog>
      </div>
    </main>
  );
}
