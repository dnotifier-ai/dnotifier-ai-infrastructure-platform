import 'dart:convert';

import 'package:dnotifier/dnotifier.dart';

class KnowledgeDoc {
  KnowledgeDoc({
    required this.title,
    required this.content,
    this.type = 'handbook',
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
      'source': 'internal-knowledge-assistant',
      ...doc.metadata,
    },
  );
}

final sampleHandbookDocs = <KnowledgeDoc>[
  KnowledgeDoc(
    recordId: 'handbook-pto',
    title: 'PTO policy',
    type: 'policy',
    content:
        "Full-time employees get 25 days of paid time off per year plus local public holidays. Up to 5 unused days carry into the next year and expire on March 31. Requests of 3 days or fewer need only your manager's approval in the HR tool; longer requests also need a delegate named in the ticket. Book leave at least 2 weeks ahead where possible. Owning team: People Ops (#people-ops).",
  ),
  KnowledgeDoc(
    recordId: 'handbook-onboarding',
    title: 'First-week onboarding checklist',
    type: 'howto',
    content:
        'Day 1: collect your laptop, enable 2FA on SSO, join #general and your team channel. Day 2: finish security training in the LMS — it is mandatory within 5 business days. Day 3: pair with your onboarding buddy and ship a small change to production. Day 5: 1:1 with your manager to agree 30-day goals. Access requests go through the IT portal, not DMs. Owning team: IT (#it-helpdesk).',
  ),
  KnowledgeDoc(
    recordId: 'handbook-oncall',
    title: 'On-call rotation',
    type: 'policy',
    content:
        'Each product team runs a weekly rotation, handing over Thursdays at 10:00 local time. Primary on-call must acknowledge a page within 5 minutes; secondary is paged after 10 minutes with no acknowledgement. On-call weeks earn a stipend paid with the next payroll. Swaps are allowed if both engineers confirm in the rotation channel before handover. Escalation path: primary → secondary → engineering manager → director. Owning team: Platform (#platform-oncall).',
  ),
  KnowledgeDoc(
    recordId: 'handbook-expenses',
    title: 'Expense and travel policy',
    type: 'policy',
    content:
        'Submit expenses within 30 days with an itemised receipt. Meals while travelling are capped at 60 USD per day. Flights under 6 hours are economy; longer flights may be premium economy. Any single expense above 500 USD needs manager pre-approval in the expense tool. Reimbursements are paid on the next semi-monthly cycle. Owning team: Finance (#finance).',
  ),
  KnowledgeDoc(
    recordId: 'handbook-access',
    title: 'VPN and production access',
    type: 'howto',
    content:
        'Install the VPN client from the IT portal and sign in with SSO. Production read access requires completing security training and a manager-approved request; it is granted for 90 days and then expires. Write access to production databases is break-glass only: open an incident, get an approver from the owning team, and access is logged and reviewed weekly. Never share credentials — use the shared secrets vault. Owning team: Security (#security).',
  ),
];

Future<void> seedHandbook(DNotifier notifier, String senderId) async {
  for (final doc in sampleHandbookDocs) {
    final result = await addKnowledgeBase(notifier, senderId, doc);
    print('Indexed: ${doc.title} ${jsonEncode(result)}');
  }
}
