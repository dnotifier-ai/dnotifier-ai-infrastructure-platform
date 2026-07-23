import 'dart:convert';

import 'package:dnotifier/dnotifier.dart';

import 'prompts.dart';

class AskSupportResult {
  AskSupportResult({
    required this.answer,
    this.sessionId,
    required this.raw,
  });

  final String answer;
  final String? sessionId;
  final dynamic raw;
}

String _extractContent(dynamic response) {
  if (response is Map) {
    final data = response['data'];
    if (data is Map && data['content'] != null) {
      return data['content'].toString();
    }
    if (response['content'] != null) {
      return response['content'].toString();
    }
  }
  return response == null ? '' : jsonEncode(response);
}

String? _sessionIdFromResponse(dynamic response) {
  if (response is! Map) return null;
  final meta = response['metadata'];
  if (meta is! Map) return null;
  final packet = meta['packet'];
  if (packet is Map && packet['id'] != null) {
    return packet['id'].toString();
  }
  if (meta['id'] != null) return meta['id'].toString();
  return null;
}

Future<AskSupportResult> askSupport(
  DNotifier notifier,
  String question, {
  required String senderId,
  String? sessionId,
  required bool useKnowledgeBase,
  bool saveHistory = true,
}) async {
  final response = await notifier.sendAI(
    senderId: senderId,
    sessionId: sessionId,
    saveHistory: saveHistory,
    message: {
      'useKnowledgeBase': useKnowledgeBase,
      'messages': buildSupportMessages(
        question,
        useKnowledgeBase: useKnowledgeBase,
      ),
    },
  );

  return AskSupportResult(
    answer: _extractContent(response),
    sessionId: sessionId ?? _sessionIdFromResponse(response),
    raw: response,
  );
}

Future<dynamic> fetchSupportHistory(
  DNotifier notifier,
  String senderId,
) {
  return notifier.fetchAIHistory(senderId: senderId);
}
