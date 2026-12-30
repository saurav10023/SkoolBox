import mongoose from "mongoose";
import { Order } from "../models/order.model.js";
import { Cart } from "../models/cart.model.js";
import { Product } from "../models/Product.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  checkAndNotifyLowStock,
  notifyAdmins,
  notifyUser,
} from "../utils/notifications.js";
import { parsePagination } from "../utils/pagination.js";

const getOrderLabel = (order) =>
  order?.orderNumber
    ? `#${order.orderNumber}`
    : `#${String(order?._id || "").slice(-6).toUpperCase()}`;

// NO Razorpay imports here — that lives in payment.controller.js
// import Razorpay from "razorpay"

/* ---------------- HELPER: create order with retry on orderNumber collision ---------------- */
// Safety net only — the atomic Counter in order.model.js should prevent this
// from ever firing, but this guards against edge cases like manual/bulk
// inserts that bypass the counter.
async function createOrderWithRetry(orderData, attempts = 2) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await Order.create(orderData);
    } catch (err) {
      const isDuplicateOrderNumber =
        err.code === 11000 && err.keyPattern?.orderNumber;
      if (isDuplicateOrderNumber && i < attempts - 1) {
        continue; // pre-save hook will draw a fresh number on retry
      }
      throw err;
    }
  }
}

/* ---------------- HELPERS: atomic stock reservation & rollback ---------------- */
async function reserveStock(productId, size, qty, productName) {
  const result = await Product.updateOne(
    {
      _id: productId,
      sizes: { $elemMatch: { size, stock: { $gte: qty } } },
    },
    { $inc: { "sizes.$.stock": -qty } }
  );

  if (result.modifiedCount === 0) {
    throw new ApiError(400, `${productName} (${size}) does not have enough stock left`);
  }
}

async function rollbackReservedStock(reservedItems) {
  for (const item of reservedItems) {
    await Product.updateOne(
      { _id: item.product, "sizes.size": item.size },
      { $inc: { "sizes.$.stock": item.quantity } }
    );
  }
}

