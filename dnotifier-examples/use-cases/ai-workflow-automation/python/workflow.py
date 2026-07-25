from __future__ import annotations

import json
from typing import Any

from dnotifier import Workflow, WorkflowError, define_agent


def extract_content(response: Any) -> str:
    if isinstance(response, dict) and isinstance(response.get("data"), dict):
        return str(response["data"].get("content", ""))
    if isinstance(response, dict) and response.get("content") is not None:
        return str(response["content"])
    return str(response)


def as_text(input_data: Any) -> str:
    if isinstance(input_data, str):
        return input_data
    if isinstance(input_data, dict):
        return str(
            input_data.get("text")
            or input_data.get("request")
            or input_data.get("question")
            or input_data
        )
    return str(input_data or "")


async def classify_agent_run(ctx):
    text = as_text(ctx.input).strip()
    if not text:
        raise WorkflowError("classify-agent: empty input", agent_name="classify-agent")

    ai_response = await ctx.send_ai(
        message={
            "messages": [
                {
                    "role": "system",
                    "content": (
                        'Classify the request. Reply with JSON only: '
                        '{"category":"support"|"sales"|"ops","urgency":"low"|"medium"|"high","reason":"..."}.'
                    ),
                },
                {"role": "user", "content": text},
            ],
        },
        save_history=False,
        label="Classify request",
    )

    content = extract_content(ai_response)
    try:
        parsed = json.loads(content)
    except json.JSONDecodeError:
        parsed = {"category": "ops", "urgency": "medium", "reason": content}

    category = parsed.get("category") if parsed.get("category") in {"support", "sales"} else "ops"
    urgency = parsed.get("urgency") if parsed.get("urgency") in {"low", "high"} else "medium"
    ctx.state["category"] = category
    ctx.state["urgency"] = urgency
    return {"category": category, "urgency": urgency, "reason": parsed.get("reason", ""), "raw": parsed}


async def draft_agent_run(ctx):
    input_data = ctx.input if isinstance(ctx.input, dict) else {}
    request = as_text(input_data.get("request") if isinstance(input_data, dict) else ctx.input)
    category = (input_data.get("category") if isinstance(input_data, dict) else None) or ctx.state.get("category") or "ops"
    urgency = (input_data.get("urgency") if isinstance(input_data, dict) else None) or ctx.state.get("urgency") or "medium"

    ai_response = await ctx.send_ai(
        message={
            "messages": [
                {
                    "role": "system",
                    "content": (
                        f"You draft internal automation replies for the {category} team "
                        f"(urgency: {urgency}). Be concise, actionable, and professional. "
                        "Include next steps as a short numbered list."
                    ),
                },
                {"role": "user", "content": request},
            ],
        },
        save_history=False,
        label="Draft reply",
    )

    draft = extract_content(ai_response)
    ctx.state["draft"] = draft
    return {"draft": draft, "category": category, "urgency": urgency}


async def polish_agent_run(ctx):
    input_data = ctx.input if isinstance(ctx.input, dict) else {}
    draft = str(input_data.get("draft") or ctx.state.get("draft") or "")

    ai_response = await ctx.send_ai(
        message={
            "messages": [
                {
                    "role": "system",
                    "content": "Polish this draft for clarity and brevity. Keep meaning. Return only the final message.",
                },
                {"role": "user", "content": draft},
            ],
        },
        save_history=False,
        label="Polish draft",
    )

    final_text = extract_content(ai_response)
    ctx.state["final"] = final_text
    return {"final": final_text}


classify_agent = define_agent(name="classify-agent", run=classify_agent_run)
draft_agent = define_agent(name="draft-agent", run=draft_agent_run)
polish_agent = define_agent(name="polish-agent", run=polish_agent_run)


async def request_automation_entry(ctx):
    classify = await ctx.run_agent("classify-agent")
    category = classify.get("category") if isinstance(classify, dict) else "ops"
    urgency = classify.get("urgency") if isinstance(classify, dict) else "medium"
    ctx.state["category"] = category
    ctx.state["urgency"] = urgency

    draft = await ctx.run_agent(
        "draft-agent",
        input_data={
            "request": as_text(ctx.input),
            "category": category,
            "urgency": urgency,
        },
    )
    draft_text = draft.get("draft") if isinstance(draft, dict) else str(draft)

    polished = await ctx.run_agent("polish-agent", input_data={"draft": draft_text})
    final_text = polished.get("final") if isinstance(polished, dict) else str(polished)

    return {
        "category": category,
        "urgency": urgency,
        "draft": draft_text,
        "final": final_text,
    }


request_automation_workflow = Workflow(
    name="request-automation",
    description="Classify, draft, and polish an inbound request",
    observability=True,
    entry=request_automation_entry,
).register_agents(
    {
        "classify-agent": classify_agent,
        "draft-agent": draft_agent,
        "polish-agent": polish_agent,
    }
)
