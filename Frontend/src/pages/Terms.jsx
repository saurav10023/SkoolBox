import { createElement, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  CalendarDays,
  CreditCard,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  UserCheck,
} from "lucide-react";

const WHATSAPP_LINK =
  "https://wa.me/917004335880?text=" +
  encodeURIComponent("Hi! I have a question regarding SkoolBox Terms of Service.");

const HIGHLIGHTS = [
  {
    icon: MapPin,
    label: "Delivery Area",
    value: "Gumla, Jharkhand",
    accent: "text-blue-600",
    bg: "bg-blue-50/80 border-blue-200/70",
  },
  {
    icon: Ban,
    label: "Cancellation",
    value: "Anytime before delivery",
    accent: "text-amber-600",
    bg: "bg-amber-50/80 border-amber-200/70",
  },
  {
    icon: RotateCcw,
    label: "Return Window",
    value: "Within 5 days of delivery",
    accent: "text-emerald-600",
    bg: "bg-emerald-50/80 border-emerald-200/70",
  },
  {
    icon: CreditCard,
    label: "Refund Timeline",
    value: "Aim: 5 business days",
    accent: "text-indigo-600",
    bg: "bg-indigo-50/80 border-indigo-200/70",
  },
];

const SECTIONS = [
  {
    id: "about",
    number: "1",
    title: "About SkoolBox",
    icon: Store,
    paragraphs: [
      "SkoolBox is an online school-supplies store operated by Nirupa Giri, an individual. We sell products directly to customers.",
    ],
  },
  {
    id: "eligibility",
    number: "2",
    title: "Eligibility",
    icon: UserCheck,
    paragraphs: [
      "You must be 18 years or older to place an order. By placing an order, you confirm that you meet this requirement and that the information you provide is accurate.",
    ],
  },
  {
    id: "orders-payments",
    number: "3",
    title: "Orders and payments",
    icon: CreditCard,
    paragraphs: [
      "Payments are processed through Razorpay. Please provide accurate contact and delivery details. After you place an order, we will contact you to arrange delivery.",
    ],
  },
  {
    id: "delivery",
    number: "4",
    title: "Delivery",
    icon: MapPin,
    paragraphs: [
      "We currently deliver only within Gumla, Jharkhand, India. We will contact you to coordinate delivery after you place an order.",
    ],
  },
  {
    id: "cancellation",
    number: "5",
    title: "Cancellation",
    icon: Ban,
    paragraphs: [
      "You may cancel an order at any time before delivery. If you have already paid, you will receive a full refund. Contact us using the details below to request cancellation.",
    ],
  },
  {
    id: "returns-refunds",
    number: "6",
    title: "Returns and refunds",
    icon: RotateCcw,
    paragraphs: [
      "You may request a return within 5 days of delivery if an item is damaged or if you change your mind. Contact us with your order details and the reason for the return so we can arrange the next steps.",
      "We aim to process refunds within 5 business days. The time for the refund to appear in your account may depend on Razorpay and your payment provider. Contact us if you need help with a refund.",
      "Nothing in these terms limits rights available to you under applicable consumer law.",
    ],
  },
  {
    id: "use-of-skoolbox",
    number: "7",
    title: "Use of SkoolBox",
    icon: ShieldCheck,
    paragraphs: [
      "Please use the app and website lawfully and do not misuse the service or provide false order information.",
    ],
  },
  {
    id: "changes",
    number: "8",
    title: "Changes to these terms",
    icon: RefreshCw,
    paragraphs: [
      "We may update these terms from time to time. The current version will be published on this page with its updated date.",
    ],
  },
  {
    id: "contact",
    number: "9",
    title: "Contact",
    icon: Phone,
    isContact: true,
    paragraphs: [],
  },
];

