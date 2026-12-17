import type { ModelAdapter, ModelRequest, Turn } from "@elicitor/core";
import { QUESTION_LIMIT_NOTE, REPORTER_WROTE } from "@elicitor/core/engine";
import { createFakeModel } from "@elicitor/core/testing";
import { lineAmount, money, ORDER, ORDER_ID, SHOWN_TOTAL } from "./order.ts";

// The sentence the order page suggests, with or without a final period. Any other sentence, or
// this one in another language, goes to the core fake model unchanged.
const ORDER_SENTENCE = /^the order total is wrong\.?$/i;
const CONTEXT_MARKER = "Captured context (JSON):\n";

export const ORDER_QUESTION: string = `What total did you expect for order ${ORDER_ID}?`;

interface Conversation {
  readonly english: boolean;
  readonly sentence: string;
  readonly asked: boolean;
  /** The reporter's latest answer or correction after the opening sentence. */
  readonly latestReply: string | null;
}

/** Reads the request the way core writes it (buildModelRequest). */
const read = (request: ModelRequest): Conversation => {
  const first = request.messages[0]?.content ?? "";
  const contextAt = first.indexOf(CONTEXT_MARKER);
  const wroteAt = first.indexOf(`\n\n${REPORTER_WROTE}`, Math.max(contextAt, 0));
  const replies = request.messages
    .slice(1)
    .filter((message) => message.role === "user" && message.content !== QUESTION_LIMIT_NOTE);
  return {
    english: /^Reporter's language: English\.$/m.test(first),
    sentence: wroteAt >= 0 ? first.slice(wroteAt + 2 + REPORTER_WROTE.length).trim() : "",
    asked: request.messages.some(
      (message) => message.role === "assistant" && message.content === ORDER_QUESTION,
    ),
    latestReply: replies.at(-1)?.content.trim() ?? null,
  };
};

const orderTurn = (latestReply: string | null): Turn => {
  if (latestReply === null) return { kind: "question", text: ORDER_QUESTION };
  const shown = money.format(SHOWN_TOTAL);
  const lines = ORDER.map((line) => money.format(lineAmount(line))).join(" + ");
  return {
    kind: "summary",
    text: `Summary: order ${ORDER_ID} shows a total of ${shown}. You expect: ${latestReply}. Is this right?`,
    summary: {
      title: `Order ${ORDER_ID} total shows ${shown}`,
      kind: "figure",
      actual: `Order ${ORDER_ID} shows ${shown}.`,
      expected: latestReply,
      steps: [
        `Open order ${ORDER_ID}.`,
        `Add the line amounts: ${lines}.`,
        "Compare the sum with the Total row.",
      ],
      publicSummary: "An order summary shows a total that the customer says is wrong.",
    },
  };
};

/**
 * The demo's scripted model: for the English sentence "The order total is wrong" it asks for the
 * expected total of order 10482 once, then summarises with the reporter's latest reply as the
 * expected value, so a correction replaces it. Everything else goes to `fallback`.
 */
export const createDemoModel = (
  fallback: ModelAdapter = createFakeModel({ record: false }),
): ModelAdapter => ({
  complete(request) {
    const conversation = read(request);
    if (!conversation.english || !ORDER_SENTENCE.test(conversation.sentence))
      return fallback.complete(request);
    // Before the question is asked, the reporter has not replied yet.
    return Promise.resolve(
      JSON.stringify(orderTurn(conversation.asked ? conversation.latestReply : null)),
    );
  },
});