/* ---------------- CREATE ORDER ---------------- */
const createOrder = asyncHandler(async (req, res) => {
  const { deliveryAddress, city, phoneNumber, paymentMethod, buyNow, items } = req.body;

  if (!deliveryAddress || !city || !phoneNumber || !paymentMethod) {
    throw new ApiError(400, "All fields are required");
  }

  // COD disabled for customer-placed orders — online payment only.
  // (Admin can still record COD manually via createOrderAdmin for
  // offline/manual orders; existing COD orders are untouched.)
  const validPaymentMethods = ["online"];
  if (!validPaymentMethods.includes(paymentMethod)) {
    throw new ApiError(400, "Only online payment is supported. COD is no longer available.");
  }

  let totalAmount = 0;
  const orderItems = [];
  const reservedItems = [];
  let cart = null; // only populated/used for the cart-based flow

  try {
    if (buyNow) {
      // ── Buy Now flow: build the order from the items the client sent,
      // never touch the user's cart ──
      if (!Array.isArray(items) || items.length === 0) {
        throw new ApiError(400, "No items provided for Buy Now order");
      }

      for (const item of items) {
        const { product: productId, size, quantity } = item;

        if (!productId || !size || quantity === undefined) {
          throw new ApiError(400, "Each item requires product, size and quantity");
        }

        const qty = Number(quantity);
        if (!Number.isInteger(qty) || qty < 1) {
          throw new ApiError(400, "Item quantity must be a positive integer");
        }

        const product = await Product.findById(productId);
        if (!product) throw new ApiError(404, "Product not found");
        if (product.isAvailable === false) {
          throw new ApiError(400, `${product.name} is currently unavailable`);
        }

        const sizeData = product.sizes.find(s => s.size === size);
        if (!sizeData) throw new ApiError(400, `Size not available for ${product.name}`);
        if (sizeData.stock < qty) {
          throw new ApiError(400, `${product.name} (${size}) only has ${sizeData.stock} items left`);
        }

        await reserveStock(product._id, size, qty, product.name);
        reservedItems.push({ product: product._id, size, quantity: qty });

        // Trust the server-side price, not whatever the client sent
        const safePrice = sizeData.price;

        totalAmount += safePrice * qty;
        orderItems.push({
          product: product._id,
          quantity: qty,
          price: safePrice,
          size
        });
      }
    } else {
      // ── Regular cart-based flow ──
      cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
      if (!cart || cart.items.length === 0) {
        throw new ApiError(400, "Cart is empty");
      }

      for (const item of cart.items) {
        const product = item.product;
        if (!product) throw new ApiError(404, "Product not found");
        if (product.isAvailable === false) {
          throw new ApiError(400, `${product.name} is currently unavailable`);
        }

        const qty = Number(item.quantity);
        if (!Number.isInteger(qty) || qty < 1) {
          throw new ApiError(400, `Invalid quantity for ${product.name}`);
        }

        const sizeData = product.sizes.find(s => s.size === item.size);
        if (!sizeData) throw new ApiError(400, `Size not available for ${product.name}`);
        if (sizeData.stock < qty) {
          throw new ApiError(400, `${product.name} (${item.size}) only has ${sizeData.stock} items left`);
        }

        await reserveStock(product._id, item.size, qty, product.name);
        reservedItems.push({ product: product._id, size: item.size, quantity: qty });

        const safePrice = sizeData.price;
        totalAmount += safePrice * qty;
        orderItems.push({
          product: product._id,
          quantity: qty,
          price: safePrice,
          size: item.size
        });
      }
    }

    // Just create DB order — no Razorpay here
    const order = await createOrderWithRetry({
      user: req.user._id,
      customerName: req.user?.username || null,
      email: req.user?.email || null,
      orderItems,
      totalAmount,
      deliveryAddress,
      city,
      phoneNumber,
      paymentMethod,
      paymentStatus: "pending"
    });

    // Only clear the cart if this order actually came from the cart —
    // a Buy Now purchase never touched it, so there's nothing to clear.
    if (!buyNow && cart) {
      cart.items = [];
      await cart.save();
    }

    // Always return the order
    // Frontend will call POST /api/payment/create-order next if paymentMethod = "online"
    return res.status(201).json(
      new ApiResponse(201, order, "Order placed successfully")
    );
  } catch (err) {
    await rollbackReservedStock(reservedItems);
    throw err;
  }
});

/* ---------------- GET USER ORDERS ---------------- */
const getUserOrders = asyncHandler(async (req, res) => {
  const { limit, skip } = parsePagination(req.query, 100, 300);
  const orders = await Order.find({ user: req.user._id })
    .populate("orderItems.product")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  if (!orders.length) {
    return res.status(200).json(new ApiResponse(200, [], "No orders found"));
  }

  return res.status(200).json(
    new ApiResponse(200, orders, "Orders fetched successfully")
  );
});

/* ---------------- GET ORDER BY ID ---------------- */
const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findById(orderId)
    .populate("orderItems.product");
  if (!order) throw new ApiError(404, "Order not found");

  if (!order.user || order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized to access this order");
  }

  return res.status(200).json(
    new ApiResponse(200, order, "Order fetched successfully")
  );
});

