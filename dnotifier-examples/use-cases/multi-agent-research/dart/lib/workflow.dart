import 'package:dnotifier/dnotifier.dart';

String extractContent(dynamic response) {
  if (response is Map && response['data'] is Map) {
    return response['data']['content']?.toString() ?? '';
  }
  if (response is Map && response['content'] != null) {
    return response['content'].toString();
  }
  return response?.toString() ?? '';
}

String asQuestion(dynamic input) {
  if (input is String) return input.trim();
  if (input is Map) {
    return (input['question'] ?? input['query'] ?? input['text'] ?? '')
        .toString()
        .trim();
  }
  return input?.toString().trim() ?? '';
}

final marketAnalyst = defineAgent(
  name: 'market-analyst',
  run: (ctx) async {
    final question = asQuestion(ctx.input);
    if (question.isEmpty) {
      throw WorkflowError(
        'market-analyst: empty question',
        agentName: 'market-analyst',
      );
    }

    final aiResponse = await ctx.sendAI(
      message: {
        'messages': [
          {
            'role': 'system',
            'content':
                'You are a market research analyst. Given a research question, return concise findings: opportunity, competitors, buyers, and 3 bullet insights. Do not invent specific dollar figures. Be clear when something is uncertain.',
          },
          {'role': 'user', 'content': question},
        ],
      },
      saveHistory: false,
      label: 'Market analysis',
    );

    final findings = extractContent(aiResponse);
    ctx.state['marketFindings'] = findings;
    return {'findings': findings, 'lens': 'market'};
  },
);

final technicalAnalyst = defineAgent(
  name: 'technical-analyst',
  run: (ctx) async {
    final question = asQuestion(ctx.input);
    if (question.isEmpty) {
      throw WorkflowError(
        'technical-analyst: empty question',
        agentName: 'technical-analyst',
      );
    }

    final aiResponse = await ctx.sendAI(
      message: {
        'messages': [
          {
            'role': 'system',
            'content':
                'You are a technical research analyst. Given a research question, return concise findings: architecture options, risks, dependencies, and 3 bullet recommendations. Prefer practical engineering trade-offs over hype.',
          },
          {'role': 'user', 'content': question},
        ],
      },
      saveHistory: false,
      label: 'Technical analysis',
    );

    final findings = extractContent(aiResponse);
    ctx.state['technicalFindings'] = findings;
    return {'findings': findings, 'lens': 'technical'};
  },
);

final synthesizer = defineAgent(
  name: 'synthesizer',
  run: (ctx) async {
    final input = ctx.input is Map ? ctx.input as Map : <String, dynamic>{};
    final question = asQuestion(input['question'] ?? ctx.input);
    final market =
        (input['marketFindings'] ?? ctx.state['marketFindings'] ?? '').toString();
    final technical = (input['technicalFindings'] ??
            ctx.state['technicalFindings'] ??
            '')
        .toString();

    final aiResponse = await ctx.sendAI(
      message: {
        'messages': [
          {
            'role': 'system',
            'content':
                'You synthesize multi-agent research into an executive brief.\nUse these headings exactly:\n### Research brief\n### Market view\n### Technical view\n### Recommendation\n### Open questions\nKeep it concise. Do not invent facts beyond the provided findings.',
          },
          {
            'role': 'user',
            'content':
                'Question: $question\n\nMarket findings:\n$market\n\nTechnical findings:\n$technical',
          },
        ],
      },
      saveHistory: false,
      label: 'Synthesize research',
    );

    final brief = extractContent(aiResponse);
    ctx.state['brief'] = brief;
    return {'brief': brief};
  },
);

Future<dynamic> researchEntry(WorkflowContext ctx) async {
  final question = asQuestion(ctx.input);
  if (question.isEmpty) {
    throw WorkflowError('research workflow: empty question');
  }
  ctx.state['question'] = question;

  final market = await ctx.runAgent('market-analyst', input: question);
  final technical = await ctx.runAgent('technical-analyst', input: question);
  final marketMap = market is Map ? market : <String, dynamic>{};
  final technicalMap = technical is Map ? technical : <String, dynamic>{};
  final marketFindings = marketMap['findings']?.toString() ?? market.toString();
  final technicalFindings =
      technicalMap['findings']?.toString() ?? technical.toString();

  final synthesis = await ctx.runAgent(
    'synthesizer',
    input: {
      'question': question,
      'marketFindings': marketFindings,
      'technicalFindings': technicalFindings,
    },
  );
  final synthesisMap = synthesis is Map ? synthesis : <String, dynamic>{};
  final brief = synthesisMap['brief']?.toString() ?? synthesis.toString();

  return {
    'question': question,
    'market': marketFindings,
    'technical': technicalFindings,
    'brief': brief,
  };
}

final multiAgentResearchWorkflow = Workflow(
  name: 'multi-agent-research',
  description: 'Market and technical research with synthesis',
  observability: true,
  entry: researchEntry,
)..registerAgents({
    'market-analyst': marketAnalyst,
    'technical-analyst': technicalAnalyst,
    'synthesizer': synthesizer,
  });
