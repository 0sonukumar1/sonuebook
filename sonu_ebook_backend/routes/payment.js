import express from "express";
import crypto from "crypto";
import Razorpay from "razorpay";
import Book from "../models/Book.js";
import Order from "../models/Order.js";

const router = express.Router();

function getRazorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    throw new Error("Razorpay keys are missing in environment variables.");
  }
  return new Razorpay({ key_id, key_secret });
}

router.post("/create-order", async (req, res) => {
  try {
    const { bookKey, customerName, customerEmail } = req.body;

    if (!["age_3_6", "age_7_10"].includes(bookKey)) {
      return res.status(400).json({ message: "Invalid book category." });
    }
    if (!customerName || !customerName.trim()) {
      return res.status(400).json({ message: "Name is required." });
    }
    if (!customerEmail || !customerEmail.includes("@")) {
      return res.status(400).json({ message: "Valid email is required." });
    }

    const book = await Book.findOne({ bookKey }).lean();
    const amountInr = book ? book.priceInr : 99;
    const razorpay = getRazorpayClient();

    const rzOrder = await razorpay.orders.create({
      amount: amountInr * 100,
      currency: "INR",
      receipt: `sonu_${Date.now()}`,
      notes: { bookKey, customerEmail: customerEmail.trim().toLowerCase() },
    });

    await Order.create({
      orderId: rzOrder.id,
      bookKey,
      amountInr,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      status: "created",
    });

    res.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: rzOrder.id,
      amount: rzOrder.amount,
      currency: rzOrder.currency,
      bookTitle: book ? book.title : `Sonu eBook (${bookKey})`,
    });
  } catch (err) {
    console.error("create-order error:", err);
    res.status(500).json({ message: "Could not create Razorpay order." });
  }
});

router.post("/verify-payment", async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;
    if (!orderId || !paymentId || !signature) {
      return res
        .status(400)
        .json({ message: "Missing payment verification fields." });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, "utf8"),
      Buffer.from(signature, "utf8"),
    );

    if (!isValid) {
      await Order.updateOne({ orderId }, { $set: { status: "failed" } });
      return res
        .status(400)
        .json({ message: "Payment signature verification failed." });
    }

    const order = await Order.findOneAndUpdate(
      { orderId },
      {
        $set: {
          paymentId,
          signature,
          status: "paid",
          paidAt: new Date(),
        },
      },
      { new: true },
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    res.json({
      verified: true,
      orderId: order.orderId,
      paymentId: order.paymentId,
      bookKey: order.bookKey,
      customerEmail: order.customerEmail,
    });
  } catch (err) {
    console.error("verify-payment error:", err);
    res.status(500).json({ message: "Payment verification failed." });
  }
});

export default router;
