import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const keyByIpAndAccount = (req) => {
  const ipKey = ipKeyGenerator(req.ip || "127.0.0.1");
  const rawAccount =
    req.body?.loginId ||
    req.body?.mobileNumber ||
    req.body?.email ||
    req.firebaseUser?.mobileNumber ||
    req.firebaseUser?.uid;

  if (!rawAccount) return ipKey;
  const accountKey = String(rawAccount).trim().toLowerCase().slice(0, 64);
  return `${ipKey}:${accountKey}`;
};

const makeLimiter = ({ windowMs, max, message, skipSuccessfulRequests = false, keyGenerator }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    ...(keyGenerator ? { keyGenerator } : {}),
    message: {
      success: false,
      message,
    },
  });

export const smsWebhookLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many webhook requests",
});

// Generous baseline across shared school/town Wi-Fi and carrier NAT IPs
export const apiLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  message: "Too many requests from this network, please try again shortly",
});

// Keyed per IP + loginId and ignores successful logins so shared Wi-Fi users don't block each other
export const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  skipSuccessfulRequests: true,
  keyGenerator: keyByIpAndAccount,
  message: "Too many failed login attempts for this account, please try again after 15 minutes",
});

// High shared-IP allowance for OTP sign-ups/resets on school Wi-Fi; skips successful verifications
export const otpAuthLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 80,
  skipSuccessfulRequests: true,
  keyGenerator: keyByIpAndAccount,
  message: "Too many verification attempts, please wait 15 minutes",
});

// Limiter on public product search/filter queries
export const searchLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 180,
  message: "Too many search requests, please slow down",
});
