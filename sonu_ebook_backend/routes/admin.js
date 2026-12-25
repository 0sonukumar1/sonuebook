import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import adminAuth from "../middleware/admin_auth.js";
import Book from "../models/Book.js";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storageDir = path.join(__dirname, "..", "storage", "pdfs");
fs.mkdirSync(storageDir, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return cb(new Error("Only PDF files are allowed."));
    }
    cb(null, true);
  },
});

async function saveBookPdf(bookKey, file) {
  const fileName = `${bookKey}.pdf`;
  const targetPath = path.join(storageDir, fileName);
  await fs.promises.writeFile(targetPath, file.buffer);

  await Book.updateOne(
    { bookKey },
    {
      $set: {
        fileName,
        fileSizeBytes: file.size,
        lastUploadedAt: new Date(),
      },
    },
    { upsert: true },
  );

  return { bookKey, fileName, sizeBytes: file.size };
}

router.post(
  "/upload-pdf",
  adminAuth,
  upload.fields([
    { name: "age_3_6", maxCount: 1 },
    { name: "age_7_10", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const files = req.files || {};
      const f36 = files.age_3_6 && files.age_3_6[0];
      const f710 = files.age_7_10 && files.age_7_10[0];

      if (!f36 && !f710) {
        return res
          .status(400)
          .json({ message: "Select at least one PDF (age_3_6 or age_7_10)." });
      }

      const uploaded = [];
      if (f36) uploaded.push(await saveBookPdf("age_3_6", f36));
      if (f710) uploaded.push(await saveBookPdf("age_7_10", f710));

      res.json({
        success: true,
        message: "PDF uploaded successfully.",
        uploaded,
      });
    } catch (err) {
      console.error("upload-pdf error:", err);
      res.status(400).json({ message: err.message || "PDF upload failed." });
    }
  },
);

export default router;