/* ---------------- UPDATE ORDER STATUS — Admin only ---------------- */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body;

  if (status === "cancelled") {
    throw new ApiError(400, "Use the cancel order route to cancel an order");
  }

  const validStatuses = ["placed", "processing", "shipped", "delivered"];
  if (!status || !validStatuses.includes(status)) {
    throw new ApiError(400, "Invalid order status");
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Cannot change status of a cancelled order");
  }

  if (["failed", "refund_initiated", "refund_completed"].includes(order.paymentStatus)) {
    throw new ApiError(
      400,
      `Cannot update order status when payment status is ${order.paymentStatus}`
    );
  }

  if (
    order.paymentMethod === "online" &&
    order.paymentStatus !== "paid" &&
    ["shipped", "delivered"].includes(status)
  ) {
    throw new ApiError(400, "Online order must be paid before marking as shipped or delivered");
  }

  const prevStatus = order.orderStatus;
  order.orderStatus = status;
  await order.save();

  if (order.user && status !== prevStatus && ["processing", "shipped", "delivered"].includes(status)) {
    const label = getOrderLabel(order);
    const messages = {
      processing: {
        title: "Order Processing",
        body: `Your order ${label} is now being packed.`,
      },
      shipped: {
        title: "Order Shipped",
        body: `Good news! Your order ${label} has been shipped.`,
      },
      delivered: {
        title: "Order Delivered",
        body: `Your order ${label} has been delivered. Thank you for shopping with Skool Box!`,
      },
    };
    const msg = messages[status];
    notifyUser(order.user, {
      title: msg.title,
      body: msg.body,
      data: {
        type: `order_${status}`,
        screen: "OrderDetail",
        orderId: String(order._id),
      },
    }).catch(() => {});
  }

  return res.status(200).json(
    new ApiResponse(200, order, "Order status updated successfully")
  );
});

/* ---------------- CANCEL ORDER ---------------- */
const cancelOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  if (!order.user || order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized to cancel this order");
  }

  if (order.orderStatus === "shipped" || order.orderStatus === "delivered") {
    throw new ApiError(400, "Cannot cancel an order that is already shipped or delivered");
  }

  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Order is already cancelled");
  }

  for (const item of order.orderItems) {
    await Product.updateOne(
      { _id: item.product, "sizes.size": item.size },
      { $inc: { "sizes.$.stock": item.quantity } }
    );
  }

  order.orderStatus = "cancelled";

  // ✅ Just mark refund_initiated — you'll do it manually in Razorpay dashboard
  // then update to refund_completed via Admin Dashboard
  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refund_initiated";
  }

  await order.save();
  await order.populate("orderItems.product", "name images");

  const label = getOrderLabel(order);
  notifyAdmins({
    title: "Order Cancelled by Customer",
    body:
      order.paymentStatus === "refund_initiated"
        ? `Order ${label} was cancelled by the customer. Refund required.`
        : `Order ${label} was cancelled by the customer.`,
    data: {
      type: "order_cancelled_by_customer",
      screen: "Admin",
      tab: "orders",
      orderId: String(order._id),
    },
  }).catch(() => {});

  return res.status(200).json(
    new ApiResponse(200, order, "Order cancelled successfully")
  );
});

/* ---------------- DELETE ORDER — permanent (customer) ---------------- */
// HARD delete — this permanently removes the order document from the DB.
// Only allowed once the order is in a final state (delivered/cancelled),
// so an active/in-progress order can't be wiped out from under fulfillment
// or an in-flight refund.
const deleteOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  if (
    req.user.role !== "admin" &&
    (!order.user || order.user.toString() !== req.user._id.toString())
  ) {
    throw new ApiError(403, "Unauthorized to delete this order");
  }

  const deletableStatuses = ["delivered", "cancelled"];
  if (!deletableStatuses.includes(order.orderStatus)) {
    throw new ApiError(400, "Only delivered or cancelled orders can be permanently deleted");
  }

  // Block deleting an order that still has money in limbo — force it
  // through a refund/settlement first so records stay consistent.
  if (order.paymentStatus === "refund_initiated") {
    throw new ApiError(400, "Cannot delete an order with a refund in progress");
  }

  await Order.findByIdAndDelete(orderId);

  return res.status(200).json(
    new ApiResponse(200, null, "Order permanently deleted")
  );
});

