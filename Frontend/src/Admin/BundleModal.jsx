import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Boxes, Loader2, Minus, Plus, Search, Trash2, X } from "lucide-react";
import API from "../api/axios";

const hasSizes = (p) => Boolean(p?.sizes?.length);

const priceRangeText = (prod) => {
  const prices = (prod?.sizes || []).map((s) => Number(s.price || 0)).filter((n) => n > 0);
  if (!prices.length) return "No options";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max
    ? `₹${min.toLocaleString("en-IN")}`
    : `₹${min.toLocaleString("en-IN")} – ₹${max.toLocaleString("en-IN")}`;
};

const toItem = (prod, quantity = 1) => ({
  productId: prod._id,
  name: prod.name,
  category: prod.category || "",
  product: prod,
  quantity,
});

const field =
  "w-full h-11 rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 text-base sm:text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors";

const Stepper = ({ qty, name, onMinus, onPlus }) => (
  <div className="inline-flex items-center rounded-full border border-gray-200 bg-white p-0.5 shadow-xs">
    <button
      type="button"
      onClick={onMinus}
      aria-label={qty === 1 ? `Remove ${name}` : `Decrease ${name}`}
      className="flex h-8 w-8 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 transition-colors"
    >
      {qty === 1 ? <Trash2 size={14} className="text-red-600" /> : <Minus size={14} />}
    </button>
    <span className="min-w-[30px] text-center text-xs font-extrabold text-gray-900">{qty}×</span>
    <button
      type="button"
      onClick={onPlus}
      aria-label={`Increase ${name}`}
      className="flex h-8 w-8 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 transition-colors"
    >
      <Plus size={14} />
    </button>
  </div>
);

