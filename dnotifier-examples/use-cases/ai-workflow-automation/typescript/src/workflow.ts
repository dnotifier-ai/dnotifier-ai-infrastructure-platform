import { DNotifier } from "@dnotifier-realtime/dnotifier";

function extractContent(response: unknown): string {
  const r = response as { data?: { content?: string }; content?: string };
  return r?.data?.content ?? r?.content ?? JSON.stringify(response);
}

function stateOf(ctx: { state: object }): Record<string, unknown> {
  return ctx.state as Record<string, unknown>;
}

function asText(input: unknown): string {
  if (typeof input === "string") return input;
  if (input && typeof input === "object") {
    const o = input as Record<string, unknown>;
    return String(o.text ?? o.request ?? o.question ?? JSON.stringify(input));
  }
  return String(input ?? "");
}

/** Step 1 — classify the inbound automation request. */
export const classifyAgent = DNotifier.defineAgent({
  name: "classify-agent",
  async run(ctx) {
    const text = asText(ctx.input).trim();
    if (!text) {
      throw new DNotifier.WorkflowError("classify-agent: empty input", {
        agentName: "classify-agent",
      });
    }

    const aiResponse = await ctx.sendAI({
      message: {
        messages: [
          {
            role: "system",
            content:
              'Classify the request. Reply with JSON only: {"category":"support"|"sales"|"ops","urgency":"low"|"medium"|"high","reason":"..."}.',
          },
          { role: "user", content: text },
        ],
      },
      saveHistory: false,
      label: "Classify request",
    });

    const content = extractContent(aiResponse);
    let parsed: { category?: string; urgency?: string; reason?: string };
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { category: "ops", urgency: "medium", reason: content };
    }

    const category =
      parsed.category === "support" || parsed.category === "sales"
        ? parsed.category
        : "ops";
    const urgency =
      parsed.urgency === "low" || parsed.urgency === "high"
        ? parsed.urgency
        : "medium";

    stateOf(ctx).category = category;
    stateOf(ctx).urgency = urgency;
    return { category, urgency, reason: parsed.reason ?? "", raw: parsed };
  },
});

/** Step 2 — draft a department-specific reply. */
export const draftAgent = DNotifier.defineAgent({
  name: "draft-agent",
  async run(ctx) {
    const input = ctx.input as {
      request?: string;
      category?: string;
      urgency?: string;
    };
    const request = asText(input.request ?? ctx.input);
    const category = input.category ?? (stateOf(ctx).category as string) ?? "ops";
    const urgency = input.urgency ?? (stateOf(ctx).urgency as string) ?? "medium";

    const aiResponse = await ctx.sendAI({
      message: {
        messages: [
          {
            role: "system",
            content: `You draft internal automation replies for the ${category} team (urgency: ${urgency}). Be concise, actionable, and professional. Include next steps as a short numbered list.`,
          },
          { role: "user", content: request },
        ],
      },
      saveHistory: false,
      label: "Draft reply",
    });

    const draft = extractContent(aiResponse);
    stateOf(ctx).draft = draft;
    return { draft, category, urgency };
  },
});

/** Step 3 — polish the draft for clarity. */
export const polishAgent = DNotifier.defineAgent({
  name: "polish-agent",
  async run(ctx) {
    const input = ctx.input as { draft?: string };
    const draft = String(input.draft ?? stateOf(ctx).draft ?? "");

    const aiResponse = await ctx.sendAI({
      message: {
        messages: [
          {
            role: "system",
            content:
              "Polish this draft for clarity and brevity. Keep meaning. Return only the final message.",
          },
          { role: "user", content: draft },
        ],
      },
      saveHistory: false,
      label: "Polish draft",
    });

    const finalText = extractContent(aiResponse);
    stateOf(ctx)["final"] = finalText;
    return { final: finalText };
  },
});

async function requestAutomationEntry(ctx: any) {
  const classify = (await ctx.runAgent("classify-agent")) as {
    category: string;
    urgency: string;
  };
  ctx.state.category = classify.category;
  ctx.state.urgency = classify.urgency;

  const draft = (await ctx.runAgent("draft-agent", {
    input: {
      request: asText(ctx.input),
      category: classify.category,
      urgency: classify.urgency,
    },
  })) as { draft: string };

  const polished = (await ctx.runAgent("polish-agent", {
    input: { draft: draft.draft },
  })) as { final: string };

  return {
    category: classify.category,
    urgency: classify.urgency,
    draft: draft.draft,
    final: polished.final,
  };
}

/** Three-step automation: classify → draft → polish. */
export const requestAutomationWorkflow = new DNotifier.Workflow({
  name: "request-automation",
  description: "Classify, draft, and polish an inbound request",
  observability: true,
  entry: requestAutomationEntry,
}).registerAgents({
  "classify-agent": classifyAgent,
  "draft-agent": draftAgent,
  "polish-agent": polishAgent,
});