/* ---------------- UPDATE PAYMENT STATUS — Admin only ---------------- */
const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { paymentStatus, transactionId } = req.body;

  const validStatuses = ["pending", "paid", "failed", "refund_initiated", "refund_completed"];
  if (!paymentStatus || !validStatuses.includes(paymentStatus)) {
    throw new ApiError(400, "Invalid payment status");
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  if (paymentStatus === "failed" && order.orderStatus !== "cancelled" && order.paymentStatus !== "failed") {
    for (const item of order.orderItems) {
      await Product.updateOne(
        { _id: item.product, "sizes.size": item.size },
        { $inc: { "sizes.$.stock": item.quantity } }
      );
    }
    order.orderStatus = "cancelled";
  }

  const prevPaymentStatus = order.paymentStatus;
  order.paymentStatus = paymentStatus;
  if (transactionId) order.transactionId = transactionId;
  await order.save();

  if (order.user && paymentStatus !== prevPaymentStatus) {
    const label = getOrderLabel(order);
    const paymentMessages = {
      paid: {
        title: "Payment Received",
        body: `Payment confirmed for order ${label}.`,
      },
      failed: {
        title: "Payment Failed",
        body: `Payment failed for order ${label}.`,
      },
      refund_initiated: {
        title: "Refund Initiated",
        body: `A refund has been initiated for order ${label}.`,
      },
      refund_completed: {
        title: "Refund Completed",
        body: `Your refund for order ${label} has been completed.`,
      },
    };
    const msg = paymentMessages[paymentStatus];
    if (msg) {
      notifyUser(order.user, {
        title: msg.title,
        body: msg.body,
        data: {
          type: `payment_${paymentStatus}`,
          screen: "OrderDetail",
          orderId: String(order._id),
        },
      }).catch(() => {});
    }
  }

  return res.status(200).json(
    new ApiResponse(200, order, "Payment status updated successfully")
  );
});

/* ---------------- GET ALL ORDERS — Admin only ---------------- */
const getAllOrders = asyncHandler(async (req, res) => {
  const { limit, skip } = parsePagination(req.query, 200, 500);
  const orders = await Order.find()
    .populate("orderItems.product")
    .populate("user", "username email mobileNumber")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.status(200).json(
    new ApiResponse(200, orders, "All orders fetched successfully")
  );
});

const getOrderByIdAdmin = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findById(orderId)
    .populate("orderItems.product")
    .populate("user", "username email mobileNumber")
    .lean();

  if (!order) throw new ApiError(404, "Order not found");

  return res.status(200).json(
    new ApiResponse(200, order, "Order fetched successfully")
  );
});

const getOrdersGroupedAdmin = asyncHandler(async (req, res) => {
  const { limit, skip } = parsePagination(req.query, 300, 1000);
  const orders = await Order.find()
    .populate("orderItems.product")
    .populate("user", "username email mobileNumber")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  // Normalize so we only ever compare against known-good values.
  // Order has no separate refundStatus field — refund state lives inside paymentStatus
  // ("refund_initiated" / "refund_completed"). Matches countPendingOrders & getTotalPendingOrders.
  const isPaid = (o) => o.paymentStatus === "paid";
  const needsRefund = (o) => ["paid", "refund_initiated"].includes(o.paymentStatus);

  /**
   * Business rule (explicit truth table):
   *
   * orderStatus   | paymentStatus                              | bucket
   * --------------|--------------------------------------------|----------
   * placed        | any                                        | active
   * processing    | any                                        | active
   * shipped       | any                                        | active
   * delivered     | paid                                       | completed
   * delivered     | not paid                                   | active   (delivered but payment/COD not settled)
   * cancelled     | paid / refund_initiated                    | active   (refund owed / in progress)
   * cancelled     | pending / failed / refund_completed        | completed (nothing left to refund)
   * <unknown/missing orderStatus> | any                        | active   (fail-safe, flagged)
   */
  const classify = (o) => {
    switch (o.orderStatus) {
      case "delivered":
        return isPaid(o) ? "completed" : "active";

      case "cancelled":
        return needsRefund(o) ? "active" : "completed";

      case "placed":
      case "processing":
      case "shipped":
        return "active";

      default:
        // Unknown/missing orderStatus — don't silently misclassify, surface it.
        console.warn(
          `[getOrdersGroupedAdmin] Order ${o._id} has unrecognized orderStatus: "${o.orderStatus}"`
        );
        return "active";
    }
  };

  const active = [];
  const completed = [];

  for (const order of orders) {
    (classify(order) === "completed" ? completed : active).push(order);
  }

  return res.status(200).json(
    new ApiResponse(200, { active, completed }, "Orders fetched successfully")
  );
});

