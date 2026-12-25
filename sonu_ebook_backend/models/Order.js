import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    paymentId: { type: String, default: null },
    signature: { type: String, default: null },
    bookKey: {
      type: String,
      required: true,
      enum: ["age_3_6", "age_7_10"],
    },
    amountInr: { type: Number, required: true, default: 99 },
    customerName: { type: String, required: true, trim: true },
    customerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ["created", "paid", "failed"],
      default: "created",
    },
    downloadCount: { type: Number, default: 0 },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Order", orderSchema);
