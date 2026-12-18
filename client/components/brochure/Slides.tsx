import { useRef } from "react";
import { ArrowUpRight, Mail, MessageCircle, ZoomIn, X } from "lucide-react";
import { Link } from "react-router-dom";
import { BOOKING_ROUTE } from "@/components/booking/bookingRoute";
import {
  buildWhatsAppUrl,
  getWhatsAppLabel,
} from "@/components/contact/WhatsAppButton";
import { CONTACT_EMAIL } from "@/lib/structuredData";
import { SITE_URL, localePath, type Locale } from "@/i18n/locale";
import content from "@/i18n/content/brochure.json";

type Props = { locale: Locale; print?: boolean };
type Story = { title: string; accent: string; body: string; detail?: string };
const root = "/images/brochure/";
export const studio = root + "brand/studio.webp";

function StoryText({ story }: { story: Story }) {
  return (
    <div className="df-story">
      <h2>
        {story.title}
        <span>{story.accent}</span>
      </h2>
      <p>{story.body}</p>
      {story.detail && <p>{story.detail}</p>}
    </div>
  );
}

export function Introduction({ locale }: Props) {
  const s = content[locale].intro;
  return (
    <>
      <img
        className="df-studio"
        src={studio}
        alt=""
        width="1672"
        height="941"
      />
      <div className="df-story">
        <h1>
          {s.title} <span className="df-proposition">{s.accent}</span>
        </h1>
        <p>{s.body}</p>
      </div>
      <div className="df-portrait">
        <img
          className="df-nodes"
          src={root + "automation/flow.webp"}
          alt=""
          width="1460"
          height="665"
        />
        <img
          className="df-speaker"
          src={root + "people/filmmaker.webp"}
          alt={s.alt}
          width="430"
          height="379"
        />
        <div className="df-orbit" aria-hidden="true" />
      </div>
    </>
  );
}

export function Advertising({ locale }: Props) {
  const s = content[locale].ads;
  return (
    <>
      <div className="df-ad-copy">
        <StoryText story={s} />
        <div className="df-case">
          <img
            loading="lazy"
            src={root + "marketing/neon-race.webp"}
            alt=""
            width="604"
            height="413"
          />
          <p>
            <strong>{s.case}</strong>
            {s.caseDetail}
          </p>
        </div>
      </div>
      <figure className="df-stills">
        <img
          loading="lazy"
          src={root + "marketing/video.webp"}
          alt={s.alt}
          width="1030"
          height="680"
        />
        <figcaption>{s.caption}</figcaption>
      </figure>
    </>
  );
}

export function Production({ locale }: Props) {
  const s = content[locale].creative;
  return (
    <>
      <StoryText story={s} />
      <figure className="df-collage">
        <div>
          <img
            loading="lazy"
            className="df-location"
            src={root + "production/location.webp"}
            alt=""
            width="305"
            height="803"
          />
          <img
            loading="lazy"
            className="df-camera"
            src={root + "production/camera.webp"}
            alt=""
            width="890"
            height="1112"
          />
          <img
            loading="lazy"
            className="df-presenter"
            src={root + "people/presenter.webp"}
            alt={s.alt}
            width="486"
            height="391"
          />
        </div>
        <figcaption>{s.caption}</figcaption>
      </figure>
    </>
  );
}

