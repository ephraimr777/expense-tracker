import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import { ApiError } from "../utils/ApiError.js";
import { env } from "./env.js";

const isConfigured =
  Boolean(env.cloudinaryCloudName) &&
  Boolean(env.cloudinaryApiKey) &&
  Boolean(env.cloudinaryApiSecret);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, "Only JPEG, PNG, WEBP images and PDF files up to 5MB are allowed."));
    }
  },
});

export async function uploadBufferToCloudinary(file, folder = "expense-tracker") {
  if (!file) return null;
  if (!isConfigured) {
    // Fallback to safe data URI preview only for small images in local dev when Cloudinary keys are absent
    if (file.mimetype.startsWith("image/") && file.size <= 512 * 1024) {
      const base64 = file.buffer.toString("base64");
      return `data:${file.mimetype};base64,${base64}`;
    }
    return null;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto" },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result.secure_url);
      }
    );
    stream.end(file.buffer);
  });
}
