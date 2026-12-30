import express from "express"
import { verifyjwt } from "../middlewares/auth.middleware.js"
import { verifyAdmin } from "../middlewares/authAdmin.middleware.js";

import {
  createAdminPaymentLink,
  createOrderPayment,
  handlePaymentFailure,
  syncAdminPaymentLink,
  syncUserPaymentLink,
  verifyPayment,
} from "../controllers/payment.controller.js";
const router = express.Router();
router.post("/create-order" ,verifyjwt , createOrderPayment );
router.post("/verify" ,verifyjwt , verifyPayment)
router.post("/failure" , verifyjwt , handlePaymentFailure)
router.post("/payment-link/:orderId/sync", verifyjwt, syncUserPaymentLink);
router.post("/admin/payment-link/:orderId", verifyjwt, verifyAdmin, createAdminPaymentLink);
router.post("/admin/payment-link/:orderId/sync", verifyjwt, verifyAdmin, syncAdminPaymentLink);

export  default router;