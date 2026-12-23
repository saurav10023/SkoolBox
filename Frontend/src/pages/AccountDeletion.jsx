import { createElement, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MessageCircle,
  Phone,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";

const WHATSAPP_NUMBER = "917004335880";
const SUPPORT_EMAIL = "skoolboxgumla@gmail.com";

const STEPS = [
  {
    step: "1",
    title: "Provide account identifier",
    description:
      "Sign in for instant account deletion, or enter your mobile number or username below.",
    icon: User,
  },
  {
    step: "2",
    title: "Confirm or message WhatsApp",
    description:
      "Signed-in customers confirm with their password; logged-out users send a WhatsApp request to +91 7004335880.",
    icon: MessageCircle,
  },
  {
    step: "3",
    title: "Account & profile removed",
    description:
      "Your profile, credentials, addresses, and cart are deleted permanently.",
    icon: CheckCircle2,
  },
];

const DELETED_ITEMS = [
  "Account profile & login credentials (username, mobile number, bcrypt password hash)",
  "Optional contact email address stored on your account",
  "Saved delivery addresses and shopping cart items",
  "Access to sign in to the SkoolBox account",
];

const RETAINED_ITEMS = [
  "Certain order, payment, or transaction records where required or permitted by applicable law or accounting/business-record obligations",
  "Razorpay payment references handled under Razorpay's own policies",
  "Specific retention periods have not yet been set; retained records are kept only as necessary and handled in accordance with applicable law",
];

export default function AccountDeletion() {
  const { user, clearAuthSession } = useAuth();

  // Logged-out / WhatsApp request state
  const [identifier, setIdentifier] = useState("");
  const [reason, setReason] = useState("");
  const [copied, setCopied] = useState(false);

  // Logged-in self-service deletion state
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deletedSuccess, setDeletedSuccess] = useState(false);

  const trimmedId = identifier.trim();
  const trimmedReason = reason.trim();

  const requestMessage = [
    "Hello SkoolBox, I would like to request deletion of my account and personal data.",
    `Mobile number / Username: ${trimmedId || "[Enter your mobile number or username]"}`,
    ...(trimmedReason ? [`Reason (optional): ${trimmedReason}`] : []),
  ].join("\n");

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    requestMessage
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(requestMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSelfDelete = async (e) => {
    e.preventDefault();
    if (!password || !confirmed || deleting) return;

    setDeleting(true);
    setDeleteError("");
    try {
      await API.delete("/api/v1/users/delete-account", {
        data: { password },
        _retry: true,
        _skipAuthRedirect: true,
      });
      clearAuthSession();
      setPassword("");
      setConfirmed(false);
      setDeletedSuccess(true);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || "Failed to delete account. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="del-page relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#f4f7ff] via-[#f8faff] to-[#eef4ff] text-gray-800 pt-20 sm:pt-24 pb-16"
      style={{ "--brand": "37,99,235", "--brand-2": "245,158,11" }}
    >
      {/* Ambient blobs */}
      <div
        className="del-blob del-blob--1 pointer-events-none fixed -top-24 -left-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full"
        aria-hidden="true"
      />
      <div
        className="del-blob del-blob--2 pointer-events-none fixed bottom-10 -right-24 w-80 h-80 sm:w-[26rem] sm:h-[26rem] rounded-full"
        aria-hidden="true"
      />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Top nav links */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="del-pill inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to SkoolBox Store
          </Link>

          <Link
            to="/privacy#account-deletion"
            className="del-pill inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-700 hover:text-blue-700 transition-colors"
          >
            <FileText size={14} className="text-blue-600" />
            Privacy Policy
          </Link>
        </div>

        {/* Hero Header */}
        <header className="del-card rounded-3xl p-5 sm:p-8 lg:p-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50/90 border border-red-200/80 text-red-700 text-xs font-bold tracking-wide">
                <Trash2 size={13} />
                Account &amp; Data Deletion
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-gray-900">
                Delete Your SkoolBox Account
              </h1>
              <p className="text-sm sm:text-base text-gray-600 max-w-2xl leading-relaxed">
                Signed-in customers can permanently delete their account here immediately, or
                request account and data deletion through WhatsApp without signing in.
              </p>
            </div>

            <div className="del-inset rounded-2xl px-4 py-3 inline-flex items-center gap-2.5 self-start md:self-auto shrink-0">
              <CalendarDays size={16} className="text-blue-600 shrink-0" />
              <div className="text-xs leading-tight">
                <p className="text-gray-400 font-medium">Last updated</p>
                <p className="font-bold text-gray-900 mt-0.5">23 December 2026</p>
              </div>
            </div>
          </div>

          {/* 3-Step strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {STEPS.map((item) => (
              <div key={item.step} className="del-inset rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-xl bg-blue-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    {createElement(item.icon, { size: 15, className: "text-blue-600 shrink-0" })}
                    <h2 className="text-sm font-bold text-gray-900 truncate">{item.title}</h2>
                  </div>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </header>

        {/* Primary Deletion Section: Success state / Signed-in self-service / WhatsApp request */}
        {deletedSuccess ? (
          <section className="del-card rounded-3xl p-6 sm:p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <CheckCircle2 size={28} className="text-emerald-600" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900">
              Your Account Has Been Deleted
            </h2>
            <p className="text-sm text-gray-600 max-w-lg mx-auto leading-relaxed">
              Your SkoolBox profile, credentials, saved addresses, and cart have been permanently
              removed, and you have been signed out. Order or payment records required for legal or
              accounting obligations are retained only as necessary.
            </p>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors shadow-sm"
              >
                Return to Home
              </Link>
            </div>
          </section>
        ) : user ? (
          <section className="del-card rounded-3xl p-5 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-red-50 border border-red-200/80 flex items-center justify-center shrink-0">
                  <Trash2 size={18} className="text-red-600" />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
                    Delete Your Account Permanently
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Signed in as{" "}
                    <span className="font-bold text-gray-800">
                      {user.username || user.mobileNumber}
                    </span>
                    {user.mobileNumber && user.username ? ` (${user.mobileNumber})` : ""}
                  </p>
                </div>
              </div>
              <Link
                to="/profile"
                className="del-pill text-xs font-semibold text-blue-700 hover:text-blue-800 self-start sm:self-auto"
              >
                View Profile
              </Link>
            </div>

            {user.role === "admin" ? (
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-800 bg-amber-50/85 border border-amber-200/80 rounded-2xl px-4 py-3.5">
                <AlertCircle size={16} className="shrink-0 text-amber-600" />
                <span>
                  Admin accounts cannot be self-deleted from this page. Contact support if store
                  administrator access needs to be reassigned.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSelfDelete} className="space-y-4">
                {deleteError && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-red-700 bg-red-50/85 border border-red-200/80 rounded-xl px-3.5 py-2.5">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{deleteError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-delete-password"
                    className="block text-xs font-bold text-gray-700"
                  >
                    Enter Current Password to Confirm <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="confirm-delete-password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your account password"
                      className="del-input w-full pl-10 pr-11 py-2.5 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <label className="del-inset rounded-2xl p-3.5 flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500 shrink-0"
                  />
                  <span className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    I understand this permanently deletes my SkoolBox account, saved addresses, and
                    cart, and cannot be undone. Order or payment records required by law may be
                    retained.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={!password || !confirmed || deleting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  {deleting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Deleting Account...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} /> Delete My Account Permanently
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        ) : (
          <section className="del-card rounded-3xl p-5 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="del-icon-chip w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
                  <ShieldAlert size={18} className="text-blue-600" />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
                    Request Account Deletion via WhatsApp
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Enter your registered mobile number or username to send a deletion request, or{" "}
                    <Link to="/login" className="text-blue-600 font-semibold hover:underline">
                      sign in
                    </Link>{" "}
                    to delete immediately.
                  </p>
                </div>
              </div>

              <Link
                to="/login"
                className="del-pill inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 self-start sm:self-auto shrink-0"
              >
                <LogIn size={13} />
                Sign In to Delete Now
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="deletion-identifier"
                  className="block text-xs font-bold text-gray-700"
                >
                  Mobile Number or Username <span className="text-red-500">*</span>
                </label>
                <input
                  id="deletion-identifier"
                  type="text"
                  placeholder="e.g. 9876543210 or your username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="del-input w-full px-3.5 py-2.5 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="deletion-reason"
                  className="block text-xs font-bold text-gray-700"
                >
                  Reason (optional)
                </label>
                <input
                  id="deletion-reason"
                  type="text"
                  placeholder="Optional note or feedback"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="del-input w-full px-3.5 py-2.5 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Prepared message preview */}
            <div className="del-inset rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  WhatsApp Message Preview
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 transition-colors"
                >
                  {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  {copied ? "Copied" : "Copy text"}
                </button>
              </div>
              <pre className="text-xs sm:text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                {requestMessage}
              </pre>
            </div>

            {!trimmedId && (
              <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50/85 border border-amber-200/80 rounded-xl px-3.5 py-2.5">
                <AlertCircle size={14} className="shrink-0" />
                <span>
                  Please enter your mobile number or username above so SkoolBox can identify your
                  account.
                </span>
              </div>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <MessageCircle size={17} />
              Request Deletion via WhatsApp (+91 7004335880)
            </a>
          </section>
        )}

        {/* Deleted vs Retained Breakdown */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="del-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-50 border border-red-200/80 flex items-center justify-center shrink-0">
                <Trash2 size={16} className="text-red-600" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                Data Removed Upon Deletion
              </h2>
            </div>
            <ul className="space-y-2">
              {DELETED_ITEMS.map((item, idx) => (
                <li
                  key={idx}
                  className="del-inset rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm text-gray-600 leading-relaxed"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="del-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
                <Clock size={16} className="text-amber-600" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                Data Retained Where Required
              </h2>
            </div>
            <ul className="space-y-2">
              {RETAINED_ITEMS.map((item, idx) => (
                <li
                  key={idx}
                  className="del-inset rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs sm:text-sm text-gray-600 leading-relaxed"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Direct Operator Contact */}
        <section className="del-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
            Operator Contact Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="del-inset rounded-2xl p-4 space-y-1">
              <p className="text-xs font-semibold text-gray-400">Operator</p>
              <p className="text-sm font-bold text-gray-900">Nirupa Giri — SkoolBox</p>
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="del-inset rounded-2xl p-4 space-y-1 hover:border-blue-300 transition-colors group"
            >
              <p className="text-xs font-semibold text-gray-400 flex items-center gap-1.5">
                <Mail size={12} className="text-blue-600" /> Email
              </p>
              <p className="text-sm font-bold text-blue-700 group-hover:underline break-all">
                {SUPPORT_EMAIL}
              </p>
            </a>
            <a
              href={`tel:+${WHATSAPP_NUMBER}`}
              className="del-inset rounded-2xl p-4 space-y-1 hover:border-blue-300 transition-colors group"
            >
              <p className="text-xs font-semibold text-gray-400 flex items-center gap-1.5">
                <Phone size={12} className="text-blue-600" /> Phone / WhatsApp
              </p>
              <p className="text-sm font-bold text-blue-700 group-hover:underline">
                +91 7004335880
              </p>
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-500">
            <span>Delivery area: Gumla, Jharkhand, India</span>
            <div className="flex items-center gap-3">
              <Link to="/privacy" className="font-semibold text-blue-600 hover:underline">
                Privacy Policy
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/terms" className="font-semibold text-blue-600 hover:underline">
                Terms of Service
              </Link>
            </div>
          </div>
        </section>
      </div>

      <style>{`
        .del-card {
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow:
            0 18px 40px -22px rgba(var(--brand), 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.95);
        }
        .del-inset {
          background: rgba(255, 255, 255, 0.65);
          border: 1px solid rgba(226, 232, 240, 0.85);
        }
        .del-pill {
          background: rgba(255, 255, 255, 0.78);
          border: 1px solid rgba(255, 255, 255, 0.95);
          padding: 0.45rem 0.85rem;
          border-radius: 9999px;
          box-shadow: 0 8px 18px -12px rgba(var(--brand), 0.25);
        }
        .del-input {
          background: rgba(255, 255, 255, 0.8);
          border: 1px solid rgba(203, 213, 225, 0.9);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .del-input:focus {
          border-color: rgba(var(--brand), 0.7);
          box-shadow: 0 0 0 3px rgba(var(--brand), 0.14);
        }
        .del-icon-chip {
          background: linear-gradient(150deg, rgba(var(--brand), 0.14), rgba(var(--brand), 0.05));
          border: 1px solid rgba(191, 219, 254, 0.8);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }
        .del-blob {
          filter: blur(75px);
          opacity: 0.22;
        }
        .del-blob--1 {
          background: radial-gradient(circle at 35% 35%, rgba(var(--brand), 0.55), transparent 70%);
        }
        .del-blob--2 {
          background: radial-gradient(circle at 65% 60%, rgba(var(--brand-2), 0.4), transparent 70%);
        }
        @media (prefers-reduced-motion: reduce) {
          .del-page * {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
