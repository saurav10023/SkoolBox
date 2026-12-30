import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, X, Upload, Loader2, Trash2 } from "lucide-react";
import API from "../api/axios";
import { CORE_CATEGORIES, getVariantTerm, normalizeCategory } from "../utils/product";

const STATIONERY_PRESETS = ["Single", "Pack of 2", "Pack of 5", "Pack of 10", "Set"];

/* ─────────────────────────────────────────────
   PRODUCT FORM MODAL
───────────────────────────────────────────── */
const ProductModal = ({ product, onClose, onSave, showToast }) => {
  const isEdit = !!product;
  const [form, setForm] = useState({
    name: product?.name || "",
    description: product?.description || "",
    category: normalizeCategory(product?.category) || "",
    sizes: product?.sizes?.map(s => ({
      size: s.size ?? "",
      price: s.price ?? "",
      stock: s.stock ?? "",
    })) || [{ size: "", price: "", stock: "" }],
  });
  const [existingImages, setExistingImages] = useState(product?.images || []);
  const [newImages, setNewImages] = useState([]); // [{ file, url }]
  const [loading, setLoading] = useState(false);

  const newImagesRef = useRef(newImages);
  useEffect(() => {
    newImagesRef.current = newImages;
  }, [newImages]);

  useEffect(() => {
    return () => {
      newImagesRef.current.forEach(({ url }) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleSizeChange = (i, field, val) => {
    setForm(prev => ({
      ...prev,
      sizes: prev.sizes.map((s, idx) => (idx === i ? { ...s, [field]: val } : s)),
    }));
  };

  const addSize = () => setForm(prev => ({ ...prev, sizes: [...prev.sizes, { size: "", price: "", stock: "" }] }));
  const removeSize = (i) => setForm(prev => ({ ...prev, sizes: prev.sizes.filter((_, idx) => idx !== i) }));

  const totalImages = existingImages.length + newImages.length;

  const handleImages = (e) => {
    const remainingSlots = Math.max(0, 5 - totalImages);
    const files = Array.from(e.target.files || []).slice(0, remainingSlots);
    if (files.length > 0) {
      const additions = files.map(file => ({ file, url: URL.createObjectURL(file) }));
      setNewImages(prev => [...prev, ...additions]);
    }
    e.target.value = "";
  };

  const removeExistingImage = (idx) => {
    setExistingImages(prev => prev.filter((_, i) => i !== idx));
  };

  const removeNewImage = (idx) => {
    setNewImages(prev => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.category.trim() || form.sizes.length === 0) {
      showToast("Name, category and at least one size are required", "error");
      return;
    }

    const invalidSize = form.sizes.some(
      s => !String(s.size).trim() || s.price === "" || Number(s.price) < 0 || (s.stock !== "" && Number(s.stock) < 0)
    );
    if (invalidSize) {
      showToast("Each size needs a name, non-negative price, and non-negative stock", "error");
      return;
    }

    const normalizedSizes = form.sizes.map(s => ({
      size: String(s.size).trim(),
      price: Number(s.price),
      stock: s.stock === "" ? 0 : Number(s.stock),
    }));

    setLoading(true);
    try {
      const data = new FormData();
      data.append("name", form.name.trim());
      data.append("description", form.description);
      data.append("category", normalizeCategory(form.category));
      data.append("sizes", JSON.stringify(normalizedSizes));
      if (isEdit) {
        data.append("existingImages", JSON.stringify(existingImages));
      }
      newImages.forEach(({ file }) => data.append("images", file));

      if (isEdit) {
        await API.patch(`/api/v1/products/${product._id}`, data, { headers: { "Content-Type": "multipart/form-data" } });
        showToast("Product updated", "success");
      } else {
        await API.post("/api/v1/products", data, { headers: { "Content-Type": "multipart/form-data" } });
        showToast("Product created", "success");
      }
      onSave();
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save product", "error");
    } finally { setLoading(false); }
  };

  return createPortal(
    <div
      className="fixed inset-0 bg-gray-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center sm:px-4 sm:py-6"
      style={{ "--brand": "37,99,235", zIndex: 2147483000 }}
    >
      <div className="glass-modal w-full sm:max-w-lg flex flex-col h-[95vh] sm:h-auto sm:max-h-[90vh] rounded-t-3xl sm:rounded-2xl relative overflow-hidden">

        {/* Ambient blob */}
        <div className="glass-blob absolute -top-20 -right-16 w-64 h-64 rounded-full pointer-events-none" />

        {/* Drag handle — mobile only */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 relative shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-300/70" />
        </div>

        {/* Header */}
        <div className="relative flex items-center justify-between px-4 sm:px-6 py-4 border-b border-white/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="glass-pill inline-flex items-center gap-1.5 text-blue-700">
              <span className="glass-dot" />
              {isEdit ? "Editing" : "New"}
            </span>
            <h3 className="text-base sm:text-lg font-black text-gray-900">
              {isEdit ? "Edit Product" : "Add Product"}
            </h3>
          </div>
          <button onClick={onClose} className="glass-icon-btn p-2 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="relative px-4 sm:px-6 py-5 space-y-5 overflow-y-auto flex-1 min-h-0">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600">Product Name *</label>
            <input
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="glass-input-wrap w-full px-3 py-3 sm:py-2.5 rounded-xl text-sm bg-transparent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600">Category *</label>
            <input
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              placeholder="e.g. uniform, bag, stationery, socks"
              className="glass-input-wrap w-full px-3 py-3 sm:py-2.5 rounded-xl text-sm bg-transparent focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {CORE_CATEGORIES.map(cat => {
                const active = normalizeCategory(form.category) === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm({ ...form, category: cat })}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize border transition-colors ${
                      active
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white/70 text-gray-700 border-white/80 hover:border-blue-300"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm resize-none bg-transparent focus:outline-none"
            />
          </div>

          {/* Sizes / Options */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-600">
                {getVariantTerm(form.category).plural} *
              </label>
              <button onClick={addSize} className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1">
                <Plus size={12} /> Add {getVariantTerm(form.category).singular}
              </button>
            </div>
            {normalizeCategory(form.category) === "stationery" && (
              <div className="flex flex-wrap gap-1.5">
                {STATIONERY_PRESETS.filter(
                  preset => !form.sizes.some(s => String(s.size).trim().toLowerCase() === preset.toLowerCase())
                ).map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setForm(prev => ({
                        ...prev,
                        sizes: [
                          ...prev.sizes.filter(s => s.size || s.price !== "" || s.stock !== ""),
                          { size: preset, price: prev.sizes[prev.sizes.length - 1]?.price ?? "", stock: "" },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {form.sizes.map((s, i) => (
                <div key={i} className="glass-inset-panel rounded-xl p-3 relative">
                  {form.sizes.length > 1 && (
                    <button
                      onClick={() => removeSize(i)}
                      className="absolute top-2 right-2 text-red-400 hover:text-red-600 hover:bg-red-50 p-1 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                  <div className="grid grid-cols-3 gap-2 pr-6">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">
                        {getVariantTerm(form.category).singular}
                      </label>
                      <input
                        value={s.size}
                        onChange={e => handleSizeChange(i, "size", e.target.value)}
                        placeholder={normalizeCategory(form.category) === "stationery" ? "Single / Pack of 5" : "M / 10"}
                        className="glass-input-wrap-sm w-full px-2.5 py-2 rounded-lg text-xs bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Price ₹</label>
                      <input
                        value={s.price}
                        onChange={e => handleSizeChange(i, "price", e.target.value)}
                        type="number"
                        placeholder="0"
                        className="glass-input-wrap-sm w-full px-2.5 py-2 rounded-lg text-xs bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Stock</label>
                      <input
                        value={s.stock}
                        onChange={e => handleSizeChange(i, "stock", e.target.value)}
                        type="number"
                        placeholder="0"
                        className="glass-input-wrap-sm w-full px-2.5 py-2 rounded-lg text-xs bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Images */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-600">
              Images ({totalImages}/5)
            </label>
            {totalImages < 5 && (
              <label className="glass-dropzone flex items-center justify-center gap-2 cursor-pointer rounded-xl px-4 py-4 transition-colors">
                <Upload size={16} className="text-gray-400 shrink-0" />
                <span className="text-xs text-gray-400 text-center">Click to upload images</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImages} />
              </label>
            )}
            {totalImages > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {existingImages.map((url, i) => (
                  <div key={`existing-${url}-${i}`} className="relative aspect-square">
                    <img src={url} alt="" className="w-full h-full rounded-xl object-cover border border-white/70" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(i)}
                      className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 shadow-sm"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
                {newImages.map((item, i) => (
                  <div key={`new-${item.url}`} className="relative aspect-square">
                    <img src={item.url} alt="" className="w-full h-full rounded-xl object-cover border border-white/70" />
                    <button
                      type="button"
                      onClick={() => removeNewImage(i)}
                      className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 shadow-sm"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="relative px-4 sm:px-6 py-4 border-t border-white/50 flex gap-3 shrink-0 glass-footer">
          <button
            onClick={onClose}
            className="glass-btn-neutral flex-1 py-3 sm:py-2.5 rounded-xl text-sm font-semibold text-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="glass-shine glass-btn-primary flex-1 py-3 sm:py-2.5 disabled:opacity-60 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : null}
            {loading ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
        </div>
      </div>

      <style>{`
        .glass-modal {
          background: rgba(255,255,255,0.85);
          border: 1px solid rgba(255,255,255,0.9);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: 0 30px 60px -24px rgba(var(--brand),0.4);
        }
        .glass-footer { background: rgba(255,255,255,0.5); }

        .glass-pill {
          padding: 3px 10px; border-radius: 999px;
          font-weight: 700; font-size: 10px; letter-spacing: 0.03em;
          text-transform: uppercase;
          background: rgba(255,255,255,0.6);
          border: 1px solid rgba(255,255,255,0.85);
        }
        .glass-dot { width: 5px; height: 5px; border-radius: 999px; background: rgb(var(--brand)); display: inline-block; }

        .glass-icon-btn {
          background: rgba(255,255,255,0.5);
          border: 1px solid rgba(255,255,255,0.75);
        }
        .glass-icon-btn:hover { background: rgba(255,255,255,0.85); }

        .glass-input-wrap {
          background: rgba(255,255,255,0.55);
          border: 1px solid rgba(255,255,255,0.8);
          transition: box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .glass-input-wrap:focus-within {
          border-color: rgba(var(--brand),0.6);
          box-shadow: 0 0 0 3px rgba(var(--brand),0.14);
        }
        .glass-input-wrap-sm {
          background: rgba(255,255,255,0.6);
          border: 1px solid rgba(255,255,255,0.8);
        }
        .glass-input-wrap-sm:focus {
          border-color: rgba(var(--brand),0.6);
          box-shadow: 0 0 0 3px rgba(var(--brand),0.14);
        }

        .glass-inset-panel {
          background: rgba(255,255,255,0.42);
          border: 1px solid rgba(255,255,255,0.65);
        }

        .glass-dropzone {
          border: 2px dashed rgba(148,163,184,0.5);
          background: rgba(255,255,255,0.35);
        }
        .glass-dropzone:hover {
          border-color: rgba(var(--brand),0.55);
          background: rgba(239,246,255,0.5);
        }

        .glass-btn-primary {
          background: linear-gradient(135deg, rgba(var(--brand),0.95), rgba(29,78,216,0.95));
          border: 1px solid rgba(255,255,255,0.3);
          box-shadow: 0 10px 22px -12px rgba(var(--brand),0.5);
        }
        .glass-btn-primary:hover:not(:disabled) { box-shadow: 0 14px 26px -12px rgba(var(--brand),0.6); }
        .glass-btn-neutral {
          background: rgba(255,255,255,0.55);
          border: 1px solid rgba(255,255,255,0.8);
        }
        .glass-btn-neutral:hover { background: rgba(255,255,255,0.8); }

        .glass-shine { position: relative; overflow: hidden; isolation: isolate; }
        .glass-shine::after {
          content: ""; position: absolute; top: 0; left: -60%;
          width: 40%; height: 100%;
          background: linear-gradient(115deg, transparent, rgba(255,255,255,0.5), transparent);
          transform: skewX(-18deg);
          transition: left 0.75s ease;
          pointer-events: none;
        }
        .glass-shine:hover::after { left: 130%; }

        .glass-blob {
          filter: blur(60px); opacity: 0.16;
          background: radial-gradient(circle at 40% 30%, rgba(var(--brand),0.5), rgba(var(--brand),0));
          animation: drift1 16s ease-in-out infinite;
        }
        @keyframes drift1 {
          0%, 100% { transform: translate(0,0) scale(1); }
          50% { transform: translate(-16px, 14px) scale(1.06); }
        }
        @media (prefers-reduced-motion: reduce) {
          .glass-blob { animation: none !important; }
        }
      `}</style>
    </div>,
    document.body
  );
};

export default ProductModal;