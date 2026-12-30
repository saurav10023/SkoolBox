import express from "express";
import {
  createBundle,
  deleteBundle,
  getAllBundles,
  updateBundle,
} from "../controllers/bundle.controller.js";
import { verifyjwt } from "../middlewares/auth.middleware.js";
import { verifyAdmin } from "../middlewares/authAdmin.middleware.js";

const router = express.Router();

router.use(verifyjwt, verifyAdmin);

router.get("/", getAllBundles);
router.post("/", createBundle);
router.patch("/:bundleId", updateBundle);
router.delete("/:bundleId", deleteBundle);

export default router;
