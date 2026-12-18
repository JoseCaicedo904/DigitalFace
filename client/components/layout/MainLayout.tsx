import { Button } from "@/components/ui/button";
import { BOOKING_ROUTE } from "@/components/booking/bookingRoute";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { ServiceRequestLauncher } from "@/components/request/ServiceRequestLauncher";
import { StructuredData } from "@/components/seo/StructuredData";
import { organizationSchema, websiteSchema } from "@/lib/structuredData";
import { cn } from "@/lib/utils";
import { useLocale } from "@/i18n/LocaleProvider";
import { commonContent } from "@/i18n/content/common";
import {
  getServiceAnchor,
  serviceCatalog,
  serviceHref,
  getServiceName,
  type ServiceGroupKey,
} from "@/data/serviceCatalog";
import { scrollToPageAnchor } from "@/lib/anchorScroll";
import { trackEvent } from "@/lib/analytics";
import {
  getIndustryNavLabels,
  industryHref,
} from "@/pages/industries/industryData";
import {
  BarChart3,
  ChevronDown,
  HeartPulse,
  Megaphone,
  Menu,
  Search,
  Smile,
  Sparkles,
  X,
} from "lucide-react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

/**
 * Below this the header always uses the drawer — a phone or tablet can never
 * hold the full bar, so there is nothing to measure. Expressed as the same
 * media query the `lg:` classes compile to, and asked via matchMedia rather
 * than compared against the row's own width: the row is narrower than the
 * viewport by the scrollbar, so a numeric comparison leaves a band where CSS
 * has already shown the nav but the measurement declines to look at it.
 */
const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
const DESKTOP_NAV_QUERY = "(min-width: 1024px)";
/**
 * Slack required before re-expanding a collapsed nav, so a window dragged
 * across the threshold cannot flip back and forth on every pixel.
 */
const NAV_EXPAND_BUFFER = 24;

const INDUSTRY_ICONS = {
  "dental-practices": Smile,
  "aesthetic-medicine": HeartPulse,
  "med-spas": Sparkles,
} as const;

const INDUSTRY_DESCRIPTION_KEYS = {
  "dental-practices": "dental",
  "aesthetic-medicine": "aesthetic",
  "med-spas": "medSpa",
} as const;
const SERVICE_GROUP_ICONS = {
  paidMedia: Megaphone,
  automation: Sparkles,
  leadOps: BarChart3,
  websites: Search,
} as const satisfies Record<ServiceGroupKey, typeof Megaphone>;

const desktopNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    // whitespace-nowrap keeps every label on one line, so the nav reads as a
    // single horizontal system and no word can ever be split.
    "relative whitespace-nowrap text-sm font-medium text-ink-500 transition hover:text-brand-600",
    isActive
      ? "text-brand-600 after:absolute after:-bottom-2 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-brand-500"
      : "after:absolute after:-bottom-2 after:left-0 after:h-0.5 after:w-full after:scale-x-0 after:rounded-full after:bg-brand-500 after:transition-transform after:duration-300 hover:after:scale-x-100",
  );

