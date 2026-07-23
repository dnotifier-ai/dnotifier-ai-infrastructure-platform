import type { DNotifier } from "@dnotifier-realtime/dnotifier";

export type KnowledgeDoc = {
  title: string;
  content: string;
  type?: string;
  metadata?: Record<string, unknown>;
  recordId?: string;
};

/** Index one document into DNotifier RAG via addDocument. */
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
    type: doc.type ?? "docs",
    metadata: {
      title: doc.title,
      source: "knowledge-base-chat",
      ...doc.metadata,
    },
  });
}

export const SAMPLE_KB_DOCS: KnowledgeDoc[] = [
  {
    recordId: "kb-getting-started",
    title: "Getting started with Acme Docs",
    type: "guide",
    content: `Install the Acme CLI:

\`\`\`bash
npm install -g @acme/cli
acme login
\`\`\`

Create a project: \`acme init my-app\`
Run locally: \`acme dev\`
Deploy: \`acme deploy --env production\`

Default region is \`us-east-1\`. Override with \`ACME_REGION\`.`,
  },
  {
    recordId: "kb-auth",
    title: "Authentication",
    type: "guide",
    content: `Acme uses API keys for server apps and OAuth for browsers.

Create an API key in Dashboard → Settings → API keys.
Pass it as header: \`Authorization: Bearer <key>\`.

Keys never expire unless revoked. Rotate keys every 90 days in production.
OAuth redirect URLs must be HTTPS except \`http://localhost\` for local dev.`,
  },
  {
    recordId: "kb-rate-limits",
    title: "Rate limits",
    type: "policy",
    content: `Free plan: 100 requests/minute, 10,000/day.
Pro plan: 1,000 requests/minute, 1,000,000/day.

When limited, the API returns HTTP 429 with \`Retry-After\` (seconds).
Burst allowance is 2× the per-minute limit for 10 seconds.
Webhooks are not counted against the request quota.`,
  },
  {
    recordId: "kb-troubleshooting",
    title: "Troubleshooting",
    type: "howto",
    content: `Error ACME_AUTH_INVALID: check the API key and Authorization header format.
Error ACME_REGION_UNSUPPORTED: use us-east-1, eu-west-1, or ap-south-1.
Slow deploys: large asset bundles; enable \`acme deploy --cache\`.
Local \`acme dev\` port conflict: set \`PORT=3001\`.`,
  },
];

export async function seedKnowledgeBase(
  notifier: DNotifier,
  senderId: string,
): Promise<void> {
  for (const doc of SAMPLE_KB_DOCS) {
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
