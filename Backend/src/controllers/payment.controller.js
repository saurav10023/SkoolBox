import Razorpay from "razorpay";
import crypto from "crypto";
import { Order } from "../models/order.model.js";
import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  checkAndNotifyLowStock,
  notifyAdmins,
  notifyUser,
} from "../utils/notifications.js";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const MAX_DESCRIPTION_LEN = 255;
const MAX_NOTE_LEN = 250;
const MAX_RECEIPT_LEN = 40;
const ALLOWED_FLOWS = new Set(["buy_now", "cart_checkout", "order_retry", "checkout"]);

const clip = (val, max) => {
  const s = String(val ?? "").trim();
  if (!s) return "";
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const getOrderLabel = (order) =>
  order?.orderNumber
    ? String(order.orderNumber)
    : String(order?._id || "").slice(-6).toUpperCase();

const formatItemsSummary = (items = [], maxLen = 180) => {
  if (!Array.isArray(items) || items.length === 0) return "";
  const parts = [];
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const name = String(it?.product?.name || it?.name || "Item").trim();
    const size = it?.size ? ` (${it.size})` : "";
    const qty = Number(it?.quantity || 1);
    const segment = `${name}${size} x ${qty}`;
    const candidate = parts.length ? `${parts.join(", ")}, ${segment}` : segment;
    if (candidate.length > maxLen) {
      const remaining = items.length - i;
      const suffix = parts.length ? ` +${remaining} more` : clip(segment, maxLen);
      return clip(`${parts.join(", ")}${suffix}`, maxLen);
    }
    parts.push(segment);
  }
  return parts.join(", ");
};

const buildRazorpayOrderMeta = (order, requestedFlow) => {
  const orderId = String(order._id);
  const orderLabel = getOrderLabel(order);
  const items = Array.isArray(order.orderItems) ? order.orderItems : [];
  const itemsSummary = formatItemsSummary(items, 180);
  const totalUnits = items.reduce((sum, it) => sum + (Number(it?.quantity) || 1), 0);

  const customerName = clip(order.customerName || order.user?.username || "", MAX_NOTE_LEN);
  const customerPhone = clip(order.phoneNumber || order.user?.mobileNumber || "", MAX_NOTE_LEN);
  const customerEmail = clip(order.email || order.user?.email || "", MAX_NOTE_LEN);

  const cleanFlow = ALLOWED_FLOWS.has(requestedFlow)
    ? requestedFlow
    : order.createdByAdmin
      ? "order_retry"
      : "checkout";

  const originTag = order.createdByAdmin ? " (Store Order)" : "";
  let description = `Order #${orderLabel}${originTag} - Skool Box`;
  if (itemsSummary) {
    description = `Order #${orderLabel}${originTag} - ${itemsSummary}`;
  }

  // Keep receipt <= 40 chars (Razorpay Orders API limit)
  const rawReceipt = order.orderNumber ? `SB_${order.orderNumber}` : `receipt_${orderId}`;
  const receipt = rawReceipt.slice(0, MAX_RECEIPT_LEN);

  // Keep <= 14 keys (Razorpay Orders API limit is 15 keys, max 256 chars per value)
  const notes = {};
  notes.order_id = clip(orderId, MAX_NOTE_LEN);
  if (orderLabel) notes.order_number = clip(orderLabel, MAX_NOTE_LEN);
  notes.order_source = order.createdByAdmin ? "admin_created" : "customer_checkout";
  notes.created_by_admin = order.createdByAdmin ? "true" : "false";
  notes.payment_flow = clip(cleanFlow, MAX_NOTE_LEN);
  if (customerName) notes.customer_name = customerName;
  if (customerPhone) notes.customer_phone = customerPhone;
  if (customerEmail) notes.customer_email = customerEmail;
  if (itemsSummary) notes.items = clip(itemsSummary, MAX_NOTE_LEN);
  if (items.length > 0) {
    notes.item_count = `${items.length} ${items.length === 1 ? "item" : "items"} (${totalUnits} ${totalUnits === 1 ? "unit" : "units"})`;
  }
  if (order.city) notes.delivery_city = clip(order.city, MAX_NOTE_LEN);
  if (order.deliveryAddress) notes.delivery_address = clip(order.deliveryAddress, MAX_NOTE_LEN);
  notes.source = "skoolbox_mobile_app";

  return {
    receipt,
    description: clip(description, MAX_DESCRIPTION_LEN),
    notes,
  };
};