export default function Terms() {
  const { hash } = useLocation();
  const [activeId, setActiveId] = useState(() => {
    const id = hash.replace(/^#/, "");
    return SECTIONS.some((s) => s.id === id) ? id : SECTIONS[0].id;
  });

  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id || !SECTIONS.some((s) => s.id === id)) return;
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => clearTimeout(timer);
  }, [hash]);

  const jumpToSection = (id) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div
      className="terms-page relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#f4f7ff] via-[#f8faff] to-[#eef4ff] text-gray-800 pt-20 sm:pt-24 pb-16"
      style={{ "--brand": "37,99,235", "--brand-2": "245,158,11" }}
    >
      {/* Ambient background halos matching the store's Liquid Glass theme */}
      <div
        className="terms-blob terms-blob--1 pointer-events-none fixed -top-24 -left-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full"
        aria-hidden="true"
      />
      <div
        className="terms-blob terms-blob--2 pointer-events-none fixed bottom-10 -right-24 w-80 h-80 sm:w-[26rem] sm:h-[26rem] rounded-full"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Back link */}
        <div>
          <Link
            to="/"
            className="terms-pill inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to SkoolBox Store
          </Link>
        </div>

        {/* Hero header card */}
        <header className="terms-card rounded-3xl p-5 sm:p-8 lg:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50/90 border border-blue-200/80 text-blue-700 text-xs font-bold tracking-wide">
                <Scale size={13} />
                Legal &amp; Store Policy
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-gray-900">
                SkoolBox Terms of Service
              </h1>
              <p className="text-sm sm:text-base text-gray-600 max-w-2xl leading-relaxed">
                Clear, straightforward terms covering orders, Razorpay payments, Gumla local delivery,
                cancellations, returns, and customer support.
              </p>
            </div>

            <div className="terms-inset rounded-2xl px-4 py-3 inline-flex items-center gap-2.5 self-start md:self-auto shrink-0">
              <CalendarDays size={16} className="text-blue-600 shrink-0" />
              <div className="text-xs leading-tight">
                <p className="text-gray-400 font-medium">Last updated</p>
                <p className="font-bold text-gray-900 mt-0.5">23 December 2026</p>
              </div>
            </div>
          </div>

          {/* Key policy highlights grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="terms-inset rounded-2xl p-3.5 sm:p-4 flex items-start gap-3"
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
        </header>

        {/* Mobile / Tablet quick section jump bar */}
        <nav
          aria-label="Terms sections"
          className="lg:hidden -mx-4 px-4 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-2 w-max pb-1">
            {SECTIONS.map((sec) => {
              const isActive = activeId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "terms-pill text-gray-600 hover:text-blue-700"
                  }`}
                >
                  {sec.number}. {sec.title}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main dual-column layout on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 lg:gap-8 items-start">
          {/* Sticky Desktop Table of Contents */}
          <aside className="hidden lg:block sticky top-24 space-y-4">
            <div className="terms-card rounded-3xl p-4 space-y-2">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                Contents
              </p>
              <nav aria-label="Table of contents" className="space-y-1">
                {SECTIONS.map((sec) => {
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
            <div className="terms-card rounded-3xl p-4 space-y-3">
              <p className="text-xs font-bold text-gray-900">Need order or refund help?</p>
              <p className="text-xs text-gray-500 leading-relaxed">
                Reach us directly for cancellations, returns, or Razorpay refund inquiries.
              </p>
              <a
                href={WHATSAPP_LINK}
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
            {SECTIONS.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                onMouseEnter={() => setActiveId(sec.id)}
                className="terms-card rounded-3xl p-5 sm:p-7 scroll-mt-24 space-y-3.5 transition-shadow hover:shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="terms-icon-chip w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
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
                    {sec.paragraphs.map((text, idx) => (
                      <p
                        key={idx}
                        className="text-sm sm:text-[15px] text-gray-600 leading-relaxed"
                      >
                        {text}
                      </p>
                    ))}
                  </div>
                ) : (
                  <div className="pl-0 sm:pl-[52px] grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="terms-inset rounded-2xl p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
                        <User size={13} className="text-blue-600" />
                        Operator
                      </div>
                      <p className="text-sm font-bold text-gray-900">Nirupa Giri</p>
                    </div>

                    <a
                      href="mailto:skoolboxgumla@gmail.com"
                      className="terms-inset rounded-2xl p-4 space-y-1.5 hover:border-blue-300 transition-colors group"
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
                      className="terms-inset rounded-2xl p-4 space-y-1.5 hover:border-blue-300 transition-colors group"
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
                )}
              </section>
            ))}

            {/* Bottom helpful actions */}
            <div className="terms-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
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
                <Link
                  to="/profile"
                  className="terms-pill px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-gray-700 hover:text-blue-700 transition-colors flex-1 sm:flex-none text-center"
                >
                  My Orders
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>

      <style>{`
        .terms-card {
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow:
            0 18px 40px -22px rgba(var(--brand), 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.95);
        }
        .terms-inset {
          background: rgba(255, 255, 255, 0.65);
          border: 1px solid rgba(226, 232, 240, 0.85);
        }
        .terms-pill {
          background: rgba(255, 255, 255, 0.78);
          border: 1px solid rgba(255, 255, 255, 0.95);
          box-shadow: 0 8px 18px -12px rgba(var(--brand), 0.25);
        }
        .terms-icon-chip {
          background: linear-gradient(150deg, rgba(var(--brand), 0.14), rgba(var(--brand), 0.05));
          border: 1px solid rgba(191, 219, 254, 0.8);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }
        .terms-blob {
          filter: blur(75px);
          opacity: 0.22;
        }
        .terms-blob--1 {
          background: radial-gradient(circle at 35% 35%, rgba(var(--brand), 0.55), transparent 70%);
        }
        .terms-blob--2 {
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
          .terms-page * {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
