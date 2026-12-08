import multer from "multer";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ApiError } from "../utils/ApiError.js";

const TEMP_DIR = "./public/temp";

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        fs.mkdirSync(TEMP_DIR, { recursive: true });
        cb(null, TEMP_DIR);
    },
    filename: function (req, file, cb) {
        const safeName = path
            .basename(file.originalname || "upload")
            .replace(/[^a-zA-Z0-9._-]/g, "_");
        cb(null, `${Date.now()}-${crypto.randomUUID()}-${safeName}`);
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(new ApiError(400, "Only image files are allowed"), false);
    }
};

export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB per file
    }
});