/* ---------------- CREATE RAZORPAY ORDER ---------------- */
const createOrderPayment = asyncHandler(async (req, res) => {
  const { orderId, flow } = req.body;

  // fetch from DB — never trust amount from frontend
  const order = await Order.findById(orderId)
    .populate("orderItems.product", "name category")
    .populate("user", "username mobileNumber email");
  if (!order) throw new ApiError(404, "Order not found");

  const orderUserId = order.user?._id || order.user;
  if (!orderUserId || orderUserId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  if (order.paymentMethod !== "online") {
    throw new ApiError(400, "This is a COD order, no payment needed");
  }

  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Cannot initiate payment for a cancelled order");
  }

  if (order.paymentStatus === "paid") {
    throw new ApiError(400, "Order is already paid");
  }

  if (order.paymentStatus !== "pending") {
    throw new ApiError(400, `Cannot initiate payment when payment status is ${order.paymentStatus}`);
  }

  if (order.orderStatus !== "placed") {
    throw new ApiError(400, "Payment can only be initiated for placed orders");
  }

  const { receipt, description, notes } = buildRazorpayOrderMeta(order, flow);

  const razorpayOrder = await razorpay.orders.create({
    amount: order.totalAmount * 100, // paise, from DB not frontend
    currency: "INR",
    receipt,
    notes,
  });

  // link Razorpay order to your DB order
  order.razorpayOrderId = razorpayOrder.id;
  await order.save();

  return res.status(200).json(
    new ApiResponse(200, {
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key: process.env.RAZORPAY_KEY_ID,
      description,
      notes,
    }, "Razorpay order created")
  );
});

/* ---------------- VERIFY PAYMENT ---------------- */
const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, "Payment verification details are required");
  }

  const sign = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(sign)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    throw new ApiError(400, "Payment verification failed — invalid signature");
  }

  const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
  if (!order) throw new ApiError(404, "Order not found");

  if (!order.user || order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  if (order.paymentStatus === "paid") {
    await order.populate([
      { path: "orderItems.product", select: "name images" },
      { path: "user", select: "username mobileNumber email" },
    ]);
    return res.status(200).json(
      new ApiResponse(200, order, "Payment already verified")
    );
  }

  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Cannot verify payment for a cancelled order");
  }

  order.paymentStatus = "paid";
  order.razorpayPaymentId = razorpay_payment_id;
  if (order.orderStatus === "placed") {
    order.orderStatus = "processing";
  }
  await order.save();

  checkAndNotifyLowStock(order.orderItems).catch(() => {});

  await order.populate([
    { path: "orderItems.product", select: "name images" },
    { path: "user", select: "username mobileNumber email" },
  ]);

  const label = `#${getOrderLabel(order)}`;
  const itemsPreview = formatItemsSummary(order.orderItems, 90);
  const customerName = order.customerName || order.user?.username || "Customer";
  const orderUserId = order.user?._id || order.user;

  notifyUser(orderUserId, {
    title: "Order Confirmed",
    body: itemsPreview
      ? `Payment of ₹${order.totalAmount} confirmed for order ${label} (${itemsPreview}). We are preparing your items.`
      : `Payment of ₹${order.totalAmount} confirmed for order ${label}. We are preparing your items.`,
    data: {
      type: "order_confirmed",
      screen: "OrderDetail",
      orderId: String(order._id),
    },
  }).catch(() => {});

  notifyAdmins({
    title: order.createdByAdmin ? "Store Order Paid" : "New Paid Order",
    body: itemsPreview
      ? `${customerName} paid ₹${order.totalAmount} for ${order.createdByAdmin ? "store order" : "order"} ${label} (${itemsPreview}).`
      : `${customerName} paid ₹${order.totalAmount} for ${order.createdByAdmin ? "store order" : "order"} ${label}.`,
    data: {
      type: "new_order",
      screen: "Admin",
      tab: "orders",
      orderId: String(order._id),
    },
  }).catch(() => {});

  return res.status(200).json(
    new ApiResponse(200, order, "Payment verified successfully")
  );
});

/* ---------------- HANDLE PAYMENT FAILURE ---------------- */
const handlePaymentFailure = asyncHandler(async (req, res) => {
  const { razorpay_order_id } = req.body;

  if (!razorpay_order_id) {
    throw new ApiError(400, "Razorpay order ID is required");
  }

  const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
  if (!order) throw new ApiError(404, "Order not found");

  if (!order.user || order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized");
  }

  if (order.paymentStatus === "paid") {
    throw new ApiError(400, "Cannot mark a paid order as failed");
  }

  if (order.paymentStatus === "failed" || order.orderStatus === "cancelled") {
    await order.populate([
      { path: "orderItems.product", select: "name images" },
      { path: "user", select: "username mobileNumber email" },
    ]);
    return res.status(200).json(
      new ApiResponse(200, order, "Payment failure already recorded")
    );
  }

  for (const item of order.orderItems) {
    await Product.updateOne(
      { _id: item.product, "sizes.size": item.size },
      { $inc: { "sizes.$.stock": item.quantity } }
    );
  }

  order.paymentStatus = "failed";
  order.orderStatus = "cancelled";
  await order.save();

  await order.populate([
    { path: "orderItems.product", select: "name images" },
    { path: "user", select: "username mobileNumber email" },
  ]);

  const label = `#${getOrderLabel(order)}`;
  const orderUserId = order.user?._id || order.user;

  notifyUser(orderUserId, {
    title: "Payment Failed",
    body: `Payment did not complete for order ${label}. You can retry from My Orders.`,
    data: {
      type: "payment_failed",
      screen: "OrderDetail",
      orderId: String(order._id),
    },
  }).catch(() => {});

  return res.status(200).json(
    new ApiResponse(200, order, "Payment failed — stock restored")
  );
});