const getUserOrdersAdmin = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { limit, skip } = parsePagination(req.query, 200, 500);

  const orders = await Order.find({ user: userId })
    .populate("orderItems.product")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return res.status(200).json(
    new ApiResponse(200, orders, "User orders fetched successfully")
  );
});

/* ---------------- CREATE ORDER — Admin only (manual/offline order) ---------------- */
const createOrderAdmin = asyncHandler(async (req, res) => {
  const {
    userId,
    customerName,
    mobileNumber,
    email,
    deliveryAddress,
    city,
    pincode,
    orderItems,
    discountAmount,
    orderStatus,
    paymentMethod,
    paymentStatus,
  } = req.body;

  let linkedUser = null;
  if (userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, "Invalid userId");
    }
    linkedUser = await User.findById(userId).select("_id username mobileNumber email isBlocked");
    if (!linkedUser) {
      throw new ApiError(404, "Selected user not found");
    }
    if (linkedUser.isBlocked) {
      throw new ApiError(400, "Cannot create an order for a blocked user");
    }
  }

  const resolvedCustomerName = (customerName || linkedUser?.username || "").trim();
  const resolvedMobile = (mobileNumber || linkedUser?.mobileNumber || "").trim();
  const resolvedEmail = (email || linkedUser?.email || "").trim() || null;

  if (!resolvedCustomerName || !resolvedMobile || !deliveryAddress || !city || !paymentMethod) {
    throw new ApiError(400, "customerName, mobileNumber, deliveryAddress, city and paymentMethod are required");
  }

  const validPaymentMethods = ["cod", "online"];
  if (!validPaymentMethods.includes(paymentMethod)) {
    throw new ApiError(400, "Invalid payment method. Use 'cod' or 'online'");
  }

  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    throw new ApiError(400, "At least one order item is required");
  }

  const validOrderStatuses = ["placed", "processing", "shipped", "delivered", "cancelled"];
  const finalOrderStatus = validOrderStatuses.includes(orderStatus) ? orderStatus : "placed";

  const validPaymentStatuses = ["pending", "paid", "failed", "refund_initiated", "refund_completed"];
  const finalPaymentStatus = validPaymentStatuses.includes(paymentStatus) ? paymentStatus : "pending";

  let computedTotal = 0;
  const finalOrderItems = [];
  const reservedItems = [];

  try {
    for (const item of orderItems) {
      const { product: productId, size, quantity, price } = item;

      if (!productId || !size || quantity === undefined || price == null) {
        throw new ApiError(400, "Each order item requires product, size, quantity and price");
      }

      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        throw new ApiError(400, "Item quantity must be a positive integer");
      }

      const safePrice = Number(price);
      if (!Number.isFinite(safePrice) || safePrice < 0) {
        throw new ApiError(400, "Item price must be a non-negative number");
      }

      const product = await Product.findById(productId);
      if (!product) throw new ApiError(404, `Product not found: ${productId}`);

      const sizeData = product.sizes.find(s => s.size === size);
      if (!sizeData) throw new ApiError(400, `Size not available for ${product.name}`);
      if (sizeData.stock < qty) {
        throw new ApiError(400, `${product.name} (${size}) only has ${sizeData.stock} items left`);
      }

      await reserveStock(product._id, size, qty, product.name);
      reservedItems.push({ product: product._id, size, quantity: qty });

      computedTotal += safePrice * qty;
      finalOrderItems.push({ product: product._id, quantity: qty, price: safePrice, size });
    }

    const safeDiscount =
      discountAmount === undefined || discountAmount === null || discountAmount === ""
        ? 0
        : Number(discountAmount);
    if (!Number.isFinite(safeDiscount) || safeDiscount < 0) {
      throw new ApiError(400, "Discount amount must be a non-negative number");
    }
    if (safeDiscount > computedTotal) {
      throw new ApiError(400, "Discount amount cannot exceed subtotal");
    }
    const finalTotal = Math.max(0, Math.round((computedTotal - safeDiscount) * 100) / 100);

    const order = await createOrderWithRetry({
      user: linkedUser ? linkedUser._id : null,
      customerName: resolvedCustomerName,
      email: resolvedEmail,
      orderItems: finalOrderItems,
      subtotalAmount: computedTotal,
      discountAmount: Math.round(safeDiscount * 100) / 100,
      totalAmount: finalTotal,
      deliveryAddress: String(deliveryAddress).trim(),
      city: String(city).trim(),
      pincode: pincode ? String(pincode).trim() : null,
      phoneNumber: resolvedMobile,
      paymentMethod,
      paymentStatus: finalPaymentStatus,
      orderStatus: finalOrderStatus,
      createdByAdmin: true,
    });

    if (linkedUser) {
      await User.findByIdAndUpdate(linkedUser._id, {
        $addToSet: { orders: order._id },
      }).catch(() => {});

      const label = getOrderLabel(order);
      notifyUser(linkedUser._id, {
        title: "Order Created",
        body: `An order ${label} (₹${order.totalAmount}) was placed for your account by Skool Box.`,
        data: {
          type: "order_created_by_admin",
          screen: "OrderDetail",
          orderId: String(order._id),
        },
      }).catch(() => {});
    }

    checkAndNotifyLowStock(finalOrderItems).catch(() => {});

    return res.status(201).json(
      new ApiResponse(201, order, "Order created successfully by admin")
    );
  } catch (err) {
    await rollbackReservedStock(reservedItems);
    throw err;
  }
});

