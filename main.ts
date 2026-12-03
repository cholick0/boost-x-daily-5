// Boost X entry program for make.fun bounty boost-x-daily-20261203-0800.
//
// The entry itself is the list of X post addresses in POSTS.json, which the
// house reads straight from this repository. This program's only job is to
// place an exact copy of that file into the output directory so the grader
// can run it twice and compare bytes. It validates the file's shape first
// and refuses to copy anything malformed: every listed address must be an
// X post address of the form the bounty accepts (x.com or twitter.com,
// a handle or the /i/web/ form, and a digits-only status id).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message: string): never {
  throw new Error(message);
}

const POST_ADDRESS =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:[A-Za-z0-9_]{1,15}\/status\/\d+|i\/web\/status\/\d+)(?:[?#]\S*)?$/;

function checkPostsShape(parsed: unknown): void {
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail("POSTS.json must be a JSON object");
  }
  const record = parsed as Record<string, unknown>;
  const posts = record["posts"];
  if (!Array.isArray(posts)) {
    fail('POSTS.json must carry a "posts" array');
  }
  if (posts.length > 4) {
    fail(`POSTS.json lists ${posts.length} posts; at most 4 are allowed`);
  }
  for (let index = 0; index < posts.length; index += 1) {
    const item: unknown = posts[index];
    if (typeof item !== "string" || item.length === 0) {
      fail(`posts[${index}] must be a non-empty string URL`);
    }
    if (item !== item.trim()) {
      fail(`posts[${index}] must not carry leading or trailing whitespace`);
    }
    if (!POST_ADDRESS.test(item)) {
      fail(
        `posts[${index}] is not an X post address ` +
          `(expected https://x.com/<handle>/status/<id>): ${item}`,
      );
    }
  }
}

async function main(): Promise<void> {
  const sourcePath = join(botDir, "POSTS.json");
  const rawBytes = await readFile(sourcePath);

  // Tolerate a UTF-8 byte-order mark when reading, while still copying the
  // file's original bytes untouched.
  const text = rawBytes.toString("utf8").replace(/^﻿/, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  checkPostsShape(parsed);

  await mkdir(outputDir, { recursive: true });
  await writeFile(join(outputDir, "POSTS.json"), rawBytes);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`error: ${message}\n`);
  process.exitCode = 1;
});
