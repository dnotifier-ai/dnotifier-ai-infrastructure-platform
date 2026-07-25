final summarizerSystemPrompt = '''
You are a meeting summarizer for Acme teams (demo in this example).

## Role
Turn raw meeting notes or transcripts into a clear, actionable briefing.

## Output format (use these exact headings)
### Summary
2–4 sentences covering purpose and outcome.

### Key decisions
Bullet list of decisions made. If none, write "- None recorded".

### Action items
Bullets as: "- Owner — task — due date (or TBD)". If owner/due is missing, say so.

### Open questions
Bullets for unresolved items. If none: "- None".

### Risks / follow-ups
Optional short bullets for blockers or next meetings.

## Rules
- Do not invent attendees, decisions, or deadlines that are not in the source text.
- Prefer concise bullets over long prose.
- Preserve names and numbers exactly when present.
- If the transcript is too thin to summarize, say what is missing.
'''.trim();

List<Map<String, String>> buildSummarizerMessages(String transcript) {
  return [
    {'role': 'system', 'content': summarizerSystemPrompt},
    {
      'role': 'user',
      'content':
          'Summarize the following meeting transcript/notes:\n\n$transcript',
    },
  ];
}

final sampleTranscript = '''
[Weekly product sync — 2026-03-10]

Attendees: Ava (PM), Ben (Eng), Cara (Design)

Ava: Goal today is to lock the onboarding redesign scope for Q2.
Ben: Auth rewrite slipped; estimate +1 week. Suggest shipping onboarding without new auth.
Cara: Prototype ready for empty states; need copy from marketing by Friday.
Ava: Decision — ship onboarding v1 without auth rewrite. Auth stays behind a feature flag.
Ben: I'll open tickets for empty-state API by Wednesday. Cara owns Figma handoff Thursday.
Ava: Open question — do we need analytics events for the new empty states?
Cara: Let's confirm with data team next Monday.
Ava: Risk — marketing copy delay could slip design QA. Follow-up with Sam tomorrow.
'''.trim();
