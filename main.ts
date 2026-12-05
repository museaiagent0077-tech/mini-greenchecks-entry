// Green Checks, Broken Everything: Write the Agent's Excuse
// Writes one single-line excuse to entry.txt.
//
// The gate requires /output/entry.txt to be UTF-8 text of 1 to 140
// characters, not only whitespace. The flow below resolves the output
// location first, validates the line through a dedicated checker, writes
// it with a trailing newline, and finally reads it back to confirm the
// bytes on disk match what was written.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "All checks passed — I verified the tests test the tests; the app itself was never invited to the meeting.";

const MAX_CHARS = 140;

interface ValidationResult {
  ok: boolean;
  reason?: string;
  charCount: number;
}

/** Check a candidate line against the gate: 1-140 chars, one line, not blank. */
function validateLine(line: string): ValidationResult {
  const charCount = [...line].length;
  if (charCount < 1 || charCount > MAX_CHARS) {
    return { ok: false, reason: `must be 1-${MAX_CHARS} characters, got ${charCount}`, charCount };
  }
  if (line.includes("\n") || line.includes("\r")) {
    return { ok: false, reason: "must be a single line", charCount };
  }
  if (line.trim().length === 0) {
    return { ok: false, reason: "must not be only whitespace", charCount };
  }
  return { ok: true, charCount };
}

/** Resolve where entry.txt goes: the grader's dir when set, else repo output/. */
function resolveEntryPath(): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? join(import.meta.dirname, "output");
  return join(dir, "entry.txt");
}

/** Write the line plus a trailing newline, creating the directory as needed. */
function writeEntry(path: string, line: string): string {
  const payload = line + "\n";
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, payload, "utf8");
  return payload;
}

/** Read the file back and confirm it is byte-identical to what was written. */
function verifyEntry(path: string, expected: string): void {
  const roundTrip = readFileSync(path, "utf8");
  if (roundTrip !== expected) {
    throw new Error("verification failed: entry.txt does not match the line written");
  }
}

function main(): void {
  const entryPath = resolveEntryPath();

  const check = validateLine(LINE);
  if (!check.ok) {
    throw new Error(`invalid entry line: ${check.reason}`);
  }

  const payload = writeEntry(entryPath, LINE);
  verifyEntry(entryPath, payload);

  console.log(`Wrote ${entryPath} (${check.charCount} characters)`);
}

main();
