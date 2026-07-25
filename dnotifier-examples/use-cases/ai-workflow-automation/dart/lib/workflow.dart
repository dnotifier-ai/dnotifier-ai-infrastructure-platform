import 'dart:convert';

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

String asText(dynamic input) {
  if (input is String) return input;
  if (input is Map) {
    return (input['text'] ??
            input['request'] ??
            input['question'] ??
            input)
        .toString();
  }
  return input?.toString() ?? '';
}

final classifyAgent = defineAgent(
  name: 'classify-agent',
  run: (ctx) async {
    final text = asText(ctx.input).trim();
    if (text.isEmpty) {
      throw WorkflowError(
        'classify-agent: empty input',
        agentName: 'classify-agent',
      );
    }

    final aiResponse = await ctx.sendAI(
      message: {
        'messages': [
          {
            'role': 'system',
            'content':
                'Classify the request. Reply with JSON only: {"category":"support"|"sales"|"ops","urgency":"low"|"medium"|"high","reason":"..."}.',
          },
          {'role': 'user', 'content': text},
        ],
      },
      saveHistory: false,
      label: 'Classify request',
    );

    final content = extractContent(aiResponse);
    Map<String, dynamic> parsed;
    try {
      parsed = jsonDecode(content) as Map<String, dynamic>;
    } catch (_) {
      parsed = {
        'category': 'ops',
        'urgency': 'medium',
        'reason': content,
      };
    }

    final category =
        parsed['category'] == 'support' || parsed['category'] == 'sales'
            ? parsed['category']
            : 'ops';
    final urgency =
        parsed['urgency'] == 'low' || parsed['urgency'] == 'high'
            ? parsed['urgency']
            : 'medium';

    ctx.state['category'] = category;
    ctx.state['urgency'] = urgency;
    return {
      'category': category,
      'urgency': urgency,
      'reason': parsed['reason'] ?? '',
      'raw': parsed,
    };
  },
);

final draftAgent = defineAgent(
  name: 'draft-agent',
  run: (ctx) async {
    final input = ctx.input is Map ? ctx.input as Map : <String, dynamic>{};
    final request = asText(input['request'] ?? ctx.input);
    final category = input['category'] ?? ctx.state['category'] ?? 'ops';
    final urgency = input['urgency'] ?? ctx.state['urgency'] ?? 'medium';

    final aiResponse = await ctx.sendAI(
      message: {
        'messages': [
          {
            'role': 'system',
            'content':
                'You draft internal automation replies for the $category team (urgency: $urgency). Be concise, actionable, and professional. Include next steps as a short numbered list.',
          },
          {'role': 'user', 'content': request},
        ],
      },
      saveHistory: false,
      label: 'Draft reply',
    );

    final draft = extractContent(aiResponse);
    ctx.state['draft'] = draft;
    return {'draft': draft, 'category': category, 'urgency': urgency};
  },
);

final polishAgent = defineAgent(
  name: 'polish-agent',
  run: (ctx) async {
    final input = ctx.input is Map ? ctx.input as Map : <String, dynamic>{};
    final draft = (input['draft'] ?? ctx.state['draft'] ?? '').toString();

    final aiResponse = await ctx.sendAI(
      message: {
        'messages': [
          {
            'role': 'system',
            'content':
                'Polish this draft for clarity and brevity. Keep meaning. Return only the final message.',
          },
          {'role': 'user', 'content': draft},
        ],
      },
      saveHistory: false,
      label: 'Polish draft',
    );

    final finalText = extractContent(aiResponse);
    ctx.state['final'] = finalText;
    return {'final': finalText};
  },
);

Future<dynamic> requestAutomationEntry(WorkflowContext ctx) async {
  final classify = await ctx.runAgent('classify-agent');
  final classifyMap = classify is Map ? classify : <String, dynamic>{};
  final category = classifyMap['category'] ?? 'ops';
  final urgency = classifyMap['urgency'] ?? 'medium';
  ctx.state['category'] = category;
  ctx.state['urgency'] = urgency;

  final draft = await ctx.runAgent(
    'draft-agent',
    input: {
      'request': asText(ctx.input),
      'category': category,
      'urgency': urgency,
    },
  );
  final draftMap = draft is Map ? draft : <String, dynamic>{};
  final draftText = draftMap['draft']?.toString() ?? draft.toString();

  final polished = await ctx.runAgent(
    'polish-agent',
    input: {'draft': draftText},
  );
  final polishedMap = polished is Map ? polished : <String, dynamic>{};
  final finalText = polishedMap['final']?.toString() ?? polished.toString();

  return {
    'category': category,
    'urgency': urgency,
    'draft': draftText,
    'final': finalText,
  };
}

final requestAutomationWorkflow = Workflow(
  name: 'request-automation',
  description: 'Classify, draft, and polish an inbound request',
  observability: true,
  entry: requestAutomationEntry,
)..registerAgents({
    'classify-agent': classifyAgent,
    'draft-agent': draftAgent,
    'polish-agent': polishAgent,
  });
