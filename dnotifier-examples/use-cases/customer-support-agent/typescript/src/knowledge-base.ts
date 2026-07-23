import type { DNotifier } from "@dnotifier-realtime/dnotifier";

export type KnowledgeDoc = {
  title: string;
  content: string;
  type?: string;
  metadata?: Record<string, unknown>;
  /** Optional stable id so re-seeding updates the same record */
  recordId?: string;
};

/**
 * Index one support document into DNotifier's knowledge base (RAG).
 * Wraps SDK `addDocument` with a consistent support-doc shape.
 */
export async function addKnowledgeBase(
  notifier: DNotifier,
  senderId: string,
  doc: KnowledgeDoc,
): Promise<unknown> {
  const content = `# ${doc.title}\n\n${doc.content}`.trim();

  return notifier.addDocument({
    senderId,
    recordId: doc.recordId,
    content,
    type: doc.type ?? "support",
    metadata: {
      title: doc.title,
      source: "customer-support-agent",
      ...doc.metadata,
    },
  });
}

/** Sample FAQs so RAG works immediately after seeding. */
export const SAMPLE_SUPPORT_DOCS: KnowledgeDoc[] = [
  {
    recordId: "support-faq-password-reset",
    title: "Password reset",
    type: "faq",
    content: `Customers can reset their password from the sign-in page:

1. Open https://example-acme.com/login
2. Click "Forgot password"
3. Enter the email on the account
4. Open the reset link (valid for 30 minutes)
5. Choose a new password (min 8 characters)

If the email does not arrive within 10 minutes, check spam/junk. Agents must never ask for the current password. For suspected account takeover, escalate to Security.`,
  },
  {
    recordId: "support-faq-refunds",
    title: "Refunds and returns",
    type: "policy",
    content: `Return window: 30 days from delivery for most items in original condition.

Refund method: original payment method within 5–10 business days after the warehouse receives the return.

How to start a return:
1. Go to Orders → select the order → Request return
2. Print the prepaid label (eligible regions)
3. Drop off the package within 14 days of creating the return

Non-returnable: digital gift cards, personalized items, opened hygiene products.
Damaged or wrong item: photo evidence required; full refund or replacement at customer choice.`,
  },
  {
    recordId: "support-faq-shipping",
    title: "Shipping and delivery",
    type: "howto",
    content: `Standard shipping: 3–7 business days after fulfillment.
Express shipping: 1–2 business days where available.

Tracking appears under Orders → Track once the carrier scans the package.
If tracking shows no movement for 7 business days after the first scan, open a shipping investigation (escalate with order ID + tracking number).
PO boxes: standard shipping only; express is not available.`,
  },
  {
    recordId: "support-faq-contact-hours",
    title: "Contact and support hours",
    type: "faq",
    content: `Live chat and this AI agent: 24/7 for FAQs and how-tos.
Human specialists: Monday–Friday, 09:00–18:00 local store time (excluding public holidays).

Billing and fraud escalations are handled by the Payments team during specialist hours.
Privacy / data deletion requests: email privacy@example-acme.com — do not process deletions over chat without verification.`,
  },
];

/** Index all sample support docs via addKnowledgeBase. */
export async function seedSupportKnowledgeBase(
  notifier: DNotifier,
  senderId: string,
): Promise<void> {
  for (const doc of SAMPLE_SUPPORT_DOCS) {
    const result = await addKnowledgeBase(notifier, senderId, doc);
    console.log(`Indexed: ${doc.title}`, summarizeResult(result));
  }
}

function summarizeResult(result: unknown): string {
  if (result == null) return "";
  if (typeof result === "string") return result;
  try {
    return JSON.stringify(result);
  } catch {
    return String(result);
  }
}
