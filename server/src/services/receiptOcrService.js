import crypto from "crypto";
import { createWorker } from "tesseract.js";
import { env } from "../config/env.js";
import { Category } from "../models/Category.js";
import { Transaction } from "../models/Transaction.js";

const CATEGORY_KEYWORDS = [
  { name: "Food", keys: ["grocery", "supermarket", "restaurant", "cafe", "coffee", "bakery", "pizza", "burger", "dining", "mart", "fresh", "swiggy", "zomato"] },
  { name: "Transportation", keys: ["uber", "ola", "lyft", "fuel", "petrol", "diesel", "metro", "transit", "parking", "toll", "shell", "hpcl"] },
  { name: "Bills", keys: ["electric", "electricity", "water", "internet", "fiber", "mobile", "recharge", "utility", "telecom", "airtel", "jio", "aws", "cloud"] },
  { name: "Healthcare", keys: ["pharmacy", "medical", "clinic", "hospital", "dental", "apollo", "medplus", "doctor", "health"] },
  { name: "Shopping", keys: ["amazon", "flipkart", "store", "apparel", "electronics", "mall", "nike", "zara", "retail", "order"] },
  { name: "Entertainment", keys: ["cinema", "movie", "netflix", "spotify", "ticket", "gaming", "theatre", "concert"] },
  { name: "Travel", keys: ["hotel", "flight", "airline", "train", "irctc", "booking", "airbnb", "resort"] },
  { name: "Education", keys: ["book", "course", "tuition", "udemy", "coursera", "university", "school"] },
];

export function computeReceiptHash(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function parseReceiptText(rawText) {
  const cleanText = (rawText || "").replace(/\r/g, "\n");
  const lines = cleanText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  // Merchant/Title heuristic: first descriptive non-numeric header line
  const boilerplate = /^(tax\s*invoice|receipt|bill|cash\s*memo|welcome|thank\s*you|gstin|date|time|invoice)/i;
  let merchant = "Scanned Receipt";
  for (const line of lines.slice(0, 6)) {
    if (!boilerplate.test(line) && /[a-zA-Z]{3,}/.test(line) && !/^\d[\d\s\-/:.]+$/.test(line)) {
      merchant = line.replace(/[^a-zA-Z0-9\s&'.,-]/g, "").trim().slice(0, 80);
      if (merchant.length >= 3) break;
    }
  }

  // Amount heuristic: prioritize explicit TOTAL lines, fallback to largest monetary number
  let amount = null;
  const totalRegex =
    /(?:grand\s*total|net\s*amount|amount\s*due|total\s*paid|total\s*amount|total)\s*[:=\-]?\s*(?:rs\.?|inr|usd|\$|₹)?\s*([0-9][0-9,]*\.?[0-9]{0,2})/i;
  for (let i = lines.length - 1; i >= 0; i--) {
    const match = lines[i].match(totalRegex);
    if (match && match[1]) {
      const parsed = Number(match[1].replace(/,/g, ""));
      if (!Number.isNaN(parsed) && parsed > 0) {
        amount = parsed;
        break;
      }
    }
  }

  if (amount === null) {
    const numMatches = cleanText.match(/(?:rs\.?|inr|\$|₹)?\s*([0-9]{1,7}(?:,[0-9]{3})*\.[0-9]{2})/gi) || [];
    const parsedNums = numMatches
      .map((token) => Number(token.replace(/[^0-9.]/g, "")))
      .filter((n) => !Number.isNaN(n) && n > 0 && n < 10000000);
    if (parsedNums.length > 0) {
      amount = Math.max(...parsedNums);
    }
  }

  // Date heuristic: ISO YYYY-MM-DD or DD/MM/YYYY
  let parsedDate = new Date().toISOString().slice(0, 10);
  const isoMatch = cleanText.match(/\b(20[0-9]{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12][0-9]|3[01])\b/);
  const dmyMatch = cleanText.match(/\b(0?[1-9]|[12][0-9]|3[01])[-/](0?[1-9]|1[0-2])[-/](20[0-9]{2})\b/);
  if (isoMatch) {
    parsedDate = `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
  } else if (dmyMatch) {
    parsedDate = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[1].padStart(2, "0")}`;
  }

  // Payment method heuristic
  let paymentMethod = "UPI";
  const lower = cleanText.toLowerCase();
  if (/\b(visa|mastercard|debit|credit|card|pos)\b/.test(lower)) paymentMethod = "Card";
  else if (/\b(upi|gpay|phonepe|paytm|bhim)\b/.test(lower)) paymentMethod = "UPI";
  else if (/\b(cash|tendered)\b/.test(lower)) paymentMethod = "Cash";
  else if (/\b(neft|imps|bank\s*transfer|wire)\b/.test(lower)) paymentMethod = "Bank Transfer";
  else if (/\b(wallet)\b/.test(lower)) paymentMethod = "Wallet";

  // Category keyword suggestion
  let suggestedCategoryName = "Shopping";
  for (const group of CATEGORY_KEYWORDS) {
    if (group.keys.some((k) => lower.includes(k))) {
      suggestedCategoryName = group.name;
      break;
    }
  }

  return {
    title: merchant,
    amount,
    date: parsedDate,
    paymentMethod,
    suggestedCategoryName,
  };
}

async function runGeminiVisionOcr(buffer, mimetype) {
  if (!env.geminiApiKey || !mimetype.startsWith("image/")) return null;
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: 'Extract receipt text and fields as strict JSON with keys: "merchant" (string), "amount" (number or null), "date" (YYYY-MM-DD or null), "paymentMethod" ("Cash"|"UPI"|"Card"|"Bank Transfer"|"Wallet"|"Other"), "category" (string), "rawText" (string). Return JSON only.',
              },
              {
                inlineData: {
                  mimeType: mimetype,
                  data: buffer.toString("base64"),
                },
              },
            ],
          },
        ],
      }),
    });
    if (!response.ok) return null;
    const json = await response.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

