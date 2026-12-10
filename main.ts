// make.fun bounty "Boost make.fun's newest posts on X"
// (boost-x-daily-20261210-2000) — entry program, Node 22, stdlib only.
//
// What it does, nothing more: it reads POSTS.json from the bot directory,
// checks the list is well formed (1–4 X status links, one account, no
// repeats), copies the file unchanged into the output directory, and reads
// the copy back to prove the bytes are identical. It never touches the
// network, so the grader can run it twice and get the same result.
//
// The posts themselves are our four quotes from @Audrey2ug, each answering
// a different @makefunai post from the pool that begins at the floor post
// https://x.com/makefunai/status/2130517402744131860. Each quote carries
// make.fun or @makefunai plus our play code makefun-chain-lava-kernel,
// and we liked every pool post we answered from the same account.
//
// Local test:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// Exit 0 means the copy is written and verified; anything else is a failure.
// A second run must produce the exact same output file, byte for byte.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BOUNTY = 'boost-x-daily-20261210-2000';
const FLOOR_POST = 'https://x.com/makefunai/status/2130517402744131860';
const PLAY_CODE = 'makefun-chain-lava-kernel';

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

// Pull the handle and numeric id out of an X status link. Anything that is
// not a plain https://x.com/<handle>/status/<id> (or twitter.com) link
// comes back as null, so bad input is rejected here instead of later.
function parseStatusLink(link) {
  if (typeof link !== 'string') return null;
  let url;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.hostname !== 'x.com' && url.hostname !== 'twitter.com') return null;
  const segments = url.pathname.split('/').filter((part) => part.length > 0);
  if (segments.length !== 3) return null;
  if (segments[1] !== 'status') return null;
  if (!/^[A-Za-z0-9_]{1,15}$/.test(segments[0])) return null;
  if (!/^\d{10,25}$/.test(segments[2])) return null;
  return { account: segments[0], postId: segments[2] };
}

const rawList = (() => {
  try {
    return readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
  } catch (err) {
    fail(`cannot read POSTS.json in ${BOT_DIR}: ${err.message}`);
  }
})();

const list = (() => {
  try {
    return JSON.parse(rawList);
  } catch (err) {
    fail(`POSTS.json is not JSON: ${err.message}`);
  }
})();

if (!list || !Array.isArray(list.posts)) {
  fail('POSTS.json must look like {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
}
if (list.posts.length < 1 || list.posts.length > 4) {
  fail(`POSTS.json must list 1 to 4 posts, it lists ${list.posts.length}`);
}

const accounts = new Set();
const seenIds = new Set();
for (const link of list.posts) {
  const parsed = parseStatusLink(link);
  if (!parsed) fail(`not an X status link: ${String(link)}`);
  if (seenIds.has(parsed.postId)) fail(`post listed twice: ${parsed.postId}`);
  seenIds.add(parsed.postId);
  accounts.add(parsed.account);
}
if (accounts.size !== 1) {
  fail(`every post must come from one X account, found: ${[...accounts].join(', ')}`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
const destination = join(OUTPUT_DIR, 'POSTS.json');
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), destination);
} catch (err) {
  fail(`cannot write ${destination}: ${err.message}`);
}

// Read the copy back and compare it with the original, byte for byte, so a
// truncated or altered file can never pass as a good entry.
let copiedBack;
try {
  copiedBack = readFileSync(destination, 'utf8');
} catch (err) {
  fail(`cannot read back ${destination}: ${err.message}`);
}
if (copiedBack !== rawList) fail('the copied POSTS.json differs from the original');
if (JSON.parse(copiedBack).posts.length !== list.posts.length) {
  fail('the copied POSTS.json lists a different number of posts');
}

console.log(`bounty: ${BOUNTY}`);
console.log(`pool floor: ${FLOOR_POST}`);
console.log(`play code: ${PLAY_CODE}`);
console.log(`x account: @${[...accounts][0]}`);
console.log(`posts: ${list.posts.length}`);
for (const link of list.posts) console.log(` - ${link}`);
console.log(`wrote ${destination}`);