type DetailProps = Props & {
  caption: string;
  images: { file: string; alt: string }[];
};
function Detail({ locale, caption, images }: DetailProps) {
  const preview = useRef<HTMLDialogElement>(null);
  const t = content[locale];
  return (
    <figcaption>
      {caption}
      <button
        className="df-enlarge"
        type="button"
        aria-haspopup="dialog"
        onClick={() => preview.current?.showModal()}
      >
        <ZoomIn aria-hidden="true" />
        {t.detail}
      </button>
      <dialog
        ref={preview}
        className="df-preview"
        aria-label={caption}
        onClick={(e) => {
          if (e.target === e.currentTarget) preview.current?.close();
        }}
      >
        <div className="df-preview-bar">
          {caption}
          <button
            type="button"
            aria-label={t.closeDetail}
            onClick={() => preview.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="df-details">
          {images.map(({ file, alt }) => (
            <img
              key={file}
              alt={alt}
              loading="lazy"
              src={root + file + ".webp"}
            />
          ))}
        </div>
      </dialog>
    </figcaption>
  );
}

export function WebDesign({ locale }: Props) {
  const s = content[locale].web;
  return (
    <>
      <StoryText story={s} />
      <figure className="df-sites">
        <div className="df-displays">
          <div className="df-wide">
            <i aria-hidden="true" />
            <img
              loading="lazy"
              src={root + "web/consultation.webp"}
              alt={s.alt}
              width="929"
              height="618"
            />
          </div>
          <div className="df-narrow">
            <img
              loading="lazy"
              src={root + "web/evaluation.webp"}
              alt={s.alt2}
              width="646"
              height="786"
            />
          </div>
        </div>
        <Detail
          caption={s.caption}
          locale={locale}
          images={[
            { file: "web/consultation", alt: s.alt },
            { file: "web/evaluation", alt: s.alt2 },
          ]}
        />
      </figure>
    </>
  );
}

export function Automation({ locale }: Props) {
  const s = content[locale].ai;
  return (
    <>
      <StoryText story={s} />
      <figure className="df-workflow">
        <img
          loading="lazy"
          className="df-chat"
          src={root + "automation/conversation.webp"}
          alt=""
          width="904"
          height="904"
        />
        <img
          loading="lazy"
          className="df-flow"
          src={root + "automation/flow.webp"}
          alt={s.alt}
          width="1460"
          height="665"
        />
        <Detail
          caption={s.caption}
          locale={locale}
          images={[{ file: "automation/flow", alt: s.alt }]}
        />
      </figure>
    </>
  );
}

// Equally spaced stages. The lines encode continuity only, never quantities.
export function Measurement({ locale }: Props) {
  const s = content[locale].analytics;
  return (
    <>
      <StoryText story={s} />
      <figure className="df-trace">
        <figcaption>{s.caption}</figcaption>
        <div className="df-stream">
          <div className="df-lines">
            <svg
              viewBox="0 0 1200 200"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {Array.from({ length: 29 }, (_, i) => {
                const d = (i - 14) * 6;
                return (
                  <path
                    key={i}
                    stroke={i % 3 === 0 ? "#1047f2" : "#29b9fa"}
                    strokeWidth="1.4"
                    fill="none"
                    d={`M0 ${100 + d} Q80 ${100 + d} 150 100 C260 ${100 - d} 340 ${100 - d} 450 100 S640 ${100 + d} 750 100 S940 ${100 - d} 1050 100 Q1130 ${100 + d} 1200 ${100 + d}`}
                  />
                );
              })}
            </svg>
          </div>
          <ol>
            {s.steps.map((label, i) => (
              <li key={label}>
                <strong>{label}</strong>
                <span>{s.descriptors[i]}</span>
              </li>
            ))}
          </ol>
        </div>
      </figure>
    </>
  );
}

export function Consultation({ locale, print }: Props) {
  const copy = content[locale];
  const s = copy.contact;
  const booking = localePath(locale, BOOKING_ROUTE);
  const action = (
    <>
      {copy.book}
      <ArrowUpRight aria-hidden="true" />
    </>
  );
  return (
    <>
      <div className="df-invitation">
        <StoryText story={s} />
        <div className="df-actions">
          {print ? (
            <a className="df-book" href={SITE_URL + booking}>
              {action}
            </a>
          ) : (
            <Link className="df-book" to={booking}>
              {action}
            </Link>
          )}
          <a
            href={buildWhatsAppUrl(locale)}
            target="_blank"
            rel="noopener noreferrer"
            data-contact-channel="whatsapp"
          >
            <MessageCircle aria-hidden="true" />
            {getWhatsAppLabel(locale)}
          </a>
          <a href={"mailto:" + CONTACT_EMAIL}>
            <Mail aria-hidden="true" />
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
      <div className="df-duo">
        <img
          className="df-pair"
          loading="lazy"
          src={root + "people/pair.webp"}
          alt={s.alt}
          width="481"
          height="348"
        />
      </div>
    </>
  );
}

export const chapters = [
  { id: "intro", Render: Introduction },
  { id: "ads", Render: Advertising },
  { id: "creative", Render: Production },
  { id: "web", Render: WebDesign },
  { id: "ai", Render: Automation },
  { id: "analytics", Render: Measurement },
  { id: "contact", Render: Consultation },
] as const;

// The reader supplies navigation separately so every page can also stand alone.
export function BrochureSlide({
  index,
  locale,
  hidden = false,
  print = false,
}: {
  index: number;
  locale: Locale;
  hidden?: boolean;
  print?: boolean;
}) {
  const { id, Render } = chapters[index];
  const label = content[locale][id].section;
  const imprint = (
    <>
      <img
        src={root + "brand/mark.webp"}
        alt="DigitalFace"
        width="112"
        height="208"
      />
      {index === 0 ? content[locale].brand : label}
    </>
  );
  return (
    <section
      hidden={hidden}
      className={"df-slide df-" + id}
      data-slide={index + 1}
      aria-label={label}
    >
      {print ? (
        <a className="df-imprint" href={SITE_URL + localePath(locale, "/")}>
          {imprint}
        </a>
      ) : (
        <div className="df-imprint">{imprint}</div>
      )}
      <Render locale={locale} print={print} />
    </section>
  );
}
