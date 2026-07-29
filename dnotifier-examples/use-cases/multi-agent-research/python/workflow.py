from __future__ import annotations

from typing import Any

from dnotifier import Workflow, WorkflowError, define_agent


def extract_content(response: Any) -> str:
    if isinstance(response, dict) and isinstance(response.get("data"), dict):
        return str(response["data"].get("content", ""))
    if isinstance(response, dict) and response.get("content") is not None:
        return str(response["content"])
    return str(response)


def as_question(input_data: Any) -> str:
    if isinstance(input_data, str):
        return input_data.strip()
    if isinstance(input_data, dict):
        return str(
            input_data.get("question")
            or input_data.get("query")
            or input_data.get("text")
            or ""
        ).strip()
    return str(input_data or "").strip()


async def market_analyst_run(ctx):
    question = as_question(ctx.input)
    if not question:
        raise WorkflowError("market-analyst: empty question", agent_name="market-analyst")

    ai_response = await ctx.send_ai(
        message={
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are a market research analyst. Given a research question, return concise "
                        "findings: opportunity, competitors, buyers, and 3 bullet insights. Do not invent "
                        "specific dollar figures. Be clear when something is uncertain."
                    ),
                },
                {"role": "user", "content": question},
            ],
        },
        save_history=False,
        label="Market analysis",
    )
    findings = extract_content(ai_response)
    ctx.state["market_findings"] = findings
    return {"findings": findings, "lens": "market"}


async def technical_analyst_run(ctx):
    question = as_question(ctx.input)
    if not question:
        raise WorkflowError(
            "technical-analyst: empty question", agent_name="technical-analyst"
        )

    ai_response = await ctx.send_ai(
        message={
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are a technical research analyst. Given a research question, return concise "
                        "findings: architecture options, risks, dependencies, and 3 bullet recommendations. "
                        "Prefer practical engineering trade-offs over hype."
                    ),
                },
                {"role": "user", "content": question},
            ],
        },
        save_history=False,
        label="Technical analysis",
    )
    findings = extract_content(ai_response)
    ctx.state["technical_findings"] = findings
    return {"findings": findings, "lens": "technical"}


async def synthesizer_run(ctx):
    input_data = ctx.input if isinstance(ctx.input, dict) else {}
    question = as_question(input_data.get("question") if isinstance(input_data, dict) else ctx.input)
    market = str(
        (input_data.get("marketFindings") if isinstance(input_data, dict) else None)
        or ctx.state.get("market_findings")
        or ""
    )
    technical = str(
        (input_data.get("technicalFindings") if isinstance(input_data, dict) else None)
        or ctx.state.get("technical_findings")
        or ""
    )

    ai_response = await ctx.send_ai(
        message={
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You synthesize multi-agent research into an executive brief.\n"
                        "Use these headings exactly:\n"
                        "### Research brief\n### Market view\n### Technical view\n"
                        "### Recommendation\n### Open questions\n"
                        "Keep it concise. Do not invent facts beyond the provided findings."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"Question: {question}\n\nMarket findings:\n{market}\n\n"
                        f"Technical findings:\n{technical}"
                    ),
                },
            ],
        },
        save_history=False,
        label="Synthesize research",
    )
    brief = extract_content(ai_response)
    ctx.state["brief"] = brief
    return {"brief": brief}


market_analyst = define_agent(name="market-analyst", run=market_analyst_run)
technical_analyst = define_agent(name="technical-analyst", run=technical_analyst_run)
synthesizer = define_agent(name="synthesizer", run=synthesizer_run)


async def research_entry(ctx):
    question = as_question(ctx.input)
    if not question:
        raise WorkflowError("research workflow: empty question")
    ctx.state["question"] = question

    market = await ctx.run_agent("market-analyst", input_data=question)
    technical = await ctx.run_agent("technical-analyst", input_data=question)
    market_findings = market.get("findings") if isinstance(market, dict) else str(market)
    technical_findings = (
        technical.get("findings") if isinstance(technical, dict) else str(technical)
    )

    synthesis = await ctx.run_agent(
        "synthesizer",
        input_data={
            "question": question,
            "marketFindings": market_findings,
            "technicalFindings": technical_findings,
        },
    )
    brief = synthesis.get("brief") if isinstance(synthesis, dict) else str(synthesis)

    return {
        "question": question,
        "market": market_findings,
        "technical": technical_findings,
        "brief": brief,
    }


multi_agent_research_workflow = Workflow(
    name="multi-agent-research",
    description="Market and technical research with synthesis",
    observability=True,
    entry=research_entry,
).register_agents(
    {
        "market-analyst": market_analyst,
        "technical-analyst": technical_analyst,
        "synthesizer": synthesizer,
    }
)
