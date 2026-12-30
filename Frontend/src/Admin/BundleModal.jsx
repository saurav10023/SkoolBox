import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Minus, Plus, Search, Trash2, X } from "lucide-react";
import API from "../api/axios";

const money = (n) => `₹${n.toLocaleString("en-IN")}`;
const priceOf = (it) => Number(it.sizes.find((s) => s.size === it.size)?.price || 0);

// text-base on phones stops iOS from zooming into the field
const field =
  "w-full h-11 rounded-xl border border-gray-300 bg-white px-3 text-base sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const iconBtn =
  "h-10 w-10 shrink-0 flex items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";

const toItem = (prod, size, quantity = 1) => ({
  productId: prod._id,
  name: prod.name,
  sizes: prod.sizes || [],
  size,
  quantity,
});

const BundleModal = ({ bundle, products = [], onClose, onSave, showToast }) => {
  const isEdit = Boolean(bundle?._id);
  const [name, setName] = useState(bundle?.name || "");
  const [description, setDescription] = useState(bundle?.description || "");
  const [items, setItems] = useState(() =>
    (bundle?.items || []).flatMap((it) => {
      const prod =
        typeof it.product === "object" && it.product !== null
          ? it.product
          : products.find((p) => p._id === it.product);
      if (!prod) return [];
      return [toItem(prod, it.size || prod.sizes?.[0]?.size || "", Number(it.quantity || 1))];
    }),
  );
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(isEdit ? "items" : "products"); // phones and tablets only

  // Lock page scroll while open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) => !q || p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q),
    );
  }, [products, query]);

  const total = items.reduce((sum, it) => sum + priceOf(it) * it.quantity, 0);

  const addProduct = (prod) => {
    const size = prod.sizes?.[0]?.size || "";
    if (!size) {
      showToast(`${prod.name} has no sizes/options configured`, "error");
      return;
    }
    setItems((prev) => {
      const found = prev.some((i) => i.productId === prod._id && i.size === size);
      return found
        ? prev.map((i) =>
            i.productId === prod._id && i.size === size ? { ...i, quantity: i.quantity + 1 } : i,
          )
        : [...prev, toItem(prod, size)];
    });
  };

  const updateItem = (index, patch) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));

  const changeSize = (index, size) => {
    const target = items[index];
    if (items.some((it, i) => i !== index && it.productId === target.productId && it.size === size)) {
      showToast(`"${target.name} (${size})" is already in this bundle`, "error");
      return;
    }
    updateItem(index, { size });
  };

  const handleSubmit = async () => {
    if (!name.trim()) return showToast("Bundle name is required", "error");
    if (!items.length) return showToast("Add at least one product to the bundle", "error");
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        items: items.map((it) => ({ product: it.productId, size: it.size, quantity: it.quantity })),
      };
      if (isEdit) await API.patch(`/api/v1/bundles/${bundle._id}`, payload);
      else await API.post("/api/v1/bundles", payload);
      showToast(isEdit ? "Bundle updated" : "Bundle created", "success");
      onSave?.();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save bundle", "error");
    } finally {
      setSaving(false);
    }
  };

  // One pane at a time below lg, side by side from lg up
  const pane = (key) => `${tab === key ? "flex" : "hidden"} lg:flex min-h-0 flex-col gap-3 p-3 sm:p-4`;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bundle-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[90dvh] sm:max-w-2xl sm:rounded-3xl lg:max-w-5xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-2">
          <h3 id="bundle-title" className="text-lg font-black text-gray-900">
            {isEdit ? "Edit bundle" : "Create bundle"}
          </h3>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className={`${iconBtn} bg-gray-100 text-gray-700`}>
            <X size={20} />
          </button>
        </header>

        <div className="grid shrink-0 gap-2 border-b border-gray-200 px-3 py-3 sm:grid-cols-2 sm:px-4">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Bundle name * (e.g. Class 5 Kit)" aria-label="Bundle name" className={field} />
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" aria-label="Description" className={field} />
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-1 bg-gray-100 p-1 lg:hidden">
          {[["products", "Add products"], ["items", `In bundle (${items.length})`]].map(([key, text]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
              className={`h-10 rounded-lg text-sm font-bold ${tab === key ? "bg-white text-blue-700 shadow" : "text-gray-600"}`}
            >
              {text}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] lg:grid-cols-2 lg:divide-x lg:divide-gray-200">
          <section className={pane("products")}>
            <div className="relative shrink-0">
              <Search size={16} className="absolute left-3 top-3.5 text-gray-500" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or category" aria-label="Search products" className={`${field} pl-9`} />
            </div>
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              {matches.slice(0, 30).map((p) => {
                const added = items.reduce((n, i) => (i.productId === p._id ? n + i.quantity : n), 0);
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => addProduct(p)}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-xl border border-gray-200 px-3 py-2 text-left hover:border-blue-400 hover:bg-blue-50 active:bg-blue-100"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-gray-900">{p.name}</span>
                      <span className="block text-xs text-gray-500">{p.category}</span>
                    </span>
                    {added > 0 && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800">{added} added</span>
                    )}
                    <Plus size={20} className="shrink-0 text-blue-600" />
                  </button>
                );
              })}
              {!matches.length && <p className="py-6 text-center text-sm text-gray-500">No products found.</p>}
              {matches.length > 30 && (
                <p className="py-2 text-center text-xs text-gray-500">Showing 30 of {matches.length}. Search to narrow down.</p>
              )}
            </div>
          </section>

          <section className={pane("items")}>
            <h4 className="hidden shrink-0 text-sm font-bold text-gray-800 lg:block">In bundle ({items.length})</h4>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
              {!items.length && (
                <p className="rounded-xl border border-dashed border-gray-300 py-8 text-center text-sm text-gray-500">No products added yet.</p>
              )}
              {items.map((it, idx) => (
                <div key={`${it.productId}-${it.size}`} className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 break-words text-sm font-bold text-gray-900">{it.name}</span>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${it.name}`}
                      className={`${iconBtn} -mr-2 -mt-2 text-red-600 hover:bg-red-50`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {it.sizes.map((s) => (
                      <button
                        key={s.size}
                        type="button"
                        onClick={() => changeSize(idx, s.size)}
                        aria-pressed={s.size === it.size}
                        className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold ${
                          s.size === it.size ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 bg-white text-gray-800 hover:border-blue-400"
                        }`}
                      >
                        {s.size} · ₹{s.price}
                        <span className={s.size === it.size ? "text-blue-100" : s.stock > 0 ? "text-gray-500" : "text-red-600"}>
                          {" "}({s.stock > 0 ? `${s.stock} left` : "out of stock"})
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center rounded-xl border border-gray-300 bg-white">
                      <button type="button" onClick={() => updateItem(idx, { quantity: it.quantity - 1 })} disabled={it.quantity <= 1} aria-label="Decrease quantity" className={`${iconBtn} disabled:opacity-30`}>
                        <Minus size={16} />
                      </button>
                      <span className="min-w-[32px] text-center text-sm font-bold">{it.quantity}</span>
                      <button type="button" onClick={() => updateItem(idx, { quantity: it.quantity + 1 })} aria-label="Increase quantity" className={iconBtn}>
                        <Plus size={16} />
                      </button>
                    </div>
                    <span className="text-base font-extrabold text-gray-900">{money(priceOf(it) * it.quantity)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t border-gray-200 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
          <div className="mr-auto leading-tight">
            <span className="block text-xs text-gray-500">Est. total</span>
            <span className="text-lg font-black text-blue-700">{money(total)}</span>
          </div>
          <button type="button" onClick={onClose} disabled={saving} className="h-11 rounded-xl bg-gray-100 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-200">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? "Saving..." : isEdit ? "Update" : "Save"}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
};

export default BundleModal;