export default function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { locale, path } = useLocale();
  const t = commonContent[locale];

  /**
   * Whether the desktop nav fits is measured, not guessed at a breakpoint. Label
   * widths depend on the language, the zoom level and whether the webfont has
   * swapped in, so any fixed pixel threshold is wrong for most of those
   * combinations — it either breaks the labels or hides a nav that had room.
   * The row reports its own overflow instead, and the width it needed is
   * remembered so a collapsed nav knows when it can come back.
   */
  const headerRowRef = useRef<HTMLDivElement>(null);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const navCollapsedRef = useRef(false);
  const navRequiredWidthRef = useRef(0);
  const [measuredLocale, setMeasuredLocale] = useState(locale);

  // Spanish labels are far wider than English, so a language switch invalidates
  // the remembered requirement and the nav has to earn its space again. Adjusted
  // during render rather than in an effect: an effect would also fire on mount
  // and cancel the first measurement before it could take effect.
  if (measuredLocale !== locale) {
    setMeasuredLocale(locale);
    navRequiredWidthRef.current = 0;
    navCollapsedRef.current = false;
    setNavCollapsed(false);
  }

  const evaluateNavFit = useCallback(() => {
    const row = headerRowRef.current;
    if (!row) return;

    if (!window.matchMedia(DESKTOP_NAV_QUERY).matches) {
      // CSS already hides the nav here, so there is no overflow to read.
      return;
    }

    const available = row.clientWidth;

    if (navCollapsedRef.current) {
      if (available >= navRequiredWidthRef.current + NAV_EXPAND_BUFFER) {
        navCollapsedRef.current = false;
        setNavCollapsed(false);
      }
      return;
    }

    const required = row.scrollWidth;
    if (required > available + 1) {
      navRequiredWidthRef.current = required;
      navCollapsedRef.current = true;
      setNavCollapsed(true);
    }
  }, []);

  // Re-measure after every commit: expanding the nav changes the very width
  // this decision depends on, and only a fresh read can confirm it still fits.
  useBrowserLayoutEffect(() => {
    evaluateNavFit();
  });

  useBrowserLayoutEffect(() => {
    const row = headerRowRef.current;
    if (!row) return;

    const observer = new ResizeObserver(() => evaluateNavFit());
    observer.observe(row);

    // Belt and braces: a few environments resize the viewport without notifying
    // an observer, and a nav stuck in the wrong state is very visible.
    const onResize = () => evaluateNavFit();
    window.addEventListener("resize", onResize);

    // The nav is measured in whatever font is loaded at the time; Inter arrives
    // late and is wider than the fallback, so the first read has to be redone.
    let cancelled = false;
    document.fonts?.ready
      .then(() => {
        if (!cancelled) evaluateNavFit();
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [evaluateNavFit]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // A drawer left open while the window grows would otherwise hang below the
  // restored desktop nav.
  useEffect(() => {
    if (!navCollapsed) {
      setMenuOpen(false);
    }
  }, [navCollapsed]);

  const navItems = useMemo(
    () => [
      { key: "home", label: t.nav.home, to: path("/") },
      { key: "about", label: t.nav.about, to: path("/about") },
      {
        key: "brochure",
        label:
          locale === "es"
            ? "Brochure DigitalFace (PDF)"
            : "DigitalFace brochure (PDF in Spanish)",
        to: "/downloads/DigitalFace-Brochure-ES.pdf",
        footerOnly: true,
      },
      { key: "features", label: t.nav.features, to: path("/features") },
      {
        key: "payPerService",
        label: t.nav.payPerService,
        to: path("/pay-per-service"),
      },
      { key: "pricing", label: t.nav.pricing, to: path("/pricing") },
      { key: "contact", label: t.nav.contact, to: path("/contact") },
      ...(locale === "es"
        ? [
            {
              key: "labsSummit",
              label: "Tuluá Labs Summit",
              to: "/es/labs-summit-2026",
              footerOnly: true,
            },
          ]
        : []),
    ],
    [t, path, locale],
  );

  const headerNavItems = navItems.filter((item) => !item.footerOnly);

  const industryNav = useMemo(
    () => [
      {
        slug: "paid-advertising",
        label: t.industries.paidAdvertising.label,
        description: t.industries.paidAdvertising.description,
        to: path("/industries/paid-advertising"),
        icon: Megaphone,
      },
      ...getIndustryNavLabels(locale).map(({ slug, label }) => ({
        slug,
        label,
        description: t.industries[INDUSTRY_DESCRIPTION_KEYS[slug]].description,
        to: path(industryHref(slug)),
        icon: INDUSTRY_ICONS[slug],
      })),
    ],
    [locale, t, path],
  );

  const megaNav = useMemo(
    () => ({
      to: path("/pay-per-service"),
      categories: serviceCatalog.map((group) => ({
        title: t.megaNav[group.key].title,
        icon: SERVICE_GROUP_ICONS[group.key],
        anchorId: group.id,
        to: path(`/pay-per-service#${group.id}`),
        links: group.services.map((service) => ({
          label: getServiceName(service.id, locale),
          anchorId: getServiceAnchor(service.id),
          to: path(serviceHref(service.id)),
        })),
      })),
    }),
    [locale, t, path],
  );

  const payPerServicePath = path("/pay-per-service");
  const handleCatalogAnchorClick = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement>, anchorId: string) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        location.pathname !== payPerServicePath
      ) {
        return;
      }

      if (!scrollToPageAnchor(anchorId)) return;

      event.preventDefault();
      const destination = `${payPerServicePath}#${anchorId}`;
      if (`${location.pathname}${location.hash}` !== destination) {
        navigate(destination);
      }
    },
    [location.hash, location.pathname, navigate, payPerServicePath],
  );

  const homePath = path("/");

  /**
   * One destination from everywhere. The header CTA used to scroll to a
   * calendar embedded in the current page; the calendar now lives on its own
   * route, so it navigates there instead.
   */
  const bookingHref = path(BOOKING_ROUTE);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.08),transparent_55%)] text-foreground">
      {/* Declared once for the whole corporate tree; the industry funnels render
          their own copy because they sit outside this layout. */}
      <StructuredData
        id="organization"
        data={[organizationSchema(locale), websiteSchema(locale)]}
      />
      <header className="sticky top-0 z-50 border-b border-white/40 bg-white/70 backdrop-blur-xl">
        {/* The header bar is deliberately wider than the max-w-6xl content
            column below it: brand, seven nav labels, the language switcher and
            the CTA need more room than page copy does. */}
        <div
          ref={headerRowRef}
          className="relative mx-auto flex w-full max-w-[92rem] items-center gap-3 px-4 py-4 sm:px-6 xl:gap-4 2xl:gap-6 2xl:px-8"
        >
          {/* shrink-0 only from lg. Below that the brand must be able to give up
              width and let the wordmark wrap, otherwise the row pushes the whole
              page sideways on a phone. */}
          <Link
            to={homePath}
            className="flex min-w-0 items-center gap-3 lg:shrink-0"
          >
            <img
              src="/images/DIGITAL%20FACE%20MARCA%20ISOTIPO.png"
              alt={t.footer.logoAlt}
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-2xl object-contain shadow-brand-soft"
            />
            <div className="flex min-w-0 flex-col">
              {/* Only pinned to one line from lg, where the wordmark competes
                  with the nav for width. On a phone it must stay free to wrap
                  at its space, or the header pushes the page sideways. */}
              <span className="text-lg font-semibold leading-tight lg:whitespace-nowrap lg:text-base 2xl:text-lg">
                DigitalFace Marketing
              </span>
              <span className="text-sm text-ink-500 lg:whitespace-nowrap lg:text-xs 2xl:text-sm">
                {t.footer.region}
              </span>
            </div>
          </Link>
          {/* flex-1 + justify-center centres the nav in whatever room is left
              between brand and controls; the fluid gap keeps it spacious on
              wide screens and tightens gracefully near the breakpoint. */}
          <nav
            aria-label={
              locale === "es" ? "Navegación principal" : "Main navigation"
            }
            className={cn(
              "hidden flex-1 items-center justify-center gap-[clamp(0.75rem,1.1vw,1.25rem)]",
              !navCollapsed && "lg:flex",
            )}
          >
            {headerNavItems.map((item) =>
              item.key === "industries" ? (
                <div
                  key={item.key}
                  className="group relative -my-4 flex items-center py-4"
                >
                  <button
                    type="button"
                    aria-haspopup="true"
                    className={cn(
                      "flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-ink-500 transition hover:text-brand-600 group-focus-within:text-brand-600 group-hover:text-brand-600",
                      location.pathname.includes("/industries/") &&
                        "text-brand-600",
                    )}
                  >
                    {item.label}
                    <ChevronDown className="h-3.5 w-3.5 transition duration-200 group-hover:rotate-180" />
                  </button>
                  <div className="invisible pointer-events-none absolute left-1/2 top-full z-[80] w-[25rem] -translate-x-1/2 translate-y-2 pt-4 opacity-0 transition duration-200 group-focus-within:visible group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="rounded-3xl border border-ink-100 bg-white/95 p-3 shadow-brand-card backdrop-blur-xl">
                      <p className="px-4 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400">
                        {t.nav.industriesIntro}
                      </p>
                      {industryNav.map((industry) => {
                        const Icon = industry.icon;
                        return (
                          <Link
                            key={industry.to}
                            to={industry.to}
                            className="group/item flex gap-4 rounded-2xl px-4 py-3 transition hover:bg-brand-50"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover/item:bg-brand-600 group-hover/item:text-white">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span>
                              <span className="block text-sm font-semibold text-slate-900 group-hover/item:text-brand-700">
                                {industry.label}
                              </span>
                              <span className="mt-1 block text-xs leading-relaxed text-ink-500">
                                {industry.description}
                              </span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : item.key === "payPerService" ? (
                <div
                  key={item.key}
                  className="group -my-4 flex items-center py-4"
                >
                  <NavLink to={item.to!} className={desktopNavLinkClass}>
                    {item.label}
                  </NavLink>
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 top-full z-[70] hidden h-4 -translate-y-4 opacity-0 lg:block lg:pointer-events-none lg:group-hover:pointer-events-auto lg:group-hover:opacity-100"
                  />
                  <div className="absolute left-0 right-0 top-full z-[70] hidden translate-y-2 pt-4 opacity-0 transition duration-200 ease-out lg:block lg:invisible lg:pointer-events-none lg:group-hover:visible lg:group-hover:pointer-events-auto lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-within:visible lg:group-focus-within:pointer-events-auto lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100">
                    <div className="rounded-3xl border border-ink-100 bg-white/95 p-8 shadow-brand-card backdrop-blur-xl">
                      <div className="grid gap-8 lg:grid-cols-4">
                        {megaNav.categories.map((category) => {
                          const Icon = category.icon;
                          return (
                            <div key={category.title} className="space-y-4">
                              <Link
                                to={category.to}
                                onClick={(event) =>
                                  handleCatalogAnchorClick(
                                    event,
                                    category.anchorId,
                                  )
                                }
                                className="flex items-center gap-3 text-sm font-semibold text-ink-900 transition hover:text-brand-600 cursor-pointer"
                              >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                                  <Icon
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </span>
                                {category.title}
                              </Link>
                              <ul className="space-y-2 text-sm text-ink-500">
                                {category.links.map((link) => (
                                  <li key={link.to}>
                                    <Link
                                      to={link.to}
                                      onClick={(event) =>
                                        handleCatalogAnchorClick(
                                          event,
                                          link.anchorId,
                                        )
                                      }
                                      className="transition hover:text-brand-600 cursor-pointer"
                                    >
                                      {link.label}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <NavLink
                  key={item.key}
                  to={item.to!}
                  end={item.key === "home"}
                  className={desktopNavLinkClass}
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>
          <div
            className={cn(
              "hidden shrink-0 items-center gap-2 2xl:gap-3",
              !navCollapsed && "lg:flex",
            )}
          >
            <LanguageSwitcher iconClassName="hidden 2xl:block" />
            <Button
              asChild
              className="rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-ocean-500 px-4 py-3 text-sm font-semibold text-white shadow-brand-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lg xl:px-5 2xl:px-6"
            >
              <Link to={bookingHref}>{t.nav.bookCall}</Link>
            </Button>
          </div>
          <div
            className={cn(
              "ml-auto flex items-center gap-2",
              !navCollapsed && "lg:hidden",
            )}
          >
            <LanguageSwitcher showIcon={false} className="p-0.5" />
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-ink-200 text-ink-600 transition hover:border-brand-200 hover:text-brand-600"
              aria-label={t.nav.menuToggle}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
        <div
          id="mobile-navigation"
          aria-hidden={!menuOpen}
          className={cn(
            !navCollapsed && "lg:hidden",
            menuOpen
              ? "visible max-h-[42rem] opacity-100"
              : "invisible pointer-events-none max-h-0 opacity-0",
          )}
        >
          {/* Margins track the header padding so the panel lines up with the
              toggle. From lg up the drawer only appears when the measured nav
              did not fit, so it becomes a right-aligned panel rather than a
              full-bleed bar. */}
          <div className="mx-4 mb-4 rounded-2xl border border-ink-200 bg-white/90 shadow-brand-card backdrop-blur sm:mx-6 lg:ml-auto lg:max-w-md">
            <nav
              aria-label={
                locale === "es" ? "Navegación móvil" : "Mobile navigation"
              }
              className="flex flex-col divide-y divide-ink-100"
            >
              {headerNavItems.map((item) =>
                item.key === "industries" ? (
                  <details key="mobile-industries" className="group/details">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-semibold text-ink-500 transition hover:text-brand-600">
                      {item.label}
                      <ChevronDown className="h-4 w-4 transition group-open/details:rotate-180" />
                    </summary>
                    <div className="border-t border-ink-100 bg-ink-50/60 px-3 py-2">
                      {industryNav.map((industry) => (
                        <Link
                          key={`mobile-${industry.to}`}
                          to={industry.to}
                          className="block rounded-xl px-3 py-3 text-sm font-medium text-ink-500 transition hover:bg-white hover:text-brand-600"
                        >
                          {industry.label}
                        </Link>
                      ))}
                    </div>
                  </details>
                ) : (
                  <NavLink
                    key={`mobile-${item.key}`}
                    to={item.to!}
                    end={item.key === "home"}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center justify-between px-5 py-4 text-sm font-semibold text-ink-500 transition hover:text-brand-600",
                        isActive && "text-brand-600",
                      )
                    }
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="text-xs font-medium text-ink-300"
                    >
                      →
                    </span>
                  </NavLink>
                ),
              )}
            </nav>
            <div className="px-5 py-4">
              <Button
                asChild
                className="w-full rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-ocean-500 px-6 py-3 text-sm font-semibold text-white shadow-brand-soft"
              >
                <Link to={bookingHref}>{t.nav.bookDemo}</Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative flex-1">
        <Outlet />
      </main>

      {/* Floats above the page once the visitor has picked a service, and
          renders nothing until then. */}
      <ServiceRequestLauncher />

      <footer data-site-footer className="mt-24 bg-slate-950 text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-16 sm:px-6 lg:flex-row lg:justify-between lg:px-8">
          <div className="max-w-md space-y-5">
            <Link to={homePath} className="flex items-center gap-3 text-white">
              <img
                src="/images/DIGITAL%20FACE%20MARCA%20ISOTIPO.png"
                alt={t.footer.logoAlt}
                width={40}
                height={40}
                className="h-10 w-10 rounded-xl object-contain shadow-brand-soft"
              />
              <span className="text-lg font-semibold">
                DigitalFace Marketing
              </span>
            </Link>
            <p className="text-sm text-white/70">{t.footer.tagline}</p>
            <p className="text-sm font-medium text-ocean-200">
              {t.footer.promise}
            </p>
            <LanguageSwitcher tone="dark" />
          </div>
          <div className="grid flex-1 gap-10 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
                {t.footer.navigate}
              </h2>
              <ul className="space-y-2">
                {navItems
                  .filter((item) => item.key !== "industries")
                  .map((item) => (
                    <li key={`footer-${item.key}`}>
                      <Link
                        className="text-white/80 transition hover:text-white"
                        to={item.to!}
                        {...(item.key === "brochure" && {
                          reloadDocument: true,
                          hrefLang: "es",
                          type: "application/pdf",
                          onClick: () =>
                            trackEvent("brochure_download_click", {
                              page_source: "footer",
                            }),
                        })}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                <li className="pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
                  {t.footer.industries}
                </li>
                {industryNav.map((industry) => (
                  <li key={`footer-${industry.to}`}>
                    <Link
                      className="text-white/80 transition hover:text-white"
                      to={industry.to}
                    >
                      {industry.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
                {t.footer.contact}
              </h2>
              <ul className="space-y-2 text-white/80">
                <li>
                  <span>{t.footer.emailLabel}</span>
                  <a
                    href="mailto:sales@digitalface.app"
                    className="block font-semibold text-white whitespace-nowrap"
                  >
                    sales@digitalface.app
                  </a>
                </li>
                <li>
                  <span>{t.footer.hoursLabel}</span>
                  <span className="block text-white">
                    {t.footer.hoursValue.map(({ day, time }) => (
                      <span key={day} className="block">
                        <span className="block font-semibold">{day}</span>
                        <span className="block whitespace-nowrap font-normal">
                          {time}
                        </span>
                      </span>
                    ))}
                  </span>
                </li>
              </ul>
            </div>
            <div className="space-y-6">
              {t.footer.locations.map(({ city, lines }) => (
                <div key={city} className="space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
                    {city}
                  </h2>
                  <address className="not-italic text-sm text-white/80">
                    {lines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 bg-slate-950/80">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>
              © {new Date().getFullYear()} {t.footer.rights}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                className="transition hover:text-white"
                to={path("/privacy")}
              >
                {t.footer.privacy}
              </Link>
              <Link className="transition hover:text-white" to={path("/terms")}>
                {t.footer.terms}
              </Link>
              <Link
                className="transition hover:text-white"
                to="/sitemap.xml"
                reloadDocument
              >
                {t.footer.sitemap}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
