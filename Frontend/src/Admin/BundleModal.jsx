import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Minus, Plus, Search, Trash2, X } from "lucide-react";
import API from "../api/axios";

const BundleModal = ({ bundle, products = [], onClose, onSave, showToast }) => {
  const isEdit = Boolean(bundle?._id);
  const [name, setName] = useState(bundle?.name || "");
  const [description, setDescription] = useState(bundle?.description || "");
  const [items, setItems] = useState(() =>
    (bundle?.items || [])
      .map((it) => {
        const prod =
          typeof it.product === "object" && it.product !== null
            ? it.product
            : products.find((p) => p._id === it.product);
        if (!prod) return null;
        return {
          productId: prod._id,
          name: prod.name,
          sizes: prod.sizes || [],
          size: it.size || prod.sizes?.[0]?.size || "",
          quantity: Number(it.quantity || 1),
        };
      })
      .filter(Boolean),
  );
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q),
    );
  }, [products, query]);

  const bundleTotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const price = Number(it.sizes.find((s) => s.size === it.size)?.price || 0);
        return sum + price * it.quantity;
      }, 0),
    [items],
  );

  const addProduct = (prod) => {
    const firstSize = prod.sizes?.[0]?.size || "";
    if (!firstSize) {
      showToast(`${prod.name} has no sizes/options configured`, "error");
      return;
    }
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod._id && i.size === firstSize);
      if (idx >= 0) {
        return prev.map((it, i) => (i === idx ? { ...it, quantity: it.quantity + 1 } : it));
      }
      return [
        ...prev,
        {
          productId: prod._id,
          name: prod.name,
          sizes: prod.sizes || [],
          size: firstSize,
          quantity: 1,
        },
      ];
    });
  };

  const changeSize = (index, nextSize) => {
    setItems((prev) => {
      const target = prev[index];
      if (!target) return prev;
      if (prev.some((it, i) => i !== index && it.productId === target.productId && it.size === nextSize)) {
        showToast(`"${target.name} (${nextSize})" is already in this bundle`, "error");
        return prev;
      }
      return prev.map((it, i) => (i === index ? { ...it, size: nextSize } : it));
    });
  };

  const changeQty = (index, delta) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === index ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it,
      ),
    );
  };

  const removeItem = (index) => setItems((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async () => {
    if (!name.trim()) {
      showToast("Bundle name is required", "error");
      return;
    }
    if (items.length === 0) {
      showToast("Add at least one product to the bundle", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        items: items.map((it) => ({
          product: it.productId,
          size: it.size,
          quantity: it.quantity,
        })),
      };
      if (isEdit) {
        await API.patch(`/api/v1/bundles/${bundle._id}`, payload);
        showToast("Bundle updated", "success");
      } else {
        await API.post("/api/v1/bundles", payload);
        showToast("Bundle created", "success");
      }
      onSave?.();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save bundle", "error");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ "--brand": "37,99,235" }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-modal w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/60 shrink-0">
          <div>
            <h3 className="text-base font-black text-gray-900">
              {isEdit ? "Edit Bundle" : "Create Bundle"}
            </h3>
            <p className="text-xs text-gray-500">Admin-only kit for fast order creation</p>
          </div>
          <button onClick={onClose} className="glass-icon-btn w-8 h-8 rounded-xl flex items-center justify-center text-gray-500">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600">Bundle Name *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Class 5 Complete Kit"
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional note for admins"
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-600">Add Products to Bundle</label>
            <div className="glass-input-wrap flex items-center gap-2 px-3 py-2 rounded-xl">
              <Search size={14} className="text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products by name or category..."
                className="w-full text-sm bg-transparent focus:outline-none"
              />
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
              {filteredProducts.slice(0, 20).map((p) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => addProduct(p)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs bg-white/60 hover:bg-blue-50 border border-white/80 transition-colors"
                >
                  <span className="font-semibold text-gray-800 truncate">{p.name}</span>
                  <span className="text-blue-600 font-bold shrink-0 ml-2">+ Add ({p.category})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-600">
                Bundle Items ({items.length})
              </label>
              {items.length > 0 && (
                <span className="text-xs font-black text-blue-600">
                  Est. Total: ₹{bundleTotal.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            {items.length === 0 ? (
              <p className="text-xs text-gray-400 py-3 text-center glass-inset-panel rounded-xl">
                No products added yet. Pick products above.
              </p>
            ) : (
              <div className="space-y-2">
                {items.map((it, idx) => {
                  const price = Number(it.sizes.find((s) => s.size === it.size)?.price || 0);
                  return (
                    <div key={`${it.productId}-${it.size}-${idx}`} className="glass-inset-panel rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-gray-800">{it.name}</span>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {it.sizes.map((s) => (
                          <button
                            key={s.size}
                            type="button"
                            onClick={() => changeSize(idx, s.size)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              s.size === it.size
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white/70 text-gray-700 border-white/80 hover:border-blue-300"
                            }`}
                          >
                            {s.size} · ₹{s.price} (Stock: {s.stock})
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 bg-white/70 rounded-lg px-2 py-1 border border-white/80">
                          <button type="button" onClick={() => changeQty(idx, -1)} className="p-0.5 text-gray-600">
                            <Minus size={12} />
                          </button>
                          <span className="text-xs font-bold text-gray-800 min-w-[16px] text-center">{it.quantity}</span>
                          <button type="button" onClick={() => changeQty(idx, 1)} className="p-0.5 text-gray-600">
                            <Plus size={12} />
                          </button>
                        </div>
                        <span className="text-xs font-extrabold text-gray-900">
                          ₹{(price * it.quantity).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-4 border-t border-white/60 flex items-center justify-end gap-2 shrink-0">
          <button onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 bg-white/70 hover:bg-white">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="glass-shine glass-btn-primary px-5 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-60"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            {saving ? "Saving..." : isEdit ? "Update Bundle" : "Save Bundle"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default BundleModal;
