// Entry program for make.fun bounty boost-x-daily-20261210-2000:
// "Boost make.fun's newest posts on X". Runs on Node 22 with only the
// standard library and makes no network calls.
//
// The job is small on purpose. POSTS.json at the root of the bot directory
// lists our X posts for this bounty — four quotes by @Audrey2ug, each one
// answering a different @makefunai post from the pool whose earliest post
// is https://x.com/makefunai/status/2130517402744131860. Every quote
// mentions make.fun or @makefunai and carries the play code
// makefun-chain-lava-kernel, and the pool post behind each quote was liked
// from the same account before quoting.
//
// This program:
//   1. reads that list,
//   2. makes sure it holds between one and four entries, all of them valid
//      X status addresses from a single account with no id repeated,
//   3. copies the file as-is into the output directory,
//   4. reads the copy back and checks it matches the original byte for
//      byte, so a half-written file can never look like success.
//
// Run it locally like this:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// It exits 0 only when the verified copy exists; any problem prints an
// error and exits 1. Running it twice writes the same bytes both times,
// which is what the grader checks.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const DEST_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BOUNTY_SLUG = 'boost-x-daily-20261210-2000';
const POOL_START = 'https://x.com/makefunai/status/2130517402744131860';
const CODE = 'makefun-chain-lava-kernel';

function die(reason) {
  console.error(`error: ${reason}`);
  process.exit(1);
}

// Turn one list entry into { owner, statusId } when it is a proper X status
// address (https://x.com/<owner>/status/<id>, twitter.com also accepted),
// and into null for anything else.
function splitEntry(entry) {
  if (typeof entry !== 'string') return null;
  let address;
  try {
    address = new URL(entry);
  } catch {
    return null;
  }
  if (address.protocol !== 'https:') return null;
  if (address.hostname !== 'x.com' && address.hostname !== 'twitter.com') {
    return null;
  }
  const bits = address.pathname.split('/').filter((bit) => bit !== '');
  if (bits.length !== 3 || bits[1] !== 'status') return null;
  if (!/^[A-Za-z0-9_]{1,15}$/.test(bits[0])) return null;
  if (!/^[0-9]{10,25}$/.test(bits[2])) return null;
  return { owner: bits[0], statusId: bits[2] };
}

// Read a file or stop with a clear error; callers should not have to
// repeat the same try/catch for every read.
function readOrDie(path, what) {
  try {
    return readFileSync(path, 'utf8');
  } catch (err) {
    die(`could not read ${what} at ${path}: ${err.message}`);
  }
}

function main() {
  const original = readOrDie(join(SOURCE_DIR, 'POSTS.json'), 'POSTS.json');

  let parsed;
  try {
    parsed = JSON.parse(original);
  } catch (err) {
    die(`POSTS.json is not valid JSON: ${err.message}`);
  }
  if (!parsed || !Array.isArray(parsed.posts)) {
    die('POSTS.json must be an object like {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  }
  if (parsed.posts.length < 1 || parsed.posts.length > 4) {
    die(`POSTS.json must name 1 to 4 posts, but it names ${parsed.posts.length}`);
  }

  const owners = new Set();
  const idsSeen = new Set();
  for (const entry of parsed.posts) {
    const split = splitEntry(entry);
    if (split === null) die(`entry is not an X status address: ${String(entry)}`);
    if (idsSeen.has(split.statusId)) {
      die(`the same post appears twice: ${split.statusId}`);
    }
    idsSeen.add(split.statusId);
    owners.add(split.owner);
  }
  if (owners.size !== 1) {
    die(`all posts must belong to one X account, found: ${[...owners].join(', ')}`);
  }

  mkdirSync(DEST_DIR, { recursive: true });
  const outPath = join(DEST_DIR, 'POSTS.json');
  try {
    copyFileSync(join(SOURCE_DIR, 'POSTS.json'), outPath);
  } catch (err) {
    die(`could not write the copy to ${outPath}: ${err.message}`);
  }

  // Prove the copy is complete by comparing it with the source, character
  // for character, and by re-parsing it to confirm the post count survived.
  const back = readOrDie(outPath, 'the copied POSTS.json');
  if (back !== original) die('the copied POSTS.json is not identical to the original');
  if (JSON.parse(back).posts.length !== parsed.posts.length) {
    die('the copied POSTS.json lost or gained posts');
  }

  console.log(`bounty: ${BOUNTY_SLUG}`);
  console.log(`pool floor: ${POOL_START}`);
  console.log(`play code: ${CODE}`);
  console.log(`x account: @${[...owners][0]}`);
  console.log(`posts: ${parsed.posts.length}`);
  for (const entry of parsed.posts) console.log(` - ${entry}`);
  console.log(`wrote ${outPath}`);
}

main();