const ProductPicker = ({ products, items, onClose, onConfirm }) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [draft, setDraft] = useState({});

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(),
    [products],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!category || p.category === category) &&
        (!q || p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)),
    );
  }, [products, query, category]);

  const inBundle = useMemo(
    () => Object.fromEntries(items.map((i) => [i.productId, i.quantity])),
    [items],
  );

  const change = (id, delta) =>
    setDraft((prev) => {
      const next = { ...prev, [id]: (prev[id] || 0) + delta };
      if (next[id] <= 0) delete next[id];
      return next;
    });

  const unselected = visible.filter((p) => hasSizes(p) && !draft[p._id] && !inBundle[p._id]);
  const selectShown = () =>
    setDraft((prev) => ({
      ...prev,
      ...Object.fromEntries(unselected.map((p) => [p._id, 1])),
    }));

  const count = Object.keys(draft).length;
  const units = Object.values(draft).reduce((sum, q) => sum + q, 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add products to bundle"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[82dvh] sm:max-w-3xl sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-3.5">
          <h3 className="text-base font-extrabold text-gray-900">Add products</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product picker"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200"
          >
            <X size={18} />
          </button>
        </header>

        <div className="shrink-0 space-y-2.5 border-b border-gray-100 px-5 py-3">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product or category..."
              aria-label="Search products"
              autoFocus
              className={`${field} pl-10 pr-10 rounded-full`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {["", ...categories].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat || "all"}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition-all ${
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {cat || "All"}
                  </button>
                );
              })}
            </div>
          )}

          {unselected.length > 1 && (
            <button
              type="button"
              onClick={selectShown}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Select all {unselected.length} shown (1× each)
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              No matching products. Try another search or category.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {visible.map((p) => {
                const qty = draft[p._id] || 0;
                const available = hasSizes(p);
                return (
                  <div
                    key={p._id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all ${
                      qty > 0
                        ? "border-blue-500 bg-blue-50/70 shadow-xs"
                        : "border-gray-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!available}
                      onClick={() => change(p._id, 1)}
                      className={`min-w-0 flex-1 text-left ${!available ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <span className="block truncate text-sm font-bold text-gray-900">{p.name}</span>
                      <span className="block text-xs text-gray-500 capitalize">
                        {!available
                          ? "No sizes/options configured"
                          : `${p.category || "Product"} · ${priceRangeText(p)}`}
                      </span>
                      {inBundle[p._id] > 0 && (
                        <span className="mt-0.5 inline-block text-[11px] font-bold text-blue-600">
                          {inBundle[p._id]}× already in bundle
                        </span>
                      )}
                    </button>

                    {qty > 0 ? (
                      <Stepper
                        qty={qty}
                        name={p.name}
                        onMinus={() => change(p._id, -1)}
                        onPlus={() => change(p._id, 1)}
                      />
                    ) : (
                      available && (
                        <button
                          type="button"
                          onClick={() => change(p._id, 1)}
                          aria-label={`Select ${p.name}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                        >
                          <Plus size={16} />
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 bg-gray-50/80 px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">
              {count ? `${count} selected · ${units} units` : "Nothing selected"}
            </p>
            {count > 0 && (
              <button
                type="button"
                onClick={() => setDraft({})}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={!count}
            onClick={() => onConfirm(draft)}
            className="h-10 rounded-full bg-blue-600 px-5 text-xs font-extrabold text-white hover:bg-blue-700 disabled:opacity-40 transition-colors"
          >
            {count ? `Add all (${units})` : "Add all"}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
};

const BundleModal = ({ bundle, products = [], onClose, onSave, showToast }) => {
  const isEdit = Boolean(bundle?._id);
  const [name, setName] = useState(bundle?.name || "");
  const [description, setDescription] = useState(bundle?.description || "");
  const [items, setItems] = useState(() => {
    const merged = new Map();
    for (const it of bundle?.items || []) {
      const prod =
        typeof it.product === "object" && it.product !== null
          ? it.product
          : products.find((p) => p._id === it.product);
      if (!prod) continue;
      const qty = Math.max(1, Number(it.quantity || 1));
      const prev = merged.get(prod._id);
      merged.set(prod._id, toItem(prod, prev ? prev.quantity + qty : qty));
    }
    return Array.from(merged.values());
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !saving) {
        if (pickerOpen) setPickerOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, pickerOpen, onClose]);

  const byId = useMemo(() => Object.fromEntries(products.map((p) => [p._id, p])), [products]);

  const addDraft = (draft) => {
    setItems((prev) => {
      const next = [...prev];
      for (const [id, addQty] of Object.entries(draft)) {
        const prod = byId[id];
        if (!prod) continue;
        const idx = next.findIndex((i) => i.productId === id);
        if (idx >= 0) next[idx] = { ...next[idx], quantity: next[idx].quantity + addQty };
        else next.push(toItem(prod, addQty));
      }
      return next;
    });
    setPickerOpen(false);
  };

  const stepQty = (index, delta) =>
    setItems((prev) =>
      prev.flatMap((it, i) => {
        if (i !== index) return [it];
        const q = it.quantity + delta;
        return q > 0 ? [{ ...it, quantity: q }] : [];
      }),
    );

  const totalUnits = items.reduce((sum, it) => sum + it.quantity, 0);

  const handleSubmit = async () => {
    if (!name.trim()) return showToast("Bundle name is required", "error");
    if (!items.length) return showToast("Add at least one product to the bundle", "error");
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        items: items.map((it) => ({ product: it.productId, quantity: it.quantity })),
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

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm sm:p-4"
        onClick={() => !saving && onClose()}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bundle-title"
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-xl sm:rounded-3xl"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-3.5">
            <h3 id="bundle-title" className="text-lg font-black text-gray-900">
              {isEdit ? "Edit bundle" : "Create bundle"}
            </h3>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              <X size={18} />
            </button>
          </header>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="space-y-2.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Bundle name * (e.g. Class 5 Kit)"
                aria-label="Bundle name"
                className={field}
              />
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (optional)"
                aria-label="Description"
                className={field}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <h4 className="text-sm font-extrabold text-gray-900">Items ({items.length})</h4>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-2 text-xs font-extrabold text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <Plus size={14} /> Add products
              </button>
            </div>

            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/70 px-4 py-8 text-center space-y-1.5">
                <Boxes size={24} className="mx-auto text-blue-400" />
                <p className="text-sm font-bold text-gray-800">No products added yet</p>
                <p className="text-xs text-gray-500">
                  Tap <span className="font-bold text-blue-600">+ Add products</span> to pick items for this kit.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {items.map((it, idx) => (
                  <div
                    key={it.productId}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50/70 p-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="truncate text-sm font-bold text-gray-900">{it.name}</p>
                      <p className="text-xs text-gray-500 capitalize">
                        {it.category || "Product"} · {priceRangeText(it.product)}
                      </p>
                      <span className="inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                        Size/option chosen at order time
                      </span>
                    </div>
                    <Stepper
                      qty={it.quantity}
                      name={it.name}
                      onMinus={() => stepQty(idx, -1)}
                      onPlus={() => stepQty(idx, 1)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <footer className="flex shrink-0 items-center gap-2 border-t border-gray-200 bg-gray-50/70 px-5 py-3.5">
            <div className="mr-auto leading-tight">
              <span className="block text-[11px] font-semibold text-gray-500">Bundle contents</span>
              <span className="text-sm font-black text-blue-700">
                {items.length} {items.length === 1 ? "product" : "products"} · {totalUnits}{" "}
                {totalUnits === 1 ? "unit" : "units"}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 rounded-full bg-gray-200/80 px-4 text-xs font-bold text-gray-700 hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="flex h-10 items-center gap-1.5 rounded-full bg-blue-600 px-5 text-xs font-extrabold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              {saving ? "Saving..." : isEdit ? "Update bundle" : "Create bundle"}
            </button>
          </footer>
        </div>
      </div>

      {pickerOpen && (
        <ProductPicker
          products={products}
          items={items}
          onClose={() => setPickerOpen(false)}
          onConfirm={addDraft}
        />
      )}
    </>,
    document.body,
  );
};

export default BundleModal;
