import mongoose from "mongoose";
import { Bundle } from "../models/bundle.model.js";
import { Product } from "../models/Product.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const validateAndNormalizeBundleItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ApiError(400, "At least one product item is required");
  }

  const normalized = [];
  const seenKeys = new Set();

  for (const item of rawItems) {
    const productId = item?.product?._id || item?.product;
    const size = String(item?.size || "").trim();
    const quantity = Number(item?.quantity ?? 1);

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      throw new ApiError(400, "Each bundle item must reference a valid product");
    }
    if (!size) {
      throw new ApiError(400, "Each bundle item must specify a size or option");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new ApiError(400, "Each bundle item quantity must be a positive integer");
    }

    const dedupeKey = `${productId}:${size}`;
    if (seenKeys.has(dedupeKey)) {
      throw new ApiError(400, `Duplicate item (${size}) in bundle`);
    }
    seenKeys.add(dedupeKey);

    const product = await Product.findById(productId).select("name sizes");
    if (!product) {
      throw new ApiError(404, `Product not found: ${productId}`);
    }

    const sizeExists = product.sizes?.some((s) => s.size === size);
    if (!sizeExists) {
      throw new ApiError(400, `"${size}" is not a valid option for ${product.name}`);
    }

    normalized.push({ product: product._id, size, quantity });
  }

  return normalized;
};

const populateBundle = (query) =>
  query.populate("items.product", "name category sizes images isAvailable");

const getAllBundles = asyncHandler(async (_req, res) => {
  const bundles = await populateBundle(Bundle.find().sort({ createdAt: -1 })).lean();
  return res
    .status(200)
    .json(new ApiResponse(200, bundles, "Bundles fetched successfully"));
});

const createBundle = asyncHandler(async (req, res) => {
  const { name, description, items, isActive } = req.body;
  const trimmedName = String(name || "").trim();
  if (!trimmedName) {
    throw new ApiError(400, "Bundle name is required");
  }

  const normalizedItems = await validateAndNormalizeBundleItems(items);

  const created = await Bundle.create({
    name: trimmedName,
    description: String(description || "").trim(),
    items: normalizedItems,
    isActive: isActive === undefined ? true : Boolean(isActive),
    createdBy: req.user?._id || null,
  });

  const populated = await populateBundle(Bundle.findById(created._id)).lean();
  return res
    .status(201)
    .json(new ApiResponse(201, populated, "Bundle created successfully"));
});

const updateBundle = asyncHandler(async (req, res) => {
  const { bundleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(bundleId)) {
    throw new ApiError(400, "Invalid bundleId");
  }

  const bundle = await Bundle.findById(bundleId);
  if (!bundle) {
    throw new ApiError(404, "Bundle not found");
  }

  const { name, description, items, isActive } = req.body;
  if (name !== undefined) {
    const trimmedName = String(name).trim();
    if (!trimmedName) throw new ApiError(400, "Bundle name cannot be empty");
    bundle.name = trimmedName;
  }
  if (description !== undefined) {
    bundle.description = String(description).trim();
  }
  if (items !== undefined) {
    bundle.items = await validateAndNormalizeBundleItems(items);
  }
  if (isActive !== undefined) {
    bundle.isActive = Boolean(isActive);
  }

  await bundle.save();
  const populated = await populateBundle(Bundle.findById(bundle._id)).lean();
  return res
    .status(200)
    .json(new ApiResponse(200, populated, "Bundle updated successfully"));
});

const deleteBundle = asyncHandler(async (req, res) => {
  const { bundleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(bundleId)) {
    throw new ApiError(400, "Invalid bundleId");
  }

  const deleted = await Bundle.findByIdAndDelete(bundleId);
  if (!deleted) {
    throw new ApiError(404, "Bundle not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { _id: bundleId }, "Bundle deleted successfully"));
});

export { getAllBundles, createBundle, updateBundle, deleteBundle };
