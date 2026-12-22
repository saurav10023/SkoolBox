import { admin } from "./firebase.js";
import { Product } from "../models/Product.model.js";
import { User } from "../models/user.model.js";

const INVALID_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

const serializeData = (data = {}) => {
  const out = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) {
      out[key] = String(value);
    }
  }
  return out;
};

/**
 * Sends a push notification to an array of FCM tokens and prunes expired/invalid ones.
 * Never throws so notification delivery issues cannot break API requests.
 */
export async function sendToTokens(tokens, { title, body, data = {}, channelId = "orders" }) {
  try {
    if (!admin.apps?.length) {
      return { sent: 0, failed: 0 };
    }

    const uniqueTokens = [...new Set((tokens || []).map((t) => String(t || "").trim()).filter(Boolean))];
    if (!uniqueTokens.length || !title || !body) {
      return { sent: 0, failed: 0 };
    }

    const serializedData = serializeData(data);
    const badTokens = [];
    let sent = 0;
    let failed = 0;

    // FCM sendEachForMulticast supports up to 500 tokens per call.
    for (let i = 0; i < uniqueTokens.length; i += 500) {
      const batch = uniqueTokens.slice(i, i + 500);
      const result = await admin.messaging().sendEachForMulticast({
        tokens: batch,
        notification: { title: String(title), body: String(body) },
        data: serializedData,
        android: {
          priority: "high",
          notification: {
            channelId,
            sound: "default",
          },
        },
        apns: {
          payload: {
            aps: {
              sound: "default",
            },
          },
        },
      });

      sent += result.successCount;
      failed += result.failureCount;

      result.responses.forEach((resp, idx) => {
        if (!resp.success && INVALID_TOKEN_CODES.has(resp.error?.code)) {
          badTokens.push(batch[idx]);
        }
      });
    }

    if (badTokens.length) {
      await User.updateMany(
        { fcmTokens: { $in: badTokens } },
        { $pull: { fcmTokens: { $in: badTokens } } }
      ).catch(() => {});
    }

    return { sent, failed };
  } catch (err) {
    console.warn("[fcm] sendToTokens failed:", err?.message || err);
    return { sent: 0, failed: 0 };
  }
}

export async function notifyUser(userId, payload) {
  try {
    if (!userId) return { sent: 0, failed: 0 };
    const user = await User.findById(userId).select("fcmTokens isBlocked").lean();
    if (!user || user.isBlocked || !user.fcmTokens?.length) {
      return { sent: 0, failed: 0 };
    }
    return await sendToTokens(user.fcmTokens, payload);
  } catch (err) {
    console.warn("[fcm] notifyUser failed:", err?.message || err);
    return { sent: 0, failed: 0 };
  }
}

export async function notifyAdmins(payload) {
  try {
    const admins = await User.find({
      role: "admin",
      isBlocked: false,
      fcmTokens: { $exists: true, $ne: [] },
    })
      .select("fcmTokens")
      .lean();

    const tokens = admins.flatMap((a) => a.fcmTokens || []);
    if (!tokens.length) return { sent: 0, failed: 0 };

    return await sendToTokens(tokens, {
      ...payload,
      channelId: payload.channelId || "admin_alerts",
    });
  } catch (err) {
    console.warn("[fcm] notifyAdmins failed:", err?.message || err);
    return { sent: 0, failed: 0 };
  }
}

/**
 * Inspects affected product size variants and notifies admins when stock hits 0
 * or drops to/below threshold.
 */
export async function checkAndNotifyLowStock(items, threshold = DEFAULT_LOW_STOCK_THRESHOLD) {
  try {
    if (!Array.isArray(items) || !items.length) return;

    const productIds = [
      ...new Set(
        items
          .map((item) => item?.productId || item?.product?._id || item?.product)
          .filter(Boolean)
          .map((id) => String(id))
      ),
    ];
    if (!productIds.length) return;

    const products = await Product.find({ _id: { $in: productIds } })
      .select("name sizes")
      .lean();
    const productMap = new Map(products.map((p) => [String(p._id), p]));

    const alerts = [];
    const seenKeys = new Set();

    for (const item of items) {
      const pid = String(item?.productId || item?.product?._id || item?.product || "");
      const sizeName = item?.size ? String(item.size) : "";
      if (!pid || !sizeName) continue;

      const key = `${pid}:${sizeName}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const product = productMap.get(pid);
      if (!product) continue;

      const variant = (product.sizes || []).find((s) => String(s.size) === sizeName);
      if (!variant) continue;

      const remaining = Number(variant.stock) || 0;
      if (remaining <= threshold) {
        alerts.push({
          productId: pid,
          productName: product.name,
          size: sizeName,
          remaining,
        });
      }
    }

    if (!alerts.length) return;

    const outOfStock = alerts.filter((a) => a.remaining === 0);
    const title = outOfStock.length ? "Out of Stock Alert" : "Low Stock Alert";

    let body;
    if (alerts.length === 1) {
      const single = alerts[0];
      body =
        single.remaining === 0
          ? `${single.productName} (Size ${single.size}) is now out of stock.`
          : `${single.productName} (Size ${single.size}) has only ${single.remaining} left.`;
    } else {
      const preview = alerts
        .slice(0, 2)
        .map((a) => `${a.productName} (${a.size}: ${a.remaining})`)
        .join(", ");
      const extra = alerts.length > 2 ? ` +${alerts.length - 2} more` : "";
      body = `${preview}${extra}`;
    }

    await notifyAdmins({
      title,
      body,
      channelId: "admin_alerts",
      data: {
        type: outOfStock.length ? "out_of_stock" : "low_stock",
        screen: "Admin",
        tab: "products",
        productId: alerts[0].productId,
      },
    });
  } catch (err) {
    console.warn("[fcm] checkAndNotifyLowStock failed:", err?.message || err);
  }
}
