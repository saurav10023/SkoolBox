import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Phone,
  Search,
  Share2,
  ShieldAlert,
  User,
  UserPlus,
  X,
} from "lucide-react";
import API from "../api/axios";

export function UserPickerModal({ open, selectedUserId, onSelect, onClose }) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  const searchUsers = useCallback(async (text) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError("");
    try {
      const res = await API.get("/api/v1/admin/usersearch", {
        params: { query: text.trim(), limit: 30 },
      });
      if (reqId !== requestIdRef.current) return;
      setUsers(res.data?.data?.users || []);
    } catch (err) {
      if (reqId === requestIdRef.current) {
        setError(err.response?.data?.message || "Failed to load users");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => searchUsers(query), 220);
    return () => clearTimeout(timer);
  }, [open, query, searchUsers]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="w-full sm:max-w-lg bg-white/95 backdrop-blur-xl rounded-t-3xl sm:rounded-3xl border border-white/80 shadow-2xl max-h-[82vh] flex flex-col overflow-hidden"
        style={{ "--brand": "37,99,235" }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-base font-black text-gray-900">Select Existing User</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user picker"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-gray-600"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 pt-3 pb-2">
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-slate-100 border border-slate-200/80">
            <Search size={15} className="text-gray-400 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by username, mobile or email"
              className="flex-1 text-sm bg-transparent text-gray-800 focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2 pb-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-500 text-xs">
              <Loader2 size={20} className="animate-spin text-blue-600" />
              Searching users...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
              <AlertCircle size={22} className="text-red-500" />
              <p className="text-xs text-red-600 font-medium">{error}</p>
              <button
                type="button"
                onClick={() => searchUsers(query)}
                className="px-4 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold"
              >
                Retry
              </button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-gray-400 text-xs">
              <User size={24} />
              No matching users found
            </div>
          ) : (
            users.map((u) => {
              const isSelected = u._id === selectedUserId;
              const isBlocked = !!u.isBlocked;
              return (
                <button
                  key={u._id}
                  type="button"
                  disabled={isBlocked}
                  onClick={() => {
                    onSelect(u);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? "bg-blue-50/90 border-blue-300"
                      : "bg-slate-50/80 border-slate-200/70 hover:bg-blue-50/50"
                  } ${isBlocked ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                    {(u.username || "U").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-gray-900 truncate">@{u.username}</span>
                      {u.role === "admin" && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">
                          Admin
                        </span>
                      )}
                      {isBlocked && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                          Blocked
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {u.mobileNumber}
                      {u.email ? ` · ${u.email}` : ""}
                    </p>
                  </div>
                  {isSelected && <CheckCircle2 size={18} className="text-blue-600 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function CreateUserPromptModal({ open, draftUser, onCancel, onUserCreated }) {
  const [phase, setPhase] = useState("confirm");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setPhase("confirm");
      setCreating(false);
      setError("");
      setCreatedResult(null);
      setCopied(false);
    }
  }, [open]);

  if (!open) return null;

  const handleConfirmCreate = async () => {
    if (!draftUser) return;
    setCreating(true);
    setError("");
    try {
      const payload = {
        username: draftUser.username.trim().toLowerCase(),
        mobileNumber: draftUser.mobileNumber.trim(),
        password: draftUser.password,
        role: "user",
      };
      if (draftUser.email?.trim()) {
        payload.email = draftUser.email.trim().toLowerCase();
      }
      const res = await API.post("/api/v1/users/admin/create-user", payload);
      const createdUser = res.data?.data;
      setCreatedResult({
        user: createdUser,
        plainPassword: draftUser.password,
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
  const displayUsername = activeUser?.username || draftUser?.username?.trim().toLowerCase() || "";
  const displayMobile = activeUser?.mobileNumber || draftUser?.mobileNumber?.trim() || "";
  const displayPassword = createdResult?.plainPassword || draftUser?.password || "";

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
        // Fallback to copy if share cancelled/unsupported
      }
    }
    await handleCopyCredentials();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xl p-6 space-y-4">
        <div
          className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
            phase === "created" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
          }`}
        >
          {phase === "created" ? <CheckCircle2 size={24} /> : <UserPlus size={24} />}
        </div>

        <div className="text-center space-y-1">
          <h3 className="text-lg font-black text-gray-900">
            {phase === "created" ? "User Created & Linked" : "Create User for Order?"}
          </h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            {phase === "created"
              ? "Share this User ID and password with the customer so they can view this order in their profile."
              : "You are creating a customer account to attach to this order. Confirm these credentials before creating."}
          </p>
        </div>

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

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
            <ShieldAlert size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {phase === "confirm" ? (
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={creating}
              className="flex-1 py-2.5 rounded-full border border-gray-300 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmCreate}
              disabled={creating}
              className="flex-[1.4] py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {creating ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
              {creating ? "Creating..." : "Create User"}
            </button>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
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
                <Share2 size={14} /> Share ID & Password
              </button>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
            >
              Proceed to Order
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
