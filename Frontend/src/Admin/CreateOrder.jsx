import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus, Minus, X, Package, Loader2, FilePlus2, User, ShoppingBag, Settings2,
  CheckCircle2, UserPlus, Search, Phone, Boxes, Link2, Copy, RefreshCw, Share2,
} from "lucide-react";
import API from "../api/axios";
import { ORDER_STATUSES } from "./constants";
import { CreateUserPromptModal } from "./CreateOrderUserModals";

/* ─────────────────────────────────────────────
   CREATE ORDER TAB
   Typing into Customer Name runs a live lookup
   against existing users (showing username + mobile).
   If no match is found, admin can create a new user
   right from the dropdown and share their ID & password.
───────────────────────────────────────────── */
const CreateOrder = ({ showToast, onOrderCreated }) => {
  const [products, setProducts] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [createdOrderModal, setCreatedOrderModal] = useState(null);
  const [activeBundle, setActiveBundle] = useState(null);
  const [bundleSelections, setBundleSelections] = useState({});
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [createUserModalOpen, setCreateUserModalOpen] = useState(false);
  const lookupReqIdRef = useRef(0);
  const lookupBoxRef = useRef(null);

  const [customer, setCustomer] = useState({
    customerName: "", mobileNumber: "", email: "",
    deliveryAddress: "", city: "", pincode: "",
  });

  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [orderItems, setOrderItems] = useState([]);
  const [discountInput, setDiscountInput] = useState("");
  const [discountMode, setDiscountMode] = useState("flat"); // "flat" | "percent"
  const [orderStatus, setOrderStatus] = useState("placed");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [paymentStatus, setPaymentStatus] = useState("pending");
  const [submitting, setSubmitting] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      const [prodRes, bundleRes] = await Promise.all([
        API.get("/api/v1/products", { params: { limit: 500 } }),
        API.get("/api/v1/bundles").catch(() => ({ data: { data: [] } })),
      ]);
      setProducts(prodRes.data.data || []);
      setBundles(bundleRes.data?.data || []);
    } catch { showToast("Failed to fetch products", "error"); }
    finally { setLoadingProducts(false); }
  }, [showToast]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // Close lookup dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (lookupBoxRef.current && !lookupBoxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live user lookup as admin types Customer Name
  useEffect(() => {
    const term = customer.customerName.trim();
    if (selectedUser || !term) {
      setSuggestions([]);
      setSearchingUsers(false);
      return undefined;
    }

    const reqId = ++lookupReqIdRef.current;
    setSearchingUsers(true);
    const timer = setTimeout(async () => {
      try {
        const res = await API.get("/api/v1/admin/usersearch", {
          params: { query: term, limit: 8 },
        });
        if (reqId !== lookupReqIdRef.current) return;
        setSuggestions(res.data?.data?.users || []);
      } catch {
        if (reqId === lookupReqIdRef.current) {
          setSuggestions([]);
        }
      } finally {
        if (reqId === lookupReqIdRef.current) {
          setSearchingUsers(false);
        }
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [customer.customerName, selectedUser]);

  const applyLinkedUser = useCallback((u) => {
    setSelectedUser(u);
    setDropdownOpen(false);
    setSuggestions([]);
    const savedAddrs = Array.isArray(u.addresses) ? u.addresses : [];
    const defaultAddr = savedAddrs.find((a) => a.isDefault) || savedAddrs[0] || null;

    setCustomer((prev) => ({
      ...prev,
      customerName: u.username || defaultAddr?.name || prev.customerName,
      mobileNumber: u.mobileNumber || defaultAddr?.phone || prev.mobileNumber,
      email: u.email || "",
      deliveryAddress: defaultAddr?.fullAddress || prev.deliveryAddress,
    }));
  }, []);

  const handleCustomerNameChange = (value) => {
    setCustomer((prev) => ({ ...prev, customerName: value }));
    if (!selectedUser) {
      setDropdownOpen(Boolean(value.trim()));
    }
  };

  const handleUnlinkUser = () => {
    setSelectedUser(null);
    setDropdownOpen(Boolean(customer.customerName.trim()));
  };

  const handleNewUserCreated = (createdUser) => {
    if (createdUser) {
      applyLinkedUser(createdUser);
    }
    showToast("User created and linked to this order", "success");
  };

  const selectedProduct = products.find(p => p._id === selectedProductId);
  const availableSizes = selectedProduct?.sizes || [];
  const selectedSizeObj = availableSizes.find(s => s.size === selectedSize);
  const isMobileValid = /^[0-9]{10}$/.test(customer.mobileNumber);

  const handleAddItem = () => {
    if (!selectedProduct || !selectedSize) {
      showToast("Select a product and size", "error");
      return;
    }
    const qty = Number(quantity);
    if (!qty || qty < 1) {
      showToast("Quantity must be at least 1", "error");
      return;
    }

    setOrderItems(prev => {
      const existingIndex = prev.findIndex(
        i => i.productId === selectedProduct._id && i.size === selectedSize
      );
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = { ...updated[existingIndex], quantity: updated[existingIndex].quantity + qty };
        return updated;
      }
      return [...prev, {
        productId: selectedProduct._id,
        name: selectedProduct.name,
        image: selectedProduct.images?.[0],
        size: selectedSize,
        price: selectedSizeObj?.price || 0,
        quantity: qty,
        stock: selectedSizeObj?.stock ?? 0,
      }];
    });

    setSelectedProductId("");
    setSelectedSize("");
    setQuantity(1);
  };

  const updateItemQty = (index, qty) => {
    const q = Math.max(1, Number(qty) || 1);
    setOrderItems(prev => prev.map((it, i) => i === index ? { ...it, quantity: q } : it));
  };

  const removeItem = (index) => setOrderItems(prev => prev.filter((_, i) => i !== index));

  const openBundleCustomizer = (bundleId) => {
    const bundle = bundles.find(b => b._id === bundleId);
    if (!bundle) return;
    const bundleItems = bundle.items || [];
    if (bundleItems.length === 0) {
      showToast("This bundle has no items", "error");
      return;
    }
    const init = {};
    bundleItems.forEach((bi, idx) => {
      const prodId = bi.product?._id || bi.product;
      const prod = products.find(p => p._id === prodId) || bi.product;
      const qty = Math.max(1, Number(bi.quantity || 1));
      const key = `${prodId || idx}-${idx}`;
      const eligible = (prod?.sizes || []).filter((s) => {
        const existingQty = orderItems.find(i => i.productId === prod?._id && i.size === s.size)?.quantity || 0;
        return Number(s.stock || 0) - existingQty >= qty;
      });
      if (bi.size && eligible.some(s => s.size === bi.size)) {
        init[key] = bi.size;
      } else if (eligible.length === 1) {
        init[key] = eligible[0].size;
      } else {
        init[key] = "";
      }
    });
    setBundleSelections(init);
    setActiveBundle(bundle);
  };

  const addBundleToOrder = () => {
    if (!activeBundle) return;
    const bundleItems = activeBundle.items || [];
    const additions = [];
    const skipped = [];

    for (let idx = 0; idx < bundleItems.length; idx++) {
      const bi = bundleItems[idx];
      const prodId = bi.product?._id || bi.product;
      const prod = products.find(p => p._id === prodId) || bi.product;
      const qty = Math.max(1, Number(bi.quantity || 1));
      const key = `${prodId || idx}-${idx}`;
      const eligible = (prod?.sizes || []).filter((s) => {
        const existingQty = orderItems.find(i => i.productId === prod?._id && i.size === s.size)?.quantity || 0;
        return Number(s.stock || 0) - existingQty >= qty;
      });

      if (!prod || eligible.length === 0) {
        skipped.push(prod?.name || "Product");
        continue;
      }

      const chosenSize = bundleSelections[key];
      if (!chosenSize) {
        showToast(`Select size/option for ${prod.name}`, "error");
        return;
      }

      const sizeObj = prod.sizes?.find(s => s.size === chosenSize);
      const existingQty = orderItems.find(i => i.productId === prod._id && i.size === chosenSize)?.quantity || 0;
      if (!sizeObj || Number(sizeObj.stock || 0) - existingQty < qty) {
        skipped.push(`${prod.name} (${chosenSize})`);
        continue;
      }
      additions.push({
        productId: prod._id,
        name: prod.name,
        size: chosenSize,
        quantity: qty,
        price: Number(sizeObj.price || 0),
        maxStock: Number(sizeObj.stock || 0),
      });
    }

    if (additions.length === 0) {
      showToast(`Could not add bundle: ${skipped.join(", ")}`, "error");
      return;
    }

    setOrderItems(prev => {
      const next = [...prev];
      for (const add of additions) {
        const idx = next.findIndex(i => i.productId === add.productId && i.size === add.size);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: Math.min(add.maxStock, next[idx].quantity + add.quantity) };
        } else {
          next.push(add);
        }
      }
      return next;
    });

    const addedName = activeBundle.name;
    setActiveBundle(null);
    setBundleSelections({});
    if (skipped.length > 0) {
      showToast(`Added bundle (${skipped.length} unavailable item skipped)`, "error");
    } else {
      showToast(`Added "${addedName}"`, "success");
    }
  };

  const subtotalAmount = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const parsedDiscount = Number(discountInput);
  const safeInputDiscount = Number.isFinite(parsedDiscount) && parsedDiscount > 0 ? parsedDiscount : 0;
  const discountAmount =
    discountMode === "percent"
      ? Math.round(((subtotalAmount * Math.min(100, safeInputDiscount)) / 100) * 100) / 100
      : Math.min(subtotalAmount, Math.round(safeInputDiscount * 100) / 100);
  const totalAmount = Math.max(0, Math.round((subtotalAmount - discountAmount) * 100) / 100);

  const resetForm = () => {
    setSelectedUser(null);
    setSuggestions([]);
    setDropdownOpen(false);
    setCustomer({ customerName: "", mobileNumber: "", email: "", deliveryAddress: "", city: "", pincode: "" });
    setOrderItems([]);
    setDiscountInput("");
    setDiscountMode("flat");
    setOrderStatus("placed");
    setPaymentMethod("cod");
    setPaymentStatus("pending");
    setSelectedProductId("");
    setSelectedSize("");
    setQuantity(1);
  };

  const handleSubmit = async () => {
    if (!customer.customerName || !customer.mobileNumber || !customer.deliveryAddress || !customer.city) {
      showToast("Name, mobile number, address and city are required", "error");
      return;
    }
    if (!isMobileValid) {
      showToast("Enter a valid 10-digit mobile number", "error");
      return;
    }
    if (orderItems.length === 0) {
      showToast("Add at least one product to the order", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await API.post("/api/v1/orders/admin/create", {
        userId: selectedUser?._id || undefined,
        customerName: customer.customerName,
        mobileNumber: customer.mobileNumber,
        email: customer.email,
        deliveryAddress: customer.deliveryAddress,
        city: customer.city,
        pincode: customer.pincode,
        orderItems: orderItems.map(i => ({
          product: i.productId,
          size: i.size,
          quantity: i.quantity,
          price: i.price,
        })),
        discountAmount,
        orderStatus,
        paymentMethod,
        paymentStatus,
      });
      const serverOrder = res.data?.data || {};
      let paymentLinkUrl = serverOrder.razorpayPaymentLinkUrl || "";
      if (paymentMethod === "online" && paymentStatus === "pending" && totalAmount >= 1 && serverOrder._id) {
        try {
          const linkRes = await API.post(`/api/v1/payment/admin/payment-link/${serverOrder._id}`);
          paymentLinkUrl = linkRes.data?.data?.paymentLinkUrl || "";
        } catch {
          // Order created; admin can retry link generation in modal
        }
      }

      setLinkFeedback("");
      setCreatedOrderModal({
        ...serverOrder,
        subtotalAmount: serverOrder.subtotalAmount ?? subtotalAmount,
        discountAmount: serverOrder.discountAmount ?? discountAmount,
        totalAmount: serverOrder.totalAmount ?? totalAmount,
        razorpayPaymentLinkUrl: paymentLinkUrl,
      });
      showToast("Order created successfully", "success");
      fetchProducts();
      resetForm();
      onOrderCreated?.();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to create order", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProducts) {
    return (
      <div className="space-y-3" style={{ "--brand": "37,99,235" }}>
        {[1, 2, 3].map(i => <div key={i} className="glass-skeleton h-16 rounded-2xl" />)}
        <style>{`
          .glass-skeleton {
            background: linear-gradient(90deg, rgba(255,255,255,0.4) 25%, rgba(255,255,255,0.65) 37%, rgba(255,255,255,0.4) 63%);
            background-size: 400% 100%;
            border: 1px solid rgba(255,255,255,0.7);
            animation: shimmer 1.6s ease-in-out infinite;
          }
          @keyframes shimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
          @media (prefers-reduced-motion: reduce) { .glass-skeleton { animation: none !important; } }
        `}</style>
      </div>
    );
  }

  const trimmedName = customer.customerName.trim();
  const savedAddresses = Array.isArray(selectedUser?.addresses) ? selectedUser.addresses : [];

  return (
    <div className="space-y-5 relative overflow-x-hidden" style={{ "--brand": "37,99,235" }}>

      {/* Ambient blobs */}
      <div className="glass-blob absolute -top-24 -left-20 w-72 h-72 rounded-full pointer-events-none -z-10" />
      <div className="glass-blob glass-blob-2 absolute top-1/3 -right-24 w-72 h-72 rounded-full pointer-events-none -z-10" />

      {/* Customer details with live lookup */}
      <div className="glass-card rounded-2xl p-5 space-y-4 relative z-20">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="glass-icon-chip"><User size={15} className="text-blue-700" /></span>
            <span className="glass-pill inline-flex items-center gap-1.5 text-blue-700">
              <span className="glass-dot" /> Step 1
            </span>
            <h3 className="text-sm font-black text-gray-900">Customer Details</h3>
          </div>

          {selectedUser ? (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 border border-green-200 text-green-800 text-xs font-bold">
              <CheckCircle2 size={13} className="text-green-600" />
              <span>Linked: @{selectedUser.username} · {selectedUser.mobileNumber}</span>
              <button
                type="button"
                onClick={handleUnlinkUser}
                aria-label="Unlink user"
                className="text-green-700 hover:text-red-600 ml-0.5"
              >
                <X size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreateUserModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-100 transition-colors"
            >
              <UserPlus size={13} /> New User Account
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Customer Name with live user suggestions */}
          <div ref={lookupBoxRef} className="space-y-1 relative sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">
              Customer Name *{" "}
              <span className="text-gray-400 font-normal">
                (type name or mobile to lookup existing user)
              </span>
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                value={customer.customerName}
                onFocus={() => {
                  if (!selectedUser && customer.customerName.trim()) {
                    setDropdownOpen(true);
                  }
                }}
                onChange={(e) => handleCustomerNameChange(e.target.value)}
                placeholder="Start typing customer name..."
                className="glass-input-wrap w-full pl-9 pr-9 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none"
              />
              {searchingUsers && (
                <Loader2 size={14} className="animate-spin absolute right-3 top-1/2 -translate-y-1/2 text-blue-600" />
              )}
            </div>

            {dropdownOpen && !selectedUser && trimmedName.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl bg-white/95 backdrop-blur-xl border border-blue-100 shadow-xl overflow-hidden">
                {searchingUsers && suggestions.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-gray-500 flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin text-blue-600" />
                    Searching existing users...
                  </div>
                ) : suggestions.length > 0 ? (
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                    {suggestions.map((u) => {
                      const isBlocked = !!u.isBlocked;
                      return (
                        <button
                          key={u._id}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => applyLinkedUser(u)}
                          className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                            isBlocked ? "opacity-50 cursor-not-allowed bg-slate-50" : "hover:bg-blue-50/80"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                              {(u.username || "U").slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-gray-900 truncate">@{u.username}</span>
                                {isBlocked && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                                    Blocked
                                  </span>
                                )}
                              </div>
                              {u.email && (
                                <p className="text-[11px] text-gray-400 truncate">{u.email}</p>
                              )}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full shrink-0">
                            <Phone size={11} /> {u.mobileNumber}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        setCreateUserModalOpen(true);
                      }}
                      className="w-full px-4 py-2.5 flex items-center gap-2 text-xs font-bold text-blue-700 bg-blue-50/50 hover:bg-blue-50 text-left"
                    >
                      <UserPlus size={14} /> Create new user &ldquo;{trimmedName}&rdquo; instead
                    </button>
                  </div>
                ) : (
                  <div className="p-3.5 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs text-gray-500">
                      No user found for <strong className="text-gray-800">&ldquo;{trimmedName}&rdquo;</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        setCreateUserModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                    >
                      <UserPlus size={13} /> Create User
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {savedAddresses.length > 0 && (
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600">Saved Addresses</label>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => {
                  const active = customer.deliveryAddress === addr.fullAddress;
                  return (
                    <button
                      key={addr._id || addr.fullAddress}
                      type="button"
                      onClick={() =>
                        setCustomer((prev) => ({
                          ...prev,
                          mobileNumber: addr.phone || prev.mobileNumber,
                          deliveryAddress: addr.fullAddress || prev.deliveryAddress,
                        }))
                      }
                      className={`glass-pill-option ${active ? "glass-pill-option-active" : ""}`}
                    >
                      {addr.name || "Address"}
                      {addr.isDefault ? " (Default)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">Mobile Number *</label>
            <input value={customer.mobileNumber} maxLength={10}
              onChange={e => setCustomer({ ...customer, mobileNumber: e.target.value.replace(/\D/g, "") })}
              className={`glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none
                ${customer.mobileNumber && !isMobileValid ? "glass-input-error" : ""}`} />
            {customer.mobileNumber && (
              <p className={`text-xs pl-0.5 ${isMobileValid ? "text-green-500" : "text-gray-400"}`}>
                {customer.mobileNumber.length}/10 {isMobileValid && "✓"}
              </p>
            )}
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">Email <span className="text-gray-400 font-normal">(optional)</span></label>
            <input type="email" value={customer.email}
              onChange={e => setCustomer({ ...customer, email: e.target.value })}
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">City *</label>
            <input value={customer.city}
              onChange={e => setCustomer({ ...customer, city: e.target.value })}
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">Pincode <span className="text-gray-400 font-normal">(optional)</span></label>
            <input value={customer.pincode} maxLength={6}
              onChange={e => setCustomer({ ...customer, pincode: e.target.value.replace(/\D/g, "") })}
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">Delivery Address *</label>
            <textarea rows={2} value={customer.deliveryAddress}
              onChange={e => setCustomer({ ...customer, deliveryAddress: e.target.value })}
              className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm resize-none bg-transparent focus:outline-none" />
          </div>
        </div>
      </div>

      {/* Add products */}
      <div className="glass-card rounded-2xl p-5 space-y-4 relative overflow-hidden">
        <div className="flex items-center gap-2.5">
          <span className="glass-icon-chip"><ShoppingBag size={15} className="text-blue-700" /></span>
          <span className="glass-pill inline-flex items-center gap-1.5 text-blue-700">
            <span className="glass-dot" /> Step 2
          </span>
          <h3 className="text-sm font-black text-gray-900">Add Products</h3>
        </div>

        {bundles.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
              <Boxes size={14} /> Quick Bundle:
            </span>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) openBundleCustomizer(e.target.value);
              }}
              className="glass-input-wrap px-3 py-2 rounded-xl text-xs font-semibold text-blue-800 bg-transparent focus:outline-none"
            >
              <option value="">+ Add a bundle ({bundles.length})</option>
              {bundles.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name} ({(b.items || []).length} items)
                </option>
              ))}
            </select>
          </div>
        )}

        {products.length === 0 ? (
          <p className="text-xs text-gray-400">No products available. Add products first.</p>
        ) : (
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1 flex-1 min-w-[160px]">
              <label className="text-xs font-semibold text-gray-600">Product</label>
              <select value={selectedProductId}
                onChange={e => { setSelectedProductId(e.target.value); setSelectedSize(""); }}
                className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none">
                <option value="">Select product</option>
                {products.map(p => (
                  <option key={p._id} value={p._id}>{p.name}{!p.isAvailable ? " (hidden)" : ""}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 min-w-[160px]">
              <label className="text-xs font-semibold text-gray-600">Size</label>
              {!selectedProduct ? (
                <div className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm text-gray-400">
                  Select a product first
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {availableSizes.map(s => (
                    <button
                      key={s.size}
                      type="button"
                      onClick={() => setSelectedSize(s.size)}
                      className={`glass-pill-option ${selectedSize === s.size ? "glass-pill-option-active" : ""}`}
                    >
                      {s.size} <span className="opacity-60">· ₹{s.price}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-1 w-24">
              <label className="text-xs font-semibold text-gray-600">Qty</label>
              <input type="number" min={1} value={quantity}
                onChange={e => setQuantity(e.target.value)}
                className="glass-input-wrap w-full px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none" />
            </div>
            <button onClick={handleAddItem}
              className="glass-shine glass-btn-primary flex items-center gap-1.5 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all">
              <Plus size={15} /> Add
            </button>
          </div>
        )}

        {/* Selected items list */}
        {orderItems.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-white/50">
            {orderItems.map((item, i) => (
              <div key={`${item.productId}-${item.size}`} className="glass-inset-panel flex items-center gap-3 rounded-xl px-3 py-2 flex-wrap">
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-white/60 shrink-0 border border-white/70">
                  {item.image ? (
                    <img src={item.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Package size={14} className="text-gray-300" /></div>
                  )}
                </div>
                <div className="flex-1 min-w-[120px]">
                  <p className="text-xs font-bold text-gray-800 truncate">{item.name}</p>
                  <p className="text-xs text-gray-400">Size {item.size} · ₹{item.price} each</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => updateItemQty(i, item.quantity - 1)}
                    className="glass-icon-btn-sm p-1 rounded-lg"><Minus size={12} /></button>
                  <input type="number" value={item.quantity} min={1}
                    onChange={e => updateItemQty(i, e.target.value)}
                    className="glass-input-wrap-sm w-12 text-center text-xs rounded-lg py-1 bg-transparent focus:outline-none" />
                  <button onClick={() => updateItemQty(i, item.quantity + 1)}
                    className="glass-icon-btn-sm p-1 rounded-lg"><Plus size={12} /></button>
                </div>
                <p className="text-xs font-black text-blue-600 w-16 text-right">₹{item.price * item.quantity}</p>
                <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 p-1"><X size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order settings */}
      <div className="glass-card rounded-2xl p-5 space-y-4 relative overflow-hidden">
        <div className="flex items-center gap-2.5">
          <span className="glass-icon-chip"><Settings2 size={15} className="text-blue-700" /></span>
          <span className="glass-pill inline-flex items-center gap-1.5 text-blue-700">
            <span className="glass-dot" /> Step 3
          </span>
          <h3 className="text-sm font-black text-gray-900">Order Settings</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">Order Status</label>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {ORDER_STATUSES.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setOrderStatus(s)}
                  className={`glass-pill-option capitalize ${orderStatus === s ? "glass-pill-option-active" : ""}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">Payment Status</label>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {[
                { v: "pending", l: "Pending" },
                { v: "paid", l: "Paid" },
                { v: "failed", l: "Failed" },
                { v: "refund_initiated", l: "Refund Initiated" },
                { v: "refund_completed", l: "Refund Completed" },
              ].map(opt => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setPaymentStatus(opt.v)}
                  className={`glass-pill-option ${paymentStatus === opt.v ? "glass-pill-option-active" : ""}`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">Payment Method</label>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {["cod", "online"].map(m => (
                <button key={m} type="button" onClick={() => setPaymentMethod(m)}
                  className={`glass-pill-option ${paymentMethod === m ? "glass-pill-option-active" : ""}`}>
                  {m === "cod" ? "Cash on Delivery" : "Online Payment"}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-semibold text-gray-600">Discount (optional)</label>
            <div className="flex items-center gap-2">
              <div className="inline-flex p-1 rounded-xl bg-white/60 border border-white/80">
                {[
                  { v: "flat", l: "₹" },
                  { v: "percent", l: "%" },
                ].map((m) => (
                  <button
                    key={m.v}
                    type="button"
                    onClick={() => setDiscountMode(m.v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      discountMode === m.v ? "bg-blue-600 text-white" : "text-gray-600"
                    }`}
                  >
                    {m.l}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="0"
                step="any"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder={discountMode === "flat" ? "0 (flat ₹ off)" : "0 (% off)"}
                className="glass-input-wrap flex-1 px-3 py-2 rounded-xl text-sm bg-transparent focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="glass-inset-panel flex items-center justify-between px-4 py-3 rounded-xl">
          <div>
            {discountAmount > 0 && (
              <p className="text-[11px] text-gray-500">
                Subtotal ₹{subtotalAmount} − Discount ₹{discountAmount}
              </p>
            )}
            <span className="text-sm font-semibold text-gray-600">Total Amount</span>
          </div>
          <span className="text-lg font-black text-blue-600">₹{totalAmount}</span>
        </div>

        <button onClick={handleSubmit} disabled={submitting}
          className="glass-shine glass-btn-primary w-full flex items-center justify-center gap-2 text-white py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-60">
          {submitting
            ? <><Loader2 size={15} className="animate-spin" /> Creating Order...</>
            : <><FilePlus2 size={15} /> Create Order</>}
        </button>
      </div>

      <CreateUserPromptModal
        open={createUserModalOpen}
        initialData={{
          name: customer.customerName,
          mobileNumber: customer.mobileNumber,
          email: customer.email,
        }}
        onClose={() => setCreateUserModalOpen(false)}
        onUserCreated={handleNewUserCreated}
      />

      {createdOrderModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setCreatedOrderModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card w-full max-w-md rounded-3xl p-5 space-y-4 bg-white/90"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={20} className="text-green-600 shrink-0" />
                <div>
                  <h3 className="text-base font-black text-gray-900">
                    Order #{createdOrderModal.orderNumber || createdOrderModal._id?.slice(-6).toUpperCase()} Created
                  </h3>
                  <p className="text-xs text-gray-500">{createdOrderModal.customerName}</p>
                </div>
              </div>
              <button onClick={() => setCreatedOrderModal(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={18} />
              </button>
            </div>

            <div className="glass-inset-panel rounded-2xl p-3 space-y-1 text-xs">
              {Number(createdOrderModal.discountAmount) > 0 && (
                <>
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>₹{createdOrderModal.subtotalAmount}</span>
                  </div>
                  <div className="flex justify-between text-green-700 font-semibold">
                    <span>Discount</span>
                    <span>-₹{createdOrderModal.discountAmount}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-sm font-black text-gray-900 pt-1">
                <span>Total</span>
                <span className="text-blue-600">₹{createdOrderModal.totalAmount}</span>
              </div>
            </div>

            {createdOrderModal.paymentMethod === "online" && Number(createdOrderModal.totalAmount || 0) >= 1 && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                  <Link2 size={14} />
                  {createdOrderModal.paymentStatus === "paid"
                    ? "Online Payment Confirmed (Paid)"
                    : "Razorpay Payment Link"}
                </div>

                {createdOrderModal.paymentStatus === "paid" ? (
                  <p className="text-xs text-green-700 font-semibold">
                    Payment verified and recorded.
                  </p>
                ) : createdOrderModal.razorpayPaymentLinkUrl ? (
                  <>
                    <p className="text-xs text-blue-700 font-semibold break-all">
                      {createdOrderModal.razorpayPaymentLinkUrl}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard?.writeText(createdOrderModal.razorpayPaymentLinkUrl).catch(() => {});
                          setLinkFeedback("Payment link copied!");
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-50"
                      >
                        <Copy size={13} /> Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const digits = String(createdOrderModal.phoneNumber || "").replace(/\D/g, "").slice(-10);
                          const label = createdOrderModal.orderNumber || createdOrderModal._id?.slice(-6).toUpperCase();
                          const msg = encodeURIComponent(
                            `Hi ${createdOrderModal.customerName || ""}, please pay ₹${createdOrderModal.totalAmount} for your Skool Box Order #${label} using this secure Razorpay link:\n${createdOrderModal.razorpayPaymentLinkUrl}`
                          );
                          window.open(digits.length === 10 ? `https://wa.me/91${digits}?text=${msg}` : `https://wa.me/?text=${msg}`, "_blank", "noopener,noreferrer");
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-green-600 text-white text-xs font-bold hover:bg-green-700"
                      >
                        <Share2 size={13} /> WhatsApp
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={linkBusy}
                      onClick={async () => {
                        setLinkBusy(true);
                        setLinkFeedback("");
                        try {
                          const res = await API.post(`/api/v1/payment/admin/payment-link/${createdOrderModal._id}/sync`);
                          const d = res.data?.data || {};
                          setCreatedOrderModal(prev => ({ ...prev, paymentStatus: d.paymentStatus || prev.paymentStatus }));
                          setLinkFeedback(d.paid ? "Payment confirmed as Paid!" : `Link status: ${d.linkStatus || "pending"}`);
                          if (d.paid) onOrderCreated?.();
                        } catch (err) {
                          setLinkFeedback(err.response?.data?.message || "Failed to sync payment status");
                        } finally {
                          setLinkBusy(false);
                        }
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-60"
                    >
                      <RefreshCw size={13} className={linkBusy ? "animate-spin" : ""} />
                      {linkBusy ? "Checking..." : "Verify / Sync Payment"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={linkBusy}
                    onClick={async () => {
                      setLinkBusy(true);
                      setLinkFeedback("");
                      try {
                        const res = await API.post(`/api/v1/payment/admin/payment-link/${createdOrderModal._id}`);
                        setCreatedOrderModal(prev => ({
                          ...prev,
                          razorpayPaymentLinkUrl: res.data?.data?.paymentLinkUrl || "",
                        }));
                        setLinkFeedback("Payment link ready!");
                      } catch (err) {
                        setLinkFeedback(err.response?.data?.message || "Failed to generate link");
                      } finally {
                        setLinkBusy(false);
                      }
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Link2 size={13} />
                    {linkBusy ? "Generating..." : "Generate Razorpay Link"}
                  </button>
                )}
                {linkFeedback && <p className="text-[11px] font-semibold text-gray-600">{linkFeedback}</p>}
              </div>
            )}

            <button
              type="button"
              onClick={() => setCreatedOrderModal(null)}
              className="glass-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {activeBundle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => {
            setActiveBundle(null);
            setBundleSelections({});
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card bg-white/95 rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <div>
                <h3 className="text-base font-extrabold text-gray-900">{activeBundle.name}</h3>
                <p className="text-xs text-gray-500">Choose size/option for each item in this bundle</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveBundle(null);
                  setBundleSelections({});
                }}
                aria-label="Close"
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {(activeBundle.items || []).map((bi, idx) => {
                const prodId = bi.product?._id || bi.product;
                const prod = products.find(p => p._id === prodId) || bi.product;
                const qty = Math.max(1, Number(bi.quantity || 1));
                const key = `${prodId || idx}-${idx}`;
                const selected = bundleSelections[key] || "";
                const sizes = prod?.sizes || [];

                return (
                  <div key={key} className="rounded-2xl border border-gray-200 bg-white/80 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-gray-900">{prod?.name || "Product"}</span>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                        Qty: {qty}
                      </span>
                    </div>
                    {sizes.length === 0 ? (
                      <p className="text-xs font-semibold text-red-600">No options configured</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {sizes.map((s) => {
                          const existingQty = orderItems.find(i => i.productId === prod?._id && i.size === s.size)?.quantity || 0;
                          const canPick = Number(s.stock || 0) - existingQty >= qty;
                          const isActive = selected === s.size;
                          return (
                            <button
                              key={s.size}
                              type="button"
                              disabled={!canPick}
                              onClick={() => setBundleSelections(prev => ({ ...prev, [key]: s.size }))}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                                isActive
                                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                  : canPick
                                    ? "bg-white text-gray-800 border-gray-300 hover:border-blue-400"
                                    : "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                              }`}
                            >
                              {s.size} · ₹{s.price}{!canPick ? " (Out)" : ""}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-4 border-t border-gray-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveBundle(null);
                  setBundleSelections({});
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addBundleToOrder}
                className="glass-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
              >
                <Plus size={14} /> Add Bundle to Order
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .glass-card {
          background: rgba(255,255,255,0.55);
          border: 1px solid rgba(255,255,255,0.75);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          box-shadow: 0 10px 26px -14px rgba(var(--brand),0.3),
                      inset 0 1px 0 rgba(255,255,255,0.85);
        }

        .glass-pill {
          padding: 3px 10px; border-radius: 999px;
          font-weight: 700; font-size: 10px; letter-spacing: 0.03em;
          text-transform: uppercase;
          background: rgba(255,255,255,0.6);
          border: 1px solid rgba(255,255,255,0.85);
        }
        .glass-dot { width: 5px; height: 5px; border-radius: 999px; background: rgb(var(--brand)); display: inline-block; }

        .glass-icon-chip {
          width: 30px; height: 30px; border-radius: 9px;
          display: flex; align-items: center; justify-content: center;
          background: linear-gradient(150deg, rgba(var(--brand),0.20), rgba(var(--brand),0.08));
          border: 1px solid rgba(255,255,255,0.75);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.7), 0 6px 14px -8px rgba(var(--brand),0.35);
        }

        .glass-icon-btn-sm {
          background: rgba(255,255,255,0.6);
          border: 1px solid rgba(255,255,255,0.8);
        }
        .glass-icon-btn-sm:hover { background: rgba(255,255,255,0.9); }

        .glass-input-wrap {
          background: rgba(255,255,255,0.92);
          border: 1.5px solid rgba(255,255,255,1);
          box-shadow: 0 0 0 1px rgba(15,23,42,0.06),
                      inset 0 1px 0 rgba(255,255,255,1),
                      0 6px 14px -8px rgba(15,23,42,0.18);
          transition: box-shadow 0.18s ease, border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
        }
        .glass-input-wrap:hover {
          background: rgba(255,255,255,0.97);
          box-shadow: 0 0 0 1px rgba(15,23,42,0.08),
                      inset 0 1px 0 rgba(255,255,255,1),
                      0 8px 16px -8px rgba(15,23,42,0.2);
        }
        .glass-input-wrap:focus-within, .glass-input-wrap:focus {
          background: #fff;
          border-color: rgba(var(--brand),0.65);
          box-shadow: 0 0 0 3.5px rgba(var(--brand),0.16),
                      inset 0 1px 0 rgba(255,255,255,1),
                      0 8px 18px -8px rgba(var(--brand),0.3);
        }
        .glass-input-error {
          border-color: rgba(239,68,68,0.55) !important;
        }
        .glass-input-error:focus {
          box-shadow: 0 0 0 3.5px rgba(239,68,68,0.16),
                      inset 0 1px 0 rgba(255,255,255,1),
                      0 8px 18px -8px rgba(239,68,68,0.3) !important;
        }
        .glass-input-wrap-sm {
          background: rgba(255,255,255,0.94);
          border: 1.5px solid rgba(255,255,255,1);
          box-shadow: 0 0 0 1px rgba(15,23,42,0.06),
                      inset 0 1px 0 rgba(255,255,255,1),
                      0 4px 10px -6px rgba(15,23,42,0.16);
        }

        .glass-inset-panel {
          background: rgba(255,255,255,0.42);
          border: 1px solid rgba(255,255,255,0.65);
        }

        .glass-pill-option {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 16px; border-radius: 999px;
          font-size: 12px; font-weight: 600;
          color: rgb(75,85,99);
          background: rgba(255,255,255,0.55);
          border: 1px solid rgba(255,255,255,0.85);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 10px -6px rgba(15,23,42,0.15);
          transition: all 0.18s ease;
          white-space: nowrap;
        }
        .glass-pill-option:hover {
          border-color: rgba(var(--brand),0.4);
          transform: translateY(-1px);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.85), 0 8px 16px -8px rgba(var(--brand),0.3);
        }
        .glass-pill-option-active {
          color: #fff;
          background: linear-gradient(135deg, rgba(var(--brand),0.95), rgba(29,78,216,0.95));
          border-color: rgba(255,255,255,0.4);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.35), 0 10px 20px -10px rgba(var(--brand),0.55);
        }
        .glass-pill-option-active:hover { transform: translateY(-1px); }
        .glass-pill-option-active::before {
          content: "✓";
          font-size: 10px; font-weight: 900;
          margin-right: 1px;
        }

        .glass-btn-primary {
          background: linear-gradient(135deg, rgba(var(--brand),0.95), rgba(29,78,216,0.95));
          border: 1px solid rgba(255,255,255,0.3);
          box-shadow: 0 10px 22px -12px rgba(var(--brand),0.5);
        }
        .glass-btn-primary:hover:not(:disabled) { box-shadow: 0 14px 26px -12px rgba(var(--brand),0.6); }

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
          filter: blur(70px); opacity: 0.14;
          background: radial-gradient(circle at 40% 30%, rgba(var(--brand),0.5), rgba(var(--brand),0));
          animation: drift1 17s ease-in-out infinite;
        }
        .glass-blob-2 { animation: drift2 14s ease-in-out infinite; opacity: 0.1; }
        @keyframes drift1 {
          0%, 100% { transform: translate(0,0) scale(1); }
          50% { transform: translate(-18px, 16px) scale(1.06); }
        }
        @keyframes drift2 {
          0%, 100% { transform: translate(0,0) scale(1); }
          50% { transform: translate(16px, -14px) scale(1.05); }
        }
        @media (prefers-reduced-motion: reduce) {
          .glass-blob, .glass-blob-2 { animation: none !important; }
        }
      `}</style>
    </div>
  );
};

export default CreateOrder;
