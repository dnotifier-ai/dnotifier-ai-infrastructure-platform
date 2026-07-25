import 'dart:convert';

import 'package:dnotifier/dnotifier.dart';

import 'prompts.dart';

class SummarizeResult {
  SummarizeResult({
    required this.summary,
    this.sessionId,
    required this.raw,
  });

  final String summary;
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

Future<SummarizeResult> summarizeMeeting(
  DNotifier notifier,
  String transcript, {
  required String senderId,
  String? sessionId,
}) async {
  final response = await notifier.sendAI(
    senderId: senderId,
    sessionId: sessionId,
    saveHistory: true,
    message: {
      'messages': buildSummarizerMessages(transcript),
    },
  );

  return SummarizeResult(
    summary: _extractContent(response),
    sessionId: sessionId ?? _sessionIdFromResponse(response),
    raw: response,
  );
}
