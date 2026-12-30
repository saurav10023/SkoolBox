import express from 'express';
import cookieParser from 'cookie-parser';
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import { apiLimiter } from "./middlewares/rateLimiting.middleware.js";

const app = express();

// Trust first reverse proxy hop so rate limiting and IP logs see the client IP
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
    })
);
app.use(compression());

app.use(cors({
    origin : process.env.CORS_ORIGIN,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use( (express.json( {limit:"16kb"} )))
app.use(express.urlencoded({extended:true , limit:"16kb"}))
app.use(express.static("public"))
app.use(cookieParser())  // use cookie in ueer controller   or anywhere

// Strip MongoDB operator ($...) and dot-notation keys safely for Express 5 (req.query is getter-only)
const sanitizeObject = (value) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
        for (const item of value) sanitizeObject(item);
        return;
    }
    for (const key of Object.keys(value)) {
        if (key.startsWith("$") || key.includes(".")) {
            delete value[key];
            continue;
        }
        sanitizeObject(value[key]);
    }
};

app.use((req, _res, next) => {
    sanitizeObject(req.body);
    sanitizeObject(req.params);
    sanitizeObject(req.query);
    next();
});

app.use("/api/v1", apiLimiter);


// routes 


import userRouter from "./routes/user.routes.js";
import productRouter from "./routes/product.routes.js";
import cartRouter from "./routes/cart.routes.js";
import orderRouter from "./routes/order.routes.js";
import paymentRouter from "./routes/payment.routes.js";
import adminrouter from "./routes/admin.routes.js";
import analyticsRouter from "./routes/analytics.routes.js"
import bundleRouter from "./routes/bundle.routes.js";
app.use("/api/v1/users", userRouter);
app.use("/api/v1/admin/analytics", analyticsRouter)
app.use("/api/v1/products", productRouter);
app.use("/api/v1/cart", cartRouter);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1/payment", paymentRouter);
app.use("/api/v1/bundles", bundleRouter);
app.use("/api/v1/admin",adminrouter);
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: err.errors || []
  });
});


export {app}