/* ---------------- CANCEL ORDER — Admin only (no ownership check) ---------------- */
const cancelOrderAdmin = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  if (order.orderStatus === "shipped" || order.orderStatus === "delivered") {
    throw new ApiError(400, "Cannot cancel an order that is already shipped or delivered");
  }

  if (order.orderStatus === "cancelled") {
    throw new ApiError(400, "Order is already cancelled");
  }

  for (const item of order.orderItems) {
    await Product.updateOne(
      { _id: item.product, "sizes.size": item.size },
      { $inc: { "sizes.$.stock": item.quantity } }
    );
  }

  order.orderStatus = "cancelled";

  // If it was already paid, mark refund as initiated (admin handles refund manually in Razorpay dashboard)
  if (order.paymentStatus === "paid") {
    order.paymentStatus = "refund_initiated";
  }

  await order.save();

  if (order.user) {
    const label = getOrderLabel(order);
    notifyUser(order.user, {
      title: "Order Cancelled",
      body:
        order.paymentStatus === "refund_initiated"
          ? `Your order ${label} was cancelled and a refund has been initiated.`
          : `Your order ${label} has been cancelled.`,
      data: {
        type: "order_cancelled_by_admin",
        screen: "OrderDetail",
        orderId: String(order._id),
      },
    }).catch(() => {});
  }

  return res.status(200).json(
    new ApiResponse(200, order, "Order cancelled successfully by admin")
  );
});

export {
  createOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  deleteOrder,
  updatePaymentStatus,
  getAllOrders,
  getOrderByIdAdmin,
  getUserOrdersAdmin,
  getOrdersGroupedAdmin,
  createOrderAdmin,
  cancelOrderAdmin
};