/* ---------------- ADMIN: CREATE RAZORPAY PAYMENT LINK ---------------- */
const createAdminPaymentLink = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Valid orderId is required");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Cannot create payment link for a cancelled order");
  }
  if (order.paymentMethod !== "online") {
    throw new ApiError(400, "Payment link can only be generated for online payment orders");
  }
  if (order.paymentStatus === "paid") {
    throw new ApiError(400, "Order is already paid");
  }

  const amountPaise = Math.round(Number(order.totalAmount || 0) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new ApiError(400, "Order total must be at least ₹1 to generate a payment link");
  }

  // Reuse an active link if it already exists for the same amount
  if (order.razorpayPaymentLinkId && order.razorpayPaymentLinkUrl) {
    try {
      const existing = await razorpay.paymentLink.fetch(order.razorpayPaymentLinkId);
      if (
        existing &&
        (existing.status === "created" || existing.status === "partially_paid") &&
        Number(existing.amount) === amountPaise
      ) {
        return res.status(200).json(
          new ApiResponse(
            200,
            {
              paymentLinkId: existing.id,
              paymentLinkUrl: existing.short_url,
              status: existing.status,
            },
            "Payment link ready"
          )
        );
      }
    } catch {
      // Fall through to create a fresh link if fetch fails
    }
  }

  const digits = String(order.phoneNumber || "").replace(/\D/g, "").slice(-10);
  const contact = digits.length === 10 ? `+91${digits}` : undefined;
  const orderLabel = getOrderLabel(order);

  const link = await razorpay.paymentLink.create({
    amount: amountPaise,
    currency: "INR",
    accept_partial: false,
    reference_id: `SB_${orderLabel}_${Date.now().toString(36)}`.slice(0, 40),
    description: `Skool Box Order #${orderLabel}`,
    customer: {
      name: String(order.customerName || "Customer").slice(0, 120),
      ...(contact ? { contact } : {}),
      ...(order.email ? { email: String(order.email).trim() } : {}),
    },
    notify: {
      sms: false,
      email: false,
    },
    reminder_enable: false,
    notes: {
      orderId: String(order._id),
      orderNumber: String(order.orderNumber || ""),
    },
  });

  order.razorpayPaymentLinkId = link.id;
  order.razorpayPaymentLinkUrl = link.short_url;
  await order.save();

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        paymentLinkId: link.id,
        paymentLinkUrl: link.short_url,
        status: link.status,
      },
      "Payment link generated"
    )
  );
});

const syncPaymentLinkForOrder = async (order) => {
  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Cannot sync payment for a cancelled order");
  }
  if (!order.razorpayPaymentLinkId) {
    throw new ApiError(400, "No Razorpay payment link found for this order");
  }

  const link = await razorpay.paymentLink.fetch(order.razorpayPaymentLinkId);
  if (link?.status === "paid" && order.paymentStatus !== "paid") {
    const paymentId = link.payments?.[0]?.payment_id || null;
    order.paymentStatus = "paid";
    if (paymentId) {
      order.razorpayPaymentId = paymentId;
      order.transactionId = paymentId;
    }
    await order.save();
  }

  return {
    paid: order.paymentStatus === "paid",
    paymentStatus: order.paymentStatus,
    linkStatus: link?.status || "unknown",
    paymentLinkUrl: order.razorpayPaymentLinkUrl,
    order,
  };
};

/* ---------------- ADMIN: SYNC RAZORPAY PAYMENT LINK STATUS ---------------- */
const syncAdminPaymentLink = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Valid orderId is required");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const result = await syncPaymentLinkForOrder(order);
  return res.status(200).json(
    new ApiResponse(
      200,
      result,
      result.paid ? "Payment confirmed as paid" : `Link status: ${result.linkStatus}`
    )
  );
});

/* ---------------- USER: SYNC OWN ORDER PAYMENT LINK STATUS ---------------- */
const syncUserPaymentLink = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Valid orderId is required");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  if (!order.user || order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized access to this order");
  }

  const result = await syncPaymentLinkForOrder(order);
  return res.status(200).json(
    new ApiResponse(
      200,
      result,
      result.paid ? "Payment confirmed as paid" : `Link status: ${result.linkStatus}`
    )
  );
});

export {
  createOrderPayment,
  verifyPayment,
  handlePaymentFailure,
  createAdminPaymentLink,
  syncAdminPaymentLink,
  syncUserPaymentLink,
};