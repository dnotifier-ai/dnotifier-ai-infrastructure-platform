import 'dart:convert';

import 'package:dnotifier/dnotifier.dart';

import 'prompts.dart';

class AskInternalResult {
  AskInternalResult({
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

/// Ask the handbook assistant over the HTTP client.
Future<AskInternalResult> askInternal(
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
      'messages': buildInternalMessages(
        question,
        useKnowledgeBase: useKnowledgeBase,
      ),
    },
  );

  return AskInternalResult(
    answer: _extractContent(response),
    sessionId: sessionId ?? _sessionIdFromResponse(response),
    raw: response,
  );
}

/// Send a chat message to a teammate over the realtime (ws) client.
Future<dynamic> sendTeamMessage(
  DNotifier realtime, {
  required String senderId,
  required String receiverId,
  required String text,
}) {
  return realtime.send(
    senderId: senderId,
    receiverId: receiverId,
    data: {
      'text': text,
      'from': senderId,
      'sentAt': DateTime.now().toUtc().toIso8601String(),
    },
    saveHistory: true,
  );
}

/// Persisted 1:1 history for the realtime conversation.
Future<dynamic> fetchTeamHistory(
  DNotifier realtime,
  String senderId,
  String receiverId,
) {
  return realtime.fetchChatHistory(
    senderId: senderId,
    receiverIds: [receiverId],
  );
}

Future<dynamic> searchHandbook(
  DNotifier notifier,
  String senderId,
  String query, {
  int limit = 5,
}) {
  return notifier.search(
    senderId: senderId,
    query: query,
    limit: limit,
    minSimilarity: 0.2,
  );
}

Future<dynamic> listHandbookDocs(DNotifier notifier, String senderId) {
  return notifier.listDocuments(senderId: senderId, limit: 50);
}
