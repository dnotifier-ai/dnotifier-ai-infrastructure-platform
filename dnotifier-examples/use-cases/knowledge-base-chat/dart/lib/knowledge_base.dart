import 'dart:convert';

import 'package:dnotifier/dnotifier.dart';

class KnowledgeDoc {
  KnowledgeDoc({
    required this.title,
    required this.content,
    this.type = 'docs',
    this.metadata = const {},
    this.recordId,
  });

  final String title;
  final String content;
  final String type;
  final Map<String, dynamic> metadata;
  final String? recordId;
}

Future<dynamic> addKnowledgeBase(
  DNotifier notifier,
  String senderId,
  KnowledgeDoc doc,
) async {
  final recordId = (doc.recordId ?? '').trim().isNotEmpty
      ? doc.recordId!.trim()
      : DateTime.now().microsecondsSinceEpoch.toString();
  final content = '# ${doc.title}\n\n${doc.content}'.trim();

  return notifier.addDocument(
    senderId: senderId,
    recordId: recordId,
    content: content,
    type: doc.type,
    metadata: {
      'title': doc.title,
      'source': 'knowledge-base-chat',
      ...doc.metadata,
    },
  );
}

final sampleKbDocs = <KnowledgeDoc>[
  KnowledgeDoc(
    recordId: 'kb-getting-started',
    title: 'Getting started with Acme Docs',
    type: 'guide',
    content: '''
Install the Acme CLI:

```bash
npm install -g @acme/cli
acme login
```

Create a project: `acme init my-app`
Run locally: `acme dev`
Deploy: `acme deploy --env production`

Default region is `us-east-1`. Override with `ACME_REGION`.
'''.trim(),
  ),
  KnowledgeDoc(
    recordId: 'kb-auth',
    title: 'Authentication',
    type: 'guide',
    content: '''
Acme uses API keys for server apps and OAuth for browsers.

Create an API key in Dashboard → Settings → API keys.
Pass it as header: `Authorization: Bearer <key>`.

Keys never expire unless revoked. Rotate keys every 90 days in production.
OAuth redirect URLs must be HTTPS except `http://localhost` for local dev.
'''.trim(),
  ),
  KnowledgeDoc(
    recordId: 'kb-rate-limits',
    title: 'Rate limits',
    type: 'policy',
    content: '''
Free plan: 100 requests/minute, 10,000/day.
Pro plan: 1,000 requests/minute, 1,000,000/day.

When limited, the API returns HTTP 429 with `Retry-After` (seconds).
Burst allowance is 2× the per-minute limit for 10 seconds.
Webhooks are not counted against the request quota.
'''.trim(),
  ),
  KnowledgeDoc(
    recordId: 'kb-troubleshooting',
    title: 'Troubleshooting',
    type: 'howto',
    content: '''
Error ACME_AUTH_INVALID: check the API key and Authorization header format.
Error ACME_REGION_UNSUPPORTED: use us-east-1, eu-west-1, or ap-south-1.
Slow deploys: large asset bundles; enable `acme deploy --cache`.
Local `acme dev` port conflict: set `PORT=3001`.
'''.trim(),
  ),
];

Future<void> seedKnowledgeBase(DNotifier notifier, String senderId) async {
  for (final doc in sampleKbDocs) {
    final result = await addKnowledgeBase(notifier, senderId, doc);
    print('Indexed: ${doc.title} ${_summarizeResult(result)}');
  }
}

String _summarizeResult(dynamic result) {
  if (result == null) return '';
  if (result is String) return result;
  try {
    return jsonEncode(result);
  } catch (_) {
    return result.toString();
  }
}
