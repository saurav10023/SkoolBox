import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Share2,
  ShieldAlert,
  Sparkles,
  User,
  UserPlus,
  X,
} from "lucide-react";
import API from "../api/axios";

const makeSuggestedUsername = (name) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9._-]/g, "");

const generateTempPassword = () => `SB${Math.floor(100000 + Math.random() * 900000)}`;

export function CreateUserPromptModal({ open, initialData, onClose, onUserCreated }) {
  const [phase, setPhase] = useState("form");
  const [form, setForm] = useState({
    username: "",
    mobileNumber: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setPhase("form");
      setForm({
        username: makeSuggestedUsername(initialData?.name),
        mobileNumber: String(initialData?.mobileNumber || "").replace(/\D/g, "").slice(0, 10),
        email: String(initialData?.email || "").trim(),
        password: generateTempPassword(),
      });
      setShowPassword(true);
      setCreating(false);
      setError("");
      setCreatedResult(null);
      setCopied(false);
    }
  }, [open, initialData]);

  if (!open) return null;

  const isMobileValid = /^[0-9]{10}$/.test(form.mobileNumber);

  const handleConfirmCreate = async (e) => {
    e?.preventDefault?.();
    const cleanUsername = form.username.trim().toLowerCase();
    const cleanMobile = form.mobileNumber.trim();
    const cleanEmail = form.email.trim().toLowerCase();

    if (!cleanUsername || cleanUsername.length < 2) {
      setError("Enter a valid User ID (at least 2 characters)");
      return;
    }
    if (!/^[0-9]{10}$/.test(cleanMobile)) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    if (!form.password || form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setCreating(true);
    setError("");
    try {
      const payload = {
        username: cleanUsername,
        mobileNumber: cleanMobile,
        password: form.password,
        role: "user",
      };
      if (cleanEmail) {
        payload.email = cleanEmail;
      }
      const res = await API.post("/api/v1/users/admin/create-user", payload);
      const createdUser = res.data?.data;
      setCreatedResult({
        user: createdUser,
        plainPassword: form.password,
      });
      setPhase("created");
      onUserCreated?.(createdUser);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create user");
    } finally {
      setCreating(false);
    }
  };

  const activeUser = createdResult?.user;
  const displayUsername = activeUser?.username || form.username.trim().toLowerCase();
  const displayMobile = activeUser?.mobileNumber || form.mobileNumber.trim();
  const displayPassword = createdResult?.plainPassword || form.password;

  const buildShareText = () =>
    `Your Skool Box account is ready for your order:\n\n` +
    `User ID: ${displayUsername}\n` +
    `Mobile: ${displayMobile}\n` +
    `Password: ${displayPassword}\n\n` +
    `Sign in with your User ID or Mobile number to view and track your order in your profile.`;

  const handleCopyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleShareCredentials = async () => {
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Skool Box Login Details",
          text,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyCredentials();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xl p-6 space-y-4 relative">
        <button
          type="button"
          onClick={() => { if (!creating) onClose(); }}
          aria-label="Close"
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-gray-500"
        >
          <X size={16} />
        </button>

        <div
          className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
            phase === "created" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
          }`}
        >
          {phase === "created" ? <CheckCircle2 size={24} /> : <UserPlus size={24} />}
        </div>

        <div className="text-center space-y-1">
          <h3 className="text-lg font-black text-gray-900">
            {phase === "created" ? "User Created & Linked" : "Create User for Order"}
          </h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            {phase === "created"
              ? "Share this User ID and password with the customer so they can view this order in their profile."
              : "Creating a new user account for this order. Set the User ID and password to share with the customer."}
          </p>
        </div>

        {phase === "form" ? (
          <form onSubmit={handleConfirmCreate} className="space-y-3">
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <User size={12} /> User ID (Username) *
              </label>
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="e.g. rahul_sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <Phone size={12} /> Mobile Number *
              </label>
              <input
                value={form.mobileNumber}
                maxLength={10}
                onChange={(e) =>
                  setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, "") })
                }
                placeholder="10-digit mobile number"
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 text-sm text-gray-900 focus:outline-none focus:bg-white ${
                  form.mobileNumber && !isMobileValid
                    ? "border-red-300 focus:border-red-500"
                    : "border-slate-200 focus:border-blue-500"
                }`}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                  <KeyRound size={12} /> Password to Share *
                </label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, password: generateTempPassword() })}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold hover:bg-blue-100"
                >
                  <Sparkles size={11} /> Generate
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min. 6 characters"
                  className="w-full px-3.5 py-2.5 pr-9 rounded-xl border border-slate-200 bg-slate-50 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <Mail size={12} /> Email <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="customer@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-gray-900 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                <ShieldAlert size={14} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={creating}
                className="flex-1 py-2.5 rounded-full border border-gray-300 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="flex-[1.5] py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {creating ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
                {creating ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <User size={13} /> User ID
                </span>
                <span className="text-sm font-extrabold text-slate-900 break-all">{displayUsername}</span>
              </div>
              <div className="h-px bg-slate-200" />
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Phone size={13} /> Mobile
                </span>
                <span className="text-sm font-extrabold text-slate-900">{displayMobile}</span>
              </div>
              <div className="h-px bg-slate-200" />
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <KeyRound size={13} /> Password
                </span>
                <span className="text-sm font-extrabold text-slate-900 break-all">{displayPassword}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="flex-1 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                  {copied ? "Copied!" : "Copy Details"}
                </button>
                <button
                  type="button"
                  onClick={handleShareCredentials}
                  className="flex-1 py-2.5 rounded-full bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Share2 size={14} /> Share ID &amp; Password
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
              >
                Proceed to Order
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
