import type { ExchangeType } from "@/lib/utils";

export interface ParsedSmartSearch {
  rawQuery: string;
  cleanQuery: string;
  exchange_type?: ExchangeType;
  category?: string;
  maxPrice?: number;
  minPrice?: number;
  detectedTags: string[];
}

const CATEGORY_HINTS: Array<{ keywords: string[]; slug: string; label: string }> = [
  { keywords: ["calculator", "fx-991", "casio"], slug: "calculators", label: "Calculators" },
  { keywords: ["textbook", "book", "notes", "manual", "guide"], slug: "books-and-notes", label: "Books & Notes" },
  { keywords: ["multimeter", "caliper", "lab coat", "oscilloscope"], slug: "lab-equipment", label: "Lab Equipment" },
  { keywords: ["arduino", "raspberry", "esp32", "project kit", "iot"], slug: "project-kits", label: "Project Kits" },
  { keywords: ["drafter", "drawing", "tool"], slug: "engineering-tools", label: "Engineering Tools" },
  { keywords: ["sensor", "breadboard", "jumper", "resistor", "oled"], slug: "electronic-components", label: "Electronic Components" },
  { keywords: ["keyboard", "coding", "programming"], slug: "programming-and-development", label: "Programming & Dev" },
  { keywords: ["laptop", "mouse", "charger", "stand", "ssd"], slug: "computer-accessories", label: "Computer Accessories" },
];

const STOP_PHRASES = [
  /\b(under|below|less than|within|max)\s*₹?\s*\d+\b/gi,
  /\b(above|over|more than|min)\s*₹?\s*\d+\b/gi,
  /\b(available\s+for\s+borrowing|for\s+borrowing|to\s+borrow|borrowing|borrow)\b/gi,
  /\b(available\s+for\s+rent|for\s+rent|to\s+rent|renting|rent)\b/gi,
  /\b(for\s+sale|to\s+buy|second-hand|second\s+hand|used|pre-owned|cheap|affordable)\b/gi,
  /\b(free\s+to\s+take|donate|donation|giveaway|free)\b/gi,
  /\b(for\s+exchange|exchange|swap|trade)\b/gi,
  /\b(i\s+need\s+a|i\s+need|looking\s+for|find\s+me|need\s+for|only\s+need\s+it\s+for|weeks?|months?|days?|engineering)\b/gi,
];

export function parseNaturalLanguageSearch(input: string): ParsedSmartSearch {
  const rawQuery = input.trim();
  const lower = rawQuery.toLowerCase();
  const detectedTags: string[] = [];

  let exchange_type: ExchangeType | undefined;
  let category: string | undefined;
  let maxPrice: number | undefined;
  let minPrice: number | undefined;

  // Price cap extraction (e.g., "under ₹500", "below 400")
  const maxMatch = lower.match(/(?:under|below|less than|within|max)\s*₹?\s*(\d+)/);
  if (maxMatch) {
    maxPrice = Number(maxMatch[1]);
    detectedTags.push(`Max ₹${maxPrice}`);
  }

  const minMatch = lower.match(/(?:above|over|more than|min)\s*₹?\s*(\d+)/);
  if (minMatch) {
    minPrice = Number(minMatch[1]);
    detectedTags.push(`Min ₹${minPrice}`);
  }

  // Exchange mode extraction
  if (/\b(borrow|borrowing|lend|two weeks|1 week|few days)\b/.test(lower)) {
    exchange_type = "BORROW";
    detectedTags.push("Mode: Borrow");
  } else if (/\b(rent|renting|rental|per week|per month|semester)\b/.test(lower)) {
    exchange_type = "RENT";
    detectedTags.push("Mode: Rent");
  } else if (/\b(donate|donation|free|giveaway)\b/.test(lower)) {
    exchange_type = "DONATE";
    detectedTags.push("Mode: Donate (Free)");
  } else if (/\b(swap|exchange|trade)\b/.test(lower)) {
    exchange_type = "EXCHANGE";
    detectedTags.push("Mode: Exchange");
  }

  // Category detection when natural language specifies a broad noun
  const matchedCat = CATEGORY_HINTS.find((hint) =>
    hint.keywords.some((kw) => lower.includes(kw))
  );
  if (matchedCat && /\b(second-hand|second hand|engineering|all|any)\b/.test(lower)) {
    category = matchedCat.slug;
    detectedTags.push(`Category: ${matchedCat.label}`);
  }

  let cleaned = rawQuery;
  for (const pattern of STOP_PHRASES) {
    cleaned = cleaned.replace(pattern, " ");
  }
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  // If cleaning stripped generic words like "textbooks" and we matched category, search cleanly
  if (cleaned === "textbooks" || cleaned === "books") {
    cleaned = "";
    if (matchedCat) {
      category = matchedCat.slug;
      if (!detectedTags.some((t) => t.startsWith("Category:"))) {
        detectedTags.push(`Category: ${matchedCat.label}`);
      }
    }
  }

  return {
    rawQuery,
    cleanQuery: cleaned,
    exchange_type,
    category,
    maxPrice,
    minPrice,
    detectedTags,
  };
}
