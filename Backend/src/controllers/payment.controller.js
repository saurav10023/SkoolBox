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

/* ---------------- CREATE RAZORPAY ORDER ---------------- */
const createOrderPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  // fetch from DB — never trust amount from frontend
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  if (!order.user || order.user.toString() !== req.user._id.toString()) {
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

const razorpayOrder = await razorpay.orders.create({
    amount: order.totalAmount * 100,  // paise, from DB not frontend
    currency: "INR",
    receipt: `receipt_${order._id}`,  // no comma, use order _id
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

  const label = order.orderNumber
    ? `#${order.orderNumber}`
    : `#${String(order._id).slice(-6).toUpperCase()}`;

  notifyUser(order.user, {
    title: "Order Confirmed",
    body: `Payment received for order ${label}. We are preparing your items.`,
    data: {
      type: "order_confirmed",
      screen: "OrderDetail",
      orderId: String(order._id),
    },
  }).catch(() => {});

  notifyAdmins({
    title: "New Paid Order",
    body: `Order ${label} (₹${order.totalAmount}) has been placed and paid.`,
    data: {
      type: "new_order",
      screen: "Admin",
      tab: "orders",
      orderId: String(order._id),
    },
  }).catch(() => {});

  checkAndNotifyLowStock(order.orderItems).catch(() => {});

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

  const label = order.orderNumber
    ? `#${order.orderNumber}`
    : `#${String(order._id).slice(-6).toUpperCase()}`;

  notifyUser(order.user, {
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

export { createOrderPayment, verifyPayment, handlePaymentFailure };