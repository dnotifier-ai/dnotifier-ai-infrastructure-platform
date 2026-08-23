import 'dart:convert';
import 'dart:io';

import 'package:dnotifier/dnotifier.dart';

import 'prompts.dart';

const sessionFile = '.session';

class ChatTurnResult {
  ChatTurnResult({
    required this.answer,
    this.sessionId,
    required this.raw,
  });

  final String answer;
  final String? sessionId;
  final dynamic raw;
}

class HistoryEntry {
  HistoryEntry({this.messageId, this.role, this.preview});

  final String? messageId;
  final String? role;
  final String? preview;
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

String? sessionIdFromResponse(dynamic response) {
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

Future<ChatTurnResult> sendChatTurn(
  DNotifier notifier,
  String userMessage, {
  required String senderId,
  String? sessionId,
  bool saveHistory = true,
}) async {
  final response = await notifier.sendAI(
    senderId: senderId,
    sessionId: sessionId,
    saveHistory: saveHistory,
    message: {'messages': buildSessionMessages(userMessage)},
  );

  return ChatTurnResult(
    answer: _extractContent(response),
    sessionId: sessionId ?? sessionIdFromResponse(response),
    raw: response,
  );
}

Future<dynamic> fetchSessionHistory(DNotifier notifier, String senderId) {
  return notifier.fetchAIHistory(senderId: senderId);
}

Future<dynamic> deleteSessionMessage(
  DNotifier notifier,
  String senderId,
  String messageId,
) {
  return notifier.deleteAIHistoryMessage(
    senderId: senderId,
    messageId: messageId,
  );
}

String _preview(dynamic value) {
  final text = value is String ? value : jsonEncode(value);
  return text.length <= 80 ? text : '${text.substring(0, 77)}…';
}

List<HistoryEntry> summarizeHistory(dynamic history) {
  final seen = <String>{};
  final items = <HistoryEntry>[];

  void walk(dynamic node) {
    if (node is List) {
      for (final child in node) {
        walk(child);
      }
      return;
    }
    if (node is! Map) return;

    final messageId = node['messageId'] ?? node['message_id'] ?? node['id'];
    final role = node['role'] ?? node['sender'] ?? node['type'];
    final content =
        node['content'] ?? node['text'] ?? node['message'] ?? node['data'];

    if (messageId != null && messageId.toString().trim().isNotEmpty) {
      final id = messageId.toString();
      if (!seen.contains(id)) {
        seen.add(id);
        items.add(
          HistoryEntry(
            messageId: id,
            role: role?.toString(),
            preview: content != null ? _preview(content) : null,
          ),
        );
      }
    }

    for (final value in node.values) {
      walk(value);
    }
  }

  walk(history);
  return items;
}

String? loadPersistedSessionId() {
  final file = File(sessionFile);
  if (!file.existsSync()) return null;
  final raw = file.readAsStringSync().trim();
  return raw.isEmpty ? null : raw;
}

void persistSessionId(String sessionId) {
  File(sessionFile).writeAsStringSync('$sessionId\n');
}

void clearPersistedSessionId() {
  final file = File(sessionFile);
  if (file.existsSync()) {
    file.deleteSync();
  }
}
