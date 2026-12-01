import { NextResponse } from "next/server";
import { z } from "zod";
import { listCategories, listExploreListings } from "@/lib/data-store";
import { parseNaturalLanguageSearch } from "@/lib/ai/smart-search";
import { formatListingPrice } from "@/lib/utils";

const assistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(600),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsedBody = assistantRequestSchema.safeParse(json);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Please enter a valid question for StackMate AI." },
        { status: 400 }
      );
    }

    const message = parsedBody.data.message;
    const lower = message.toLowerCase();

    // 1. Check educational / marketplace help intents
    if (
      /\b(six|6|exchange\s+options|modes|how\s+does|how\s+to\s+use|explain)\b/.test(
        lower
      ) &&
      !/\b(multimeter|calculator|arduino|book|kit|drafter|keyboard)\b/.test(lower)
    ) {
      return NextResponse.json({
        reply:
          "Student Stack supports 6 peer-to-peer exchange modes:\n• **Sell / Buy**: Permanent handover of pre-owned gear or posting what you need.\n• **Rent**: Affordable short-term weekly/monthly use for projects & exams.\n• **Borrow**: Free temporary lending with an agreed return date.\n• **Exchange / Swap**: Trade items directly with zero money spent.\n• **Donate**: Free handover to keep usable gear out of waste.",
        suggestedCategories: [],
        listings: [],
      });
    }

    // 2. Parse natural language search + query real database
    const smart = parseNaturalLanguageSearch(message);
    const categories = await listCategories(false);

    // Extract key resource nouns for fallback search
    const resourceTokens = smart.cleanQuery
      .split(/\s+/)
      .map((w) => w.replace(/[^a-z0-9-]/gi, ""))
      .filter((w) => w.length >= 3 && !["need", "want", "find", "looking", "item", "lab", "only"].includes(w.toLowerCase()));

    const searchTerm = resourceTokens.join(" ") || smart.cleanQuery;

    // For short-term requests ("two weeks", "lab", "borrow"), prioritize BORROW & RENT
    const isShortTerm =
      /\b(two\s+weeks|weeks|week|days|short\s*term|temporary|borrow|rent|lab)\b/.test(
        lower
      );

    let { listings } = await listExploreListings({
      q: searchTerm || undefined,
      exchange_type: smart.exchange_type,
      category: smart.category,
      maxPrice: smart.maxPrice,
      pageSize: 6,
    });

    // If strict borrow-only returned 0 on a short-term query, also check RENT + general matches
    if (listings.length === 0 && isShortTerm && searchTerm) {
      const rentTry = await listExploreListings({
        q: searchTerm,
        exchange_type: "RENT",
        pageSize: 4,
      });
      listings = rentTry.listings;
    }

    if (listings.length === 0 && searchTerm) {
      const broadTry = await listExploreListings({
        q: resourceTokens[0] || searchTerm,
        pageSize: 4,
      });
      listings = broadTry.listings;
    }

    // Suggest matching categories
    const suggestedCategories = categories
      .filter((c) => {
        const hay = `${c.name} ${c.description ?? ""}`.toLowerCase();
        return (
          resourceTokens.some((t) => hay.includes(t.toLowerCase())) ||
          smart.category === c.slug
        );
      })
      .slice(0, 3)
      .map((c) => ({ name: c.name, slug: c.slug }));

    let reply = "";
    if (listings.length > 0) {
      const top = listings[0];
      const topPrice = formatListingPrice(top);
      reply = isShortTerm
        ? `For short-term campus use, **borrowing or renting** saves money and avoids duplicate purchases! I found **${listings.length} live listing${listings.length > 1 ? "s" : ""}** matching your request (top match: **${top.title}** · ${topPrice} at ${top.preferred_location}).`
        : `I found **${listings.length} live campus listing${listings.length > 1 ? "s" : ""}** in the Student Stack database matching your request${smart.detectedTags.length > 0 ? ` (${smart.detectedTags.join(", ")})` : ""}.`;
    } else {
      reply =
        "I couldn't find an exact live match right now. Try browsing the suggested categories below, lowering filter constraints, or posting a **Looking to Buy** listing so peers with unused gear can reach out!";
    }

    // Optional enhancement if GEMINI_API_KEY is configured on server
    if (process.env.GEMINI_API_KEY && listings.length > 0) {
      try {
        const summaryItems = listings
          .slice(0, 3)
          .map(
            (l) =>
              `- ${l.title} (${l.exchange_type}, ${formatListingPrice(l)}, ${l.condition}, meetup: ${l.preferred_location})`
          )
          .join("\n");
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are StackMate AI for Student Stack (RVCE campus resource exchange). Be concise (2-3 sentences), helpful, and encourage reuse/borrowing/renting. Only reference these verified database listings:\n${summaryItems}\nUser asked: ${message}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (aiRes.ok) {
          const aiJson = (await aiRes.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const text = aiJson.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) reply = text.trim();
        }
      } catch {
        // Gracefully fall back to structured local reply
      }
    }

    return NextResponse.json({
      reply,
      detectedTags: smart.detectedTags,
      suggestedCategories,
      listings: listings.slice(0, 4).map((l) => ({
        id: l.id,
        title: l.title,
        exchange_type: l.exchange_type,
        priceLabel: formatListingPrice(l),
        condition: l.condition,
        location: l.preferred_location,
        category: l.category?.name ?? "Academic Resource",
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "StackMate AI encountered an unexpected error." },
      { status: 500 }
    );
  }
}
