/// Tiny .env loader so the CLI works without an extra package.
library;

import 'dart:io';

final Map<String, String> _store = {};

void loadEnvFile([String path = '.env']) {
  final file = File(path);
  if (!file.existsSync()) return;

  for (final rawLine in file.readAsLinesSync()) {
    final line = rawLine.trim();
    if (line.isEmpty || line.startsWith('#')) continue;
    final eq = line.indexOf('=');
    if (eq <= 0) continue;
    final key = line.substring(0, eq).trim();
    var value = line.substring(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.substring(1, value.length - 1);
    }
    // Prefer real process env; only fill from file when unset.
    final existing = Platform.environment[key];
    if (existing == null || existing.trim().isEmpty) {
      _store[key] = value;
    }
  }
}

String? env(String key) {
  final fromProcess = Platform.environment[key]?.trim();
  if (fromProcess != null && fromProcess.isNotEmpty) return fromProcess;
  final fromFile = _store[key]?.trim();
  if (fromFile != null && fromFile.isNotEmpty) return fromFile;
  return null;
}

String requireEnv(String key) {
  final value = env(key);
  if (value == null || value.isEmpty) {
    stderr.writeln('Missing required env var: $key');
    stderr.writeln(
      'Copy .env.example to .env and add your DNotifier credentials.',
    );
    exit(1);
  }
  return value;
}

bool envFlag(String key, bool defaultValue) {
  final raw = env(key)?.toLowerCase();
  if (raw == null || raw.isEmpty) return defaultValue;
  return raw == '1' || raw == 'true' || raw == 'yes';
}
