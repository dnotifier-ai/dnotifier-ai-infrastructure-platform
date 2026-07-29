import { DNotifier } from "@dnotifier-realtime/dnotifier";

function extractContent(response: unknown): string {
  const r = response as { data?: { content?: string }; content?: string };
  return r?.data?.content ?? r?.content ?? JSON.stringify(response);
}

function stateOf(ctx: { state: object }): Record<string, unknown> {
  return ctx.state as Record<string, unknown>;
}

function asQuestion(input: unknown): string {
  if (typeof input === "string") return input.trim();
  if (input && typeof input === "object") {
    const o = input as Record<string, unknown>;
    return String(o.question ?? o.query ?? o.text ?? "").trim();
  }
  return String(input ?? "").trim();
}

/** Agent 1 — market / opportunity angle. */
export const marketAnalyst = DNotifier.defineAgent({
  name: "market-analyst",
  async run(ctx) {
    const question = asQuestion(ctx.input);
    if (!question) {
      throw new DNotifier.WorkflowError("market-analyst: empty question", {
        agentName: "market-analyst",
      });
    }

    const aiResponse = await ctx.sendAI({
      message: {
        messages: [
          {
            role: "system",
            content:
              "You are a market research analyst. Given a research question, return concise findings: opportunity, competitors, buyers, and 3 bullet insights. Do not invent specific dollar figures. Be clear when something is uncertain.",
          },
          { role: "user", content: question },
        ],
      },
      saveHistory: false,
      label: "Market analysis",
    });

    const findings = extractContent(aiResponse);
    stateOf(ctx).marketFindings = findings;
    return { findings, lens: "market" };
  },
});

/** Agent 2 — technical / feasibility angle. */
export const technicalAnalyst = DNotifier.defineAgent({
  name: "technical-analyst",
  async run(ctx) {
    const question = asQuestion(ctx.input);
    if (!question) {
      throw new DNotifier.WorkflowError("technical-analyst: empty question", {
        agentName: "technical-analyst",
      });
    }

    const aiResponse = await ctx.sendAI({
      message: {
        messages: [
          {
            role: "system",
            content:
              "You are a technical research analyst. Given a research question, return concise findings: architecture options, risks, dependencies, and 3 bullet recommendations. Prefer practical engineering trade-offs over hype.",
          },
          { role: "user", content: question },
        ],
      },
      saveHistory: false,
      label: "Technical analysis",
    });

    const findings = extractContent(aiResponse);
    stateOf(ctx).technicalFindings = findings;
    return { findings, lens: "technical" };
  },
});

/** Agent 3 — synthesize both lenses into a brief. */
export const synthesizer = DNotifier.defineAgent({
  name: "synthesizer",
  async run(ctx) {
    const input = ctx.input as {
      question?: string;
      marketFindings?: string;
      technicalFindings?: string;
    };
    const question = asQuestion(input.question ?? ctx.input);
    const market =
      input.marketFindings ?? String(stateOf(ctx).marketFindings ?? "");
    const technical =
      input.technicalFindings ?? String(stateOf(ctx).technicalFindings ?? "");

    const aiResponse = await ctx.sendAI({
      message: {
        messages: [
          {
            role: "system",
            content: `You synthesize multi-agent research into an executive brief.
Use these headings exactly:
### Research brief
### Market view
### Technical view
### Recommendation
### Open questions
Keep it concise. Do not invent facts beyond the provided findings.`,
          },
          {
            role: "user",
            content: `Question: ${question}\n\nMarket findings:\n${market}\n\nTechnical findings:\n${technical}`,
          },
        ],
      },
      saveHistory: false,
      label: "Synthesize research",
    });

    const brief = extractContent(aiResponse);
    stateOf(ctx)["brief"] = brief;
    return { brief };
  },
});

async function researchEntry(ctx: any) {
  const question = asQuestion(ctx.input);
  if (!question) {
    throw new DNotifier.WorkflowError("research workflow: empty question");
  }
  stateOf(ctx).question = question;

  const market = (await ctx.runAgent("market-analyst", {
    input: question,
  })) as { findings: string };

  const technical = (await ctx.runAgent("technical-analyst", {
    input: question,
  })) as { findings: string };

  const synthesis = (await ctx.runAgent("synthesizer", {
    input: {
      question,
      marketFindings: market.findings,
      technicalFindings: technical.findings,
    },
  })) as { brief: string };

  return {
    question,
    market: market.findings,
    technical: technical.findings,
    brief: synthesis.brief,
  };
}

/** Multi-agent research: market + technical analysts → synthesizer. */
export const multiAgentResearchWorkflow = new DNotifier.Workflow({
  name: "multi-agent-research",
  description: "Market and technical research with synthesis",
  observability: true,
  entry: researchEntry,
}).registerAgents({
  "market-analyst": marketAnalyst,
  "technical-analyst": technicalAnalyst,
  synthesizer,
});
