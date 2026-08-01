import { readFile, readdir, stat } from "node:fs/promises";
import * as path from "node:path";
import type { DNotifier } from "@dnotifier-realtime/dnotifier";

const SUPPORTED_EXTENSIONS = new Set([".md", ".txt", ".markdown"]);
const SOURCE = "document-qa";

export type IngestedDoc = {
  recordId: string;
  title: string;
  file: string;
  words: number;
  result: unknown;
};

/** Stable recordId derived from the file name, so re-ingesting updates in place. */
export function recordIdForFile(filePath: string): string {
  return path
    .basename(filePath, path.extname(filePath))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** First markdown heading, falling back to a humanised file name. */
function titleFor(filePath: string, body: string): string {
  const heading = body.split("\n").find((line) => line.startsWith("# "));
  if (heading) return heading.slice(2).trim();
  return path
    .basename(filePath, path.extname(filePath))
    .replace(/[-_]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

export async function ingestFile(
  notifier: DNotifier,
  senderId: string,
  filePath: string,
): Promise<IngestedDoc> {
  const absolute = path.resolve(filePath);
  const body = (await readFile(absolute, "utf8")).trim();
  if (!body) {
    throw new Error(`File is empty: ${filePath}`);
  }

  const title = titleFor(absolute, body);
  const recordId = recordIdForFile(absolute);
  const content = body.startsWith("# ") ? body : `# ${title}\n\n${body}`;

  const result = await notifier.addDocument({
    senderId,
    recordId,
    content,
    type: "file",
    metadata: {
      title,
      source: SOURCE,
      file: path.basename(absolute),
      ingestedAt: new Date().toISOString(),
    },
  });

  return {
    recordId,
    title,
    file: path.basename(absolute),
    words: content.split(/\s+/).length,
    result,
  };
}

/** Ingest every supported file in a folder (non-recursive). */
export async function ingestDirectory(
  notifier: DNotifier,
  senderId: string,
  dir: string,
): Promise<IngestedDoc[]> {
  const entries = await readdir(dir);
  const files = entries
    .filter((name) => SUPPORTED_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort();

  if (files.length === 0) {
    throw new Error(`No .md or .txt files found in ${dir}`);
  }

  const ingested: IngestedDoc[] = [];
  for (const name of files) {
    const doc = await ingestFile(notifier, senderId, path.join(dir, name));
    console.log(
      `Indexed ${doc.file} → recordId=${doc.recordId} (${doc.words} words)`,
    );
    ingested.push(doc);
  }
  return ingested;
}

/** Ingest a file or a whole folder, whichever the path points at. */
export async function ingestPath(
  notifier: DNotifier,
  senderId: string,
  target: string,
): Promise<IngestedDoc[]> {
  const info = await stat(target);
  if (info.isDirectory()) {
    return ingestDirectory(notifier, senderId, target);
  }
  const doc = await ingestFile(notifier, senderId, target);
  console.log(
    `Indexed ${doc.file} → recordId=${doc.recordId} (${doc.words} words)`,
  );
  return [doc];
}

export async function listDocs(
  notifier: DNotifier,
  senderId: string,
): Promise<unknown> {
  return notifier.listDocuments({ senderId, limit: 50 });
}

export async function getDoc(
  notifier: DNotifier,
  senderId: string,
  recordId: string,
): Promise<unknown> {
  return notifier.getDocument({ senderId, recordId });
}

/** Re-index an existing recordId with fresh content from disk. */
export async function updateDocFromFile(
  notifier: DNotifier,
  senderId: string,
  recordId: string,
  filePath: string,
): Promise<unknown> {
  const absolute = path.resolve(filePath);
  const body = (await readFile(absolute, "utf8")).trim();
  const title = titleFor(absolute, body);

  return notifier.updateDocument({
    senderId,
    recordId,
    content: body.startsWith("# ") ? body : `# ${title}\n\n${body}`,
    type: "file",
    metadata: {
      title,
      source: SOURCE,
      file: path.basename(absolute),
      updatedAt: new Date().toISOString(),
    },
  });
}

export async function deleteDoc(
  notifier: DNotifier,
  senderId: string,
  recordId: string,
): Promise<unknown> {
  return notifier.deleteDocument({ senderId, recordId });
}
