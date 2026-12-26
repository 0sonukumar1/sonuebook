import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import booksRouter, { ensureDefaultBooks } from "./routes/books.js";
import paymentRouter from "./routes/payment.js";
import downloadRouter from "./routes/download.js";
import adminRouter from "./routes/admin.js";

const app = express();
const PORT = process.env.PORT || 5000;
//
const keyId = process.env.RAZORPAY_KEY_ID || "";
const mode = keyId.startsWith("rzp_live_")
  ? "LIVE"
  : keyId.startsWith("rzp_test_")
    ? "TEST"
    : "UNKNOWN";
console.log("Razorpay mode:", mode);
//
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
  }),
);

app.use(express.json());
app.get("/", (req, res) => {
  res.json({ service: "sonu_ebook_backend", health: "/health" });
});
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "sonu_ebook_backend" });
});

app.use("/api/books", booksRouter);
app.use("/api", paymentRouter);
app.use("/api", downloadRouter);
app.use("/api/admin", adminRouter);

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(400).json({ message: err.message || "Request error." });
});

async function start() {
  await connectDB();
  await ensureDefaultBooks();
  app.listen(PORT, () => {
    console.log(`sonu_ebook_backend running on port http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