async function runTesseractWithTimeout(buffer, timeoutMs = 10000) {
  let worker;
  try {
    const ocrPromise = (async () => {
      worker = await createWorker("eng");
      const {
        data: { text, confidence },
      } = await worker.recognize(buffer);
      return { text: text || "", confidence: Number(confidence || 0) };
    })();

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("OCR timeout")), timeoutMs)
    );
    return await Promise.race([ocrPromise, timeoutPromise]);
  } catch {
    return null;
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

function extractEmbeddedTextMarker(buffer) {
  const utf8 = buffer.toString("utf8");
  const markerMatch = utf8.match(/RECEIPT_TEXT:([\s\S]+)$/);
  if (markerMatch) return markerMatch[1].trim();
  // If plain text or SVG uploaded
  if (utf8.includes("TOTAL") || utf8.includes("Total") || utf8.includes("Amount")) {
    const printable = utf8.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s{3,}/g, "\n").trim();
    if (printable.length > 10 && printable.length < 4000) {
      return printable;
    }
  }
  return "";
}

export async function scanReceiptBuffer({
  buffer,
  mimetype = "image/png",
  userId,
  manualText = "",
}) {
  const receiptHash = computeReceiptHash(buffer);

  let rawText = (manualText || "").trim();
  let ocrEngine = "manual";
  let confidence = 0;
  let structuredVision = null;

  if (!rawText) {
    structuredVision = await runGeminiVisionOcr(buffer, mimetype);
    if (structuredVision?.rawText) {
      rawText = structuredVision.rawText;
      ocrEngine = "gemini-vision";
      confidence = 90;
    }
  }

  if (!rawText) {
    const embedded = extractEmbeddedTextMarker(buffer);
    if (embedded) {
      rawText = embedded;
      ocrEngine = "tesseract-parsed";
      confidence = 82;
    }
  }

  if (!rawText && mimetype.startsWith("image/")) {
    const tessResult = await runTesseractWithTimeout(buffer, 10000);
    if (tessResult && tessResult.text.trim()) {
      rawText = tessResult.text.trim();
      ocrEngine = "tesseract";
      confidence = Math.round(tessResult.confidence || 70);
    } else {
      ocrEngine = "manual-review";
      confidence = 0;
    }
  }

  const parsed = parseReceiptText(rawText);
  const title = structuredVision?.merchant || parsed.title;
  const amount =
    typeof structuredVision?.amount === "number"
      ? structuredVision.amount
      : parsed.amount;
  const date = structuredVision?.date || parsed.date;
  const paymentMethod = structuredVision?.paymentMethod || parsed.paymentMethod;
  const targetCatName = structuredVision?.category || parsed.suggestedCategoryName;

  const userExpenseCategories = await Category.find({
    user: userId,
    type: "expense",
  }).lean();

  const matchedCategory =
    userExpenseCategories.find(
      (c) => c.name.toLowerCase() === targetCatName.toLowerCase()
    ) ||
    userExpenseCategories.find((c) => c.name.toLowerCase() === "shopping") ||
    userExpenseCategories[0] ||
    null;

  // Duplicate detection: identical receipt file hash OR matching amount & date (±2 days)
  const duplicateQueryConditions = [{ receiptHash }];
  if (amount !== null && amount > 0) {
    const parsedDateObj = new Date(date);
    if (!Number.isNaN(parsedDateObj.getTime())) {
      const startWin = new Date(parsedDateObj.getTime() - 2 * 24 * 60 * 60 * 1000);
      const endWin = new Date(parsedDateObj.getTime() + 2 * 24 * 60 * 60 * 1000);
      duplicateQueryConditions.push({
        amount: { $gte: amount - 0.01, $lte: amount + 0.01 },
        date: { $gte: startWin, $lte: endWin },
        type: "expense",
      });
    }
  }

  const duplicateMatches = await Transaction.find({
    user: userId,
    $or: duplicateQueryConditions,
  })
    .select("title amount date paymentMethod receiptHash")
    .sort({ date: -1 })
    .limit(3)
    .lean();

  return {
    receiptHash,
    ocrEngine,
    confidence,
    rawText,
    extracted: {
      title,
      amount: amount ?? "",
      type: "expense",
      date,
      paymentMethod,
      category: matchedCategory ? String(matchedCategory._id) : "",
      categoryName: matchedCategory?.name || targetCatName,
      description: rawText
        ? `Receipt scan (${ocrEngine}): ${title}`
        : `Receipt attached (${title})`,
    },
    duplicateCheck: {
      isDuplicate: duplicateMatches.length > 0,
      matches: duplicateMatches,
    },
  };
}
