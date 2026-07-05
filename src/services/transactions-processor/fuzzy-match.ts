import { config } from "../../config";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-haiku-4-5-20251001";

export interface FuzzyMatchResult {
  name: string | null;
  confidence: number;
}

function buildPrompt(description: string, message: string | null, participantNames: string[]): string {
  return `A bank transaction has this description: "${description}"${message ? ` and this message: "${message}"` : ""}

Here are the names of people who might be referred to by it: ${participantNames.join(", ")}

Some of these names may be nicknames, first names only, or a different-language equivalent of the name in the transaction text (e.g. "Oliver" vs "Ollie", or a Thai name vs its English nickname). Decide which one (if any) the transaction is most likely referring to.

Respond with ONLY a JSON object, no other text, in this exact shape:
{"name": "<one of the names from the list, or null if none plausibly match>", "confidence": <number between 0 and 1>}`;
}

// Only called when the regex pass finds nothing, since it's a real API call
// with real cost/latency — the payload is stripped to just the description,
// message, and participant names so we're not shipping the full transaction
// and participant records over the wire for no reason.
export async function findFuzzyMatch(
  transactionText: { description: string; message: string | null },
  participantNames: string[]
): Promise<FuzzyMatchResult> {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": config.anthropicApiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 100,
      messages: [
        {
          role: "user",
          content: buildPrompt(transactionText.description, transactionText.message, participantNames),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as { content: Array<{ type: string; text?: string }> };
  const text = data.content.find((block) => block.type === "text")?.text ?? "{}";
  // Models sometimes wrap JSON in a markdown code fence despite instructions not to.
  const jsonText = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();

  const parsed = JSON.parse(jsonText) as { name: string | null; confidence: number };
  return { name: parsed.name ?? null, confidence: parsed.confidence ?? 0 };
}
