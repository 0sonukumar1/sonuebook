import express from "express";
import Book from "../models/Book.js";

const router = express.Router();

const DEFAULT_BOOKS = [
  {
    bookKey: "age_3_6",
    title: "सोनू ईबुक — 3–6 साल",
    ageRangeLabel: "3–6 साल",
    priceInr: 99,
    fileName: "age_3_6.pdf",
  },
  {
    bookKey: "age_7_10",
    title: "सोनू ईबुक — 7–10 साल",
    ageRangeLabel: "7–10 साल",
    priceInr: 99,
    fileName: "age_7_10.pdf",
  },
];

export async function ensureDefaultBooks() {
  for (const item of DEFAULT_BOOKS) {
    await Book.updateOne(
      { bookKey: item.bookKey },
      { $setOnInsert: item },
      { upsert: true },
    );
  }
}

router.get("/", async (req, res) => {
  try {
    await ensureDefaultBooks();
    const books = await Book.find({}).sort({ bookKey: 1 }).lean();
    res.json({ books });
  } catch (err) {
    console.error("GET /api/books error:", err);
    res.status(500).json({ message: "Failed to load books." });
  }
});

export default router;
