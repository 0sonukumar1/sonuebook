import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Order from "../models/Order.js";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PDF_MAP = {
  age_3_6: "age_3_6.pdf",
  age_7_10: "age_7_10.pdf",
};

function getPdfPath(bookKey) {
  const fileName = PDF_MAP[bookKey];
  if (!fileName) return null;
  return path.join(__dirname, "..", "storage", "pdfs", fileName);
}

router.post("/lookup-order", async (req, res) => {
  try {
    const { email, orderId } = req.body;
    if (!email || !orderId) {
      return res
        .status(400)
        .json({ message: "Email and Order ID are required." });
    }

    const order = await Order.findOne({
      customerEmail: email.trim().toLowerCase(),
      orderId: orderId.trim(),
    }).lean();

    if (!order || order.status !== "paid") {
      return res
        .status(404)
        .json({ message: "Paid order not found for this Email & Order ID." });
    }

    const pdfPath = getPdfPath(order.bookKey);
    if (!pdfPath || !fs.existsSync(pdfPath)) {
      return res.status(404).json({
        message:
          "PDF file is not uploaded yet. Please contact thecivilianstars@gmail.com.",
      });
    }

    res.json({
      found: true,
      orderId: order.orderId,
      paymentId: order.paymentId,
      bookKey: order.bookKey,
      amountInr: order.amountInr,
      paidAt: order.paidAt,
    });
  } catch (err) {
    console.error("lookup-order error:", err);
    res.status(500).json({ message: "Lookup failed." });
  }
});

router.get("/download/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;
    const email = (req.query.email || "").toString().trim().toLowerCase();

    if (!email) {
      return res
        .status(400)
        .json({ message: "Email query parameter is required." });
    }

    const order = await Order.findOne({ orderId, customerEmail: email });
    if (!order || order.status !== "paid") {
      return res
        .status(403)
        .json({ message: "Download not authorized for this order." });
    }

    const pdfPath = getPdfPath(order.bookKey);
    if (!pdfPath || !fs.existsSync(pdfPath)) {
      return res.status(404).json({
        message:
          "PDF file missing on server. Contact thecivilianstars@gmail.com.",
      });
    }

    order.downloadCount += 1;
    await order.save();

    const downloadName = `sonu_${order.bookKey}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${downloadName}"`,
    );
    fs.createReadStream(pdfPath).pipe(res);
  } catch (err) {
    console.error("download error:", err);
    res.status(500).json({ message: "Could not stream PDF." });
  }
});

export default router;
