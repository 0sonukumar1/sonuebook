import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    bookKey: {
      type: String,
      required: true,
      unique: true,
      enum: ["age_3_6", "age_7_10"],
    },
    title: { type: String, required: true },
    ageRangeLabel: { type: String, required: true },
    priceInr: { type: Number, required: true, default: 99 },
    fileName: { type: String, required: true },
    fileSizeBytes: { type: Number, default: 0 },
    lastUploadedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Book", bookSchema);
