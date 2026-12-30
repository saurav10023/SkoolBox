import mongoose, { Schema } from "mongoose";
import { Counter } from "./counter.model.js";

const orderSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    orderNumber: {
      type: Number,
      unique: true
    },

    orderItems: [
      {
        product: {
          type: Schema.Types.ObjectId,
          ref: "Product",
          required: true
        },
        quantity: {
          type: Number,
          required: true
        },
        price: {
          type: Number,
          required: true
        },
        size: {
          type: String,
          required: true
        }
      }
    ],

    subtotalAmount: {
      type: Number,
      default: 0
    },
    discountAmount: {
      type: Number,
      default: 0
    },
    totalAmount: {
      type: Number,
      required: true
    },

    orderStatus: {
      type: String,
      enum: ["placed", "processing", "shipped", "delivered", "cancelled"],
      default: "placed"
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refund_initiated", "refund_completed"],
      default: "pending"
    },
    transactionId: {
      type: String,
      default: null
    },
    // Razorpay fields
    razorpayOrderId: {
      type: String,
      default: null
    },
    razorpayPaymentId: {
      type: String,
      default: null
    },
    razorpayPaymentLinkId: {
      type: String,
      default: null
    },
    razorpayPaymentLinkUrl: {
      type: String,
      default: null
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "online"],
      required: true
    },

    phoneNumber: {
      type: String,
      required: true
    },

    deliveryAddress: {
      type: String,
      required: true
    },

    city: {
      type: String,
      required: true
    },

    customerName: {
      type: String,
      default: null
    },
    email: {
      type: String,
      default: null
    },

    pincode: {
      type: String,
      default: null
    },

    createdByAdmin: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

orderSchema.pre("save", async function (next) {
  if (this.isNew && !this.orderNumber) {
    const counter = await Counter.findByIdAndUpdate(
      { _id: "orderNumber" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.orderNumber = counter.seq;
  }
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ razorpayOrderId: 1 }, { sparse: true });

export const Order = mongoose.model("Order", orderSchema);