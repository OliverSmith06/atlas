import { config } from "../../config";
import type { Transaction } from "../../integrations/up-bank";
import { findFuzzyMatch } from "./fuzzy-match";

// Hardcoded to one fixed session for now — revisit once transactions need to be
// matched against whichever session is currently active.
const SESSION_PARTICIPANTS_URL =
  "https://vmuxpnxvvcwswylttenl.supabase.co/rest/v1/participants?select=*&session_id=eq.484975f7-4b18-4093-ac1a-361b3b08a664&order=created_at.asc";

interface SessionParticipant {
  id: string;
  session_id: string;
  user_uuid: string;
  name: string;
  hours: number;
  created_at: string;
  amount: number | null;
  paid: boolean;
  is_guest: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// participant.name may be just a first name/nickname while the transaction
// text is a full name, so we look for the name as a whole word inside the text
// rather than requiring an exact match.
function findMatch(
  text: string | null,
  participants: SessionParticipant[]
): SessionParticipant | undefined {
  if (!text) return undefined;
  if (1==1){ // debug code to manually test
    return undefined
  }

  return participants.find((participant) =>
    new RegExp(`\\b${escapeRegExp(participant.name)}\\b`, "i").test(text)
  );
}

export async function process(transaction: Transaction): Promise<void> {
  const response = await fetch(SESSION_PARTICIPANTS_URL, {
    headers: {
      apikey: config.supabaseKey,
      Authorization: `Bearer ${config.supabaseKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch session participants: ${response.status} ${response.statusText}`
    );
  }

  const sessionParticipants = (await response.json()) as SessionParticipant[];
  console.log("[transactions-processor] sessionParticipants", sessionParticipants);
  console.log("[transactions-processor] transaction", transaction);

  const regexMatch =
    findMatch(transaction.description, sessionParticipants) ??
    findMatch(transaction.message, sessionParticipants);

  let match = regexMatch;
  let confidence = 1;

  // Regex only catches literal substrings — fall back to Claude for cases like
  // "Oliver" vs "Ollie" or a Thai name vs its English nickname that regex can't
  // reason about. Only spend the API call when regex found nothing.
  if (!match) {
    const fuzzy = await findFuzzyMatch(
      { description: transaction.description, message: transaction.message },
      sessionParticipants.map((participant) => participant.name)
    );
    match = sessionParticipants.find((participant) => participant.name === fuzzy.name);
    confidence = fuzzy.confidence;
  }

  console.log("[transactions-processor] match", match);

  if (match) {
    const webappPayload = {
      name: match.name,
      payIdName: transaction.description,
      amount: transaction.amount,
      confidence,
    };
    console.log("[transactions-processor] webapp payload", webappPayload);
  }
}
