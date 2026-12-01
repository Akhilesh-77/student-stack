import { NextResponse } from "next/server";
import { z } from "zod";
import { EXCHANGE_TYPE_META, type ExchangeType } from "@/lib/utils";

const describeSchema = z.object({
  title: z.string().trim().min(2).max(140),
  condition: z.string().trim().default("Like New"),
  categoryName: z.string().trim().default("Academic Resource"),
  exchangeType: z.string().trim().default("SELL"),
  department: z.string().trim().optional().default(""),
  preferredLocation: z.string().trim().optional().default(""),
});

function buildStructuredDescription(input: z.infer<typeof describeSchema>): string {
  const mode = (input.exchangeType as ExchangeType) in EXCHANGE_TYPE_META
    ? EXCHANGE_TYPE_META[input.exchangeType as ExchangeType].label
    : input.exchangeType;
  const deptTag = input.department ? ` especially useful for ${input.department} coursework and labs` : "";
  const locationLine = input.preferredLocation
    ? `Preferred campus handover spot: ${input.preferredLocation}.`
    : "Available for quick, verified student handover right on the RVCE campus.";

  let modeGuidance = "Message in-app to inspect and finalize pickup.";
  if (input.exchangeType === "BORROW") {
    modeGuidance =
      "Available to borrow free of charge for short-term labs, internals, or project sprints — just agree on a return date.";
  } else if (input.exchangeType === "RENT") {
    modeGuidance =
      "Available for flexible short-term or semester rental so you don't have to buy brand new.";
  } else if (input.exchangeType === "DONATE") {
    modeGuidance =
      "Passing this along for free to keep useful academic resources circulating and reduce campus waste.";
  } else if (input.exchangeType === "EXCHANGE") {
    modeGuidance =
      "Open to a fair direct swap with another student for useful study or lab gear.";
  } else if (input.exchangeType === "BUY") {
    modeGuidance =
      "Actively looking for a reliable pre-owned unit in clean working order from a fellow student.";
  }

  return `${input.title} (${input.condition} condition) listed under ${input.categoryName} for ${mode}${deptTag}.\n\nTested and ready for campus use. ${modeGuidance}\n\n${locationLine} Feel free to reach out via Student Stack chat with questions before meeting.`;
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = describeSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter an item title first so AI can generate a description." },
        { status: 400 }
      );
    }

    let description = buildStructuredDescription(parsed.data);

    if (process.env.GEMINI_API_KEY) {
      try {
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
                      text: `Write a crisp, friendly 2-paragraph college marketplace listing description (no markdown headings, under 90 words) for: Title="${parsed.data.title}", Condition="${parsed.data.condition}", Category="${parsed.data.categoryName}", ExchangeType="${parsed.data.exchangeType}", Department="${parsed.data.department || "Any"}".`,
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
          if (text) description = text.trim();
        }
      } catch {
        // Use local structured generator
      }
    }

    return NextResponse.json({ description });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate description." },
      { status: 500 }
    );
  }
}
