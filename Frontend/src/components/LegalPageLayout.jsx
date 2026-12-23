import { createElement, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  MessageCircle,
  Phone,
  ShoppingBag,
  User,
} from "lucide-react";

const DEFAULT_WHATSAPP =
  "https://wa.me/917004335880?text=" +
  encodeURIComponent("Hi! I have a question about SkoolBox.");

/**
 * Shared Liquid Glass layout for legal & policy pages (Terms of Service, Privacy Policy).
 * Supports responsive mobile section pills, sticky desktop TOC, hash deep-linking,
 * structured bullet lists, and direct store contact cards.
 */
export default function LegalPageLayout({
  badgeIcon,
  badgeLabel,
  title,
  subtitle,
  lastUpdated,
  highlights = [],
  sections = [],
  supportTitle = "Need order or account help?",
  supportDescription = "Reach us directly on WhatsApp for quick support.",
  whatsappHref = DEFAULT_WHATSAPP,
  contactTitle = "Nirupa Giri",
  crossLink,
}) {
  const { hash } = useLocation();
  const [activeId, setActiveId] = useState(() => {
    const id = hash.replace(/^#/, "");
    return sections.some((s) => s.id === id) ? id : sections[0]?.id || "";
  });

  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id || !sections.some((s) => s.id === id)) return;
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => clearTimeout(timer);
  }, [hash, sections]);

  const jumpToSection = (id) => {
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className="legal-page relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#f4f7ff] via-[#f8faff] to-[#eef4ff] text-gray-800 pt-20 sm:pt-24 pb-16"
      style={{ "--brand": "37,99,235", "--brand-2": "245,158,11" }}
    >
      {/* Ambient background halos */}
      <div
        className="legal-blob legal-blob--1 pointer-events-none fixed -top-24 -left-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full"
        aria-hidden="true"
      />
      <div
        className="legal-blob legal-blob--2 pointer-events-none fixed bottom-10 -right-24 w-80 h-80 sm:w-[26rem] sm:h-[26rem] rounded-full"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Back link */}
        <div>
          <Link
            to="/"
            className="legal-pill inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to SkoolBox Store
          </Link>
        </div>

        {/* Hero header card */}
        <header className="legal-card rounded-3xl p-5 sm:p-8 lg:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50/90 border border-blue-200/80 text-blue-700 text-xs font-bold tracking-wide">
                {createElement(badgeIcon, { size: 13 })}
                {badgeLabel}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-gray-900">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-gray-600 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            </div>

            <div className="legal-inset rounded-2xl px-4 py-3 inline-flex items-center gap-2.5 self-start md:self-auto shrink-0">
              <CalendarDays size={16} className="text-blue-600 shrink-0" />
              <div className="text-xs leading-tight">
                <p className="text-gray-400 font-medium">Last updated</p>
                <p className="font-bold text-gray-900 mt-0.5">{lastUpdated}</p>
              </div>
            </div>
          </div>

          {highlights.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {highlights.map((item) => (
                <div
                  key={item.label}
                  className="legal-inset rounded-2xl p-3.5 sm:p-4 flex items-start gap-3"
                >
                  <span
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.bg}`}
                  >
                    {createElement(item.icon, { size: 16, className: item.accent })}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      {item.label}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-gray-900 mt-0.5 leading-snug">
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </header>

        {/* Mobile / Tablet quick section jump bar */}
        <nav
          aria-label="Policy sections"
          className="lg:hidden -mx-4 px-4 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-2 w-max pb-1">
            {sections.map((sec) => {
              const isActive = activeId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "legal-pill text-gray-600 hover:text-blue-700"
                  }`}
                >
                  {sec.number}. {sec.title}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Dual-column layout on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 lg:gap-8 items-start">
          {/* Sticky Desktop Table of Contents */}
          <aside className="hidden lg:block sticky top-24 space-y-4">
            <div className="legal-card rounded-3xl p-4 space-y-2 max-h-[62vh] overflow-y-auto no-scrollbar">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                Contents
              </p>
              <nav aria-label="Table of contents" className="space-y-1">
                {sections.map((sec) => {
                  const isActive = activeId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpToSection(sec.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                          : "text-gray-600 hover:bg-white/75 hover:text-blue-700"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-blue-50 text-blue-700 border border-blue-100"
                        }`}
                      >
                        {sec.number}
                      </span>
                      <span className="truncate">{sec.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick Support card */}
            <div className="legal-card rounded-3xl p-4 space-y-3">
              <p className="text-xs font-bold text-gray-900">{supportTitle}</p>
              <p className="text-xs text-gray-500 leading-relaxed">{supportDescription}</p>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <MessageCircle size={14} />
                WhatsApp Support
              </a>
            </div>
          </aside>

          {/* Sections content */}
          <main className="space-y-4 sm:space-y-5">
            {sections.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                onMouseEnter={() => setActiveId(sec.id)}
                className="legal-card rounded-3xl p-5 sm:p-7 scroll-mt-24 space-y-3.5 transition-shadow hover:shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="legal-icon-chip w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                    {createElement(sec.icon, { size: 18, className: "text-blue-600" })}
                  </span>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                      Section {sec.number}
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 leading-snug">
                      {sec.number}. {sec.title}
                    </h2>
                  </div>
                </div>

                {!sec.isContact ? (
                  <div className="space-y-3 pl-0 sm:pl-[52px]">
                    {sec.paragraphs?.map((text, idx) => (
                      <p
                        key={idx}
                        className="text-sm sm:text-[15px] text-gray-600 leading-relaxed"
                      >
                        {text}
                      </p>
                    ))}

                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="space-y-2 pt-0.5">
                        {sec.bullets.map((b, idx) => (
                          <li
                            key={idx}
                            className="legal-inset rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-gray-600 leading-relaxed"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {b.label && (
                                <strong className="font-bold text-gray-900">{b.label} </strong>
                              )}
                              {b.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {sec.afterParagraphs?.map((text, idx) => (
                      <p
                        key={`after-${idx}`}
                        className="text-sm sm:text-[15px] text-gray-600 leading-relaxed"
                      >
                        {text}
                      </p>
                    ))}

                    {sec.actionLink && (
                      <div className="pt-1">
                        <Link
                          to={sec.actionLink.to}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200/80 text-red-700 text-xs sm:text-sm font-semibold transition-colors"
                        >
                          {sec.actionLink.label}
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pl-0 sm:pl-[52px] space-y-3 pt-1">
                    {sec.intro && (
                      <p className="text-sm sm:text-[15px] text-gray-600 leading-relaxed">
                        {sec.intro}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="legal-inset rounded-2xl p-4 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                          <User size={13} className="text-blue-600" />
                          Operator
                        </div>
                        <p className="text-sm font-bold text-gray-900">{contactTitle}</p>
                      </div>

                      <a
                        href="mailto:skoolboxgumla@gmail.com"
                        className="legal-inset rounded-2xl p-4 space-y-1.5 hover:border-blue-300 transition-colors group"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                          <Mail size={13} className="text-blue-600" />
                          Email
                        </div>
                        <p className="text-sm font-bold text-blue-700 group-hover:underline break-all">
                          skoolboxgumla@gmail.com
                        </p>
                      </a>

                      <a
                        href="tel:+917004335880"
                        className="legal-inset rounded-2xl p-4 space-y-1.5 hover:border-blue-300 transition-colors group"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                          <Phone size={13} className="text-blue-600" />
                          Phone / WhatsApp
                        </div>
                        <p className="text-sm font-bold text-blue-700 group-hover:underline">
                          +91 7004335880
                        </p>
                      </a>
                    </div>
                  </div>
                )}
              </section>
            ))}

            {/* Bottom helpful actions */}
            <div className="legal-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <p className="text-sm font-bold text-gray-900">Ready to shop school essentials?</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Browse uniforms, bags, socks, and stationery delivered in Gumla.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 w-full sm:w-auto">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm flex-1 sm:flex-none"
                >
                  <ShoppingBag size={14} />
                  Browse Products
                </Link>
                {crossLink && (
                  <Link
                    to={crossLink.to}
                    className="legal-pill px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:text-blue-700 transition-colors flex-1 sm:flex-none text-center"
                  >
                    {crossLink.label}
                  </Link>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>

      <style>{`
        .legal-card {
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow:
            0 18px 40px -22px rgba(var(--brand), 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.95);
        }
        .legal-inset {
          background: rgba(255, 255, 255, 0.65);
          border: 1px solid rgba(226, 232, 240, 0.85);
        }
        .legal-pill {
          background: rgba(255, 255, 255, 0.78);
          border: 1px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 8px 18px -12px rgba(var(--brand), 0.25);
        }
        .legal-icon-chip {
          background: linear-gradient(150deg, rgba(var(--brand), 0.14), rgba(var(--brand), 0.05));
          border: 1px solid rgba(191, 219, 254, 0.8);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }
        .legal-blob {
          filter: blur(75px);
          opacity: 0.22;
        }
        .legal-blob--1 {
          background: radial-gradient(circle at 35% 35%, rgba(var(--brand), 0.55), transparent 70%);
        }
        .legal-blob--2 {
          background: radial-gradient(circle at 65% 60%, rgba(var(--brand-2), 0.4), transparent 70%);
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .legal-page * {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
