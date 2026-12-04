const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");
const FileType = require("file-type");

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});

async function validateAndSaveImage(req, res, next) {
  if (!req.file) {
    return next();
  }

  try {
    const detectedType = await FileType.fromBuffer(req.file.buffer);

    if (!detectedType || !ALLOWED_TYPES.has(detectedType.mime)) {
      return res.status(400).json({
        message: "Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.",
      });
    }

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const safeFilename = `${uniqueSuffix}.${detectedType.ext}`;
    const uploadsDir = path.join(process.cwd(), "uploads");

    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, safeFilename), req.file.buffer);

    req.file.filename = safeFilename;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { upload, validateAndSaveImage };

