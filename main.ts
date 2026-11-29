// Fastest Top-10 Word Counter (make.fun bounty
// u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4).
//
// Reads the single case file in the input directory (/input/<id>.in),
// counts maximal runs of ASCII letters case-insensitively, and writes the
// 10 most frequent words to /output/<id>.out: one `word count` line each,
// count descending, ties broken by word in ascending byte order.
//
// Method: one pass over the input bytes. A 256-entry table folds A-Z to
// a-z and marks every non-letter byte as a separator. While scanning, each
// token accumulates an FNV-1a hash over its folded bytes; at a separator
// the token is looked up in an open-addressing hash table that stores,
// per distinct word, the hash, the offset and length of its first
// occurrence in the input buffer, and its count. No string is allocated
// for any token: equality is decided by comparing the folded bytes of the
// two occurrences in place. The table doubles whenever its load passes
// 70%. Afterwards a single sweep over the table keeps the best ten
// entries (almost every candidate is rejected by one integer comparison
// against the current tenth count), and only those ten words are ever
// materialised as strings, for the output file.
//
// The two runs the grader makes are byte-identical: the program is a
// pure function of the input bytes (no clock, no randomness, no
// iteration-order dependence: the top-ten order is fully decided by
// count and byte order).

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const IN_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function main(): void {
  // The input directory holds exactly one file, the case's <id>.in.
  const names = readdirSync(IN_DIR);
  let inName = '';
  for (const name of names) {
    if (name.endsWith('.in')) {
      inName = name;
      break;
    }
  }
  if (inName === '' && names.length === 1) inName = names[0];
  const id = inName.endsWith('.in') ? inName.slice(0, -3) : inName;

  const buf = readFileSync(join(IN_DIR, inName));
  const n = buf.length;

  // LOW[b]: the lower-case byte value when b is an ASCII letter, else 0.
  const LOW = new Uint8Array(256);
  for (let b = 65; b <= 90; b++) LOW[b] = b + 32;
  for (let b = 97; b <= 122; b++) LOW[b] = b;

  // Open-addressing table of distinct words, probed linearly. The
  // initial capacity is sized from the input length (a token needs at
  // least two bytes: one letter and one separator) so the table rarely
  // has to grow; `members` lists the occupied slots in insertion order
  // so the final sweep touches distinct words, not table slots.
  let cap = 1 << 16;
  while (cap < n / 4 && cap < 1 << 21) cap *= 2;
  let mask = cap - 1;
  let growAt = (cap * 0.7) | 0;
  let hashes = new Uint32Array(cap); // 0 marks an empty slot; stored hashes are forced non-zero
  let offs = new Uint32Array(cap);
  let lens = new Uint32Array(cap);
  let counts = new Uint32Array(cap);
  let members = new Uint32Array(cap);
  let distinct = 0;

  // Folded-byte equality of the words at buf[a..a+len) and buf[b..b+len).
  function eqFold(a: number, b: number, len: number): boolean {
    for (let i = 0; i < len; i++) {
      if (LOW[buf[a + i]] !== LOW[buf[b + i]]) return false;
    }
    return true;
  }

  function grow(): void {
    const ncap = cap * 2;
    const nmask = ncap - 1;
    const nh = new Uint32Array(ncap);
    const no = new Uint32Array(ncap);
    const nl = new Uint32Array(ncap);
    const nc = new Uint32Array(ncap);
    const nm = new Uint32Array(ncap);
    for (let k = 0; k < distinct; k++) {
      const i = members[k];
      const h = hashes[i];
      let j = h & nmask;
      while (nh[j] !== 0) j = (j + 1) & nmask;
      nh[j] = h;
      no[j] = offs[i];
      nl[j] = lens[i];
      nc[j] = counts[i];
      nm[k] = j;
    }
    cap = ncap;
    mask = nmask;
    growAt = (cap * 0.7) | 0;
    hashes = nh;
    offs = no;
    lens = nl;
    counts = nc;
    members = nm;
  }

  // Record one occurrence of the token at buf[start..start+len), whose
  // FNV-1a hash over folded bytes is rawH.
  function flush(start: number, len: number, rawH: number): void {
    let h = rawH;
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
    h = h >>> 0; // unsigned, to compare equal against the Uint32Array's stored values
    if (h === 0) h = 1;
    let idx = h & mask;
    for (;;) {
      const th = hashes[idx];
      if (th === 0) {
        hashes[idx] = h;
        offs[idx] = start;
        lens[idx] = len;
        counts[idx] = 1;
        members[distinct] = idx;
        distinct++;
        if (distinct > growAt) grow();
        return;
      }
      if (th === h && lens[idx] === len && eqFold(offs[idx], start, len)) {
        counts[idx]++;
        return;
      }
      idx = (idx + 1) & mask;
    }
  }

  // The scan: fold and hash letters; flush a token at each separator.
  let start = -1;
  let h = 0x811c9dc5;
  for (let i = 0; i < n; i++) {
    const low = LOW[buf[i]];
    if (low !== 0) {
      if (start < 0) {
        start = i;
        h = 0x811c9dc5;
      }
      h = Math.imul(h ^ low, 0x01000193);
    } else if (start >= 0) {
      flush(start, i - start, h);
      start = -1;
    }
  }
  if (start >= 0) flush(start, n - start, h);

  // Byte order of two stored words, compared on their folded bytes;
  // a word that is a prefix of another sorts first.
  function cmpWord(aOff: number, aLen: number, bOff: number, bLen: number): number {
    const m = aLen < bLen ? aLen : bLen;
    for (let i = 0; i < m; i++) {
      const d = LOW[buf[aOff + i]] - LOW[buf[bOff + i]];
      if (d !== 0) return d;
    }
    return aLen - bLen;
  }

  // Keep the best ten slots, best first: count descending, then word
  // ascending. The list stays sorted, so its last element is the one a
  // candidate must beat.
  const top: number[] = [];
  function consider(idx: number): void {
    const c = counts[idx];
    if (top.length === 10) {
      const worst = top[9];
      if (c < counts[worst]) return;
      if (c === counts[worst] && cmpWord(offs[idx], lens[idx], offs[worst], lens[worst]) >= 0) return;
    }
    let pos = top.length;
    while (pos > 0) {
      const p = top[pos - 1];
      if (counts[p] > c) break;
      if (counts[p] === c && cmpWord(offs[p], lens[p], offs[idx], lens[idx]) < 0) break;
      pos--;
    }
    top.splice(pos, 0, idx);
    if (top.length > 10) top.pop();
  }
  for (let k = 0; k < distinct; k++) consider(members[k]);

  let out = '';
  for (const idx of top) {
    const o = offs[idx];
    const word = buf.toString('latin1', o, o + lens[idx]).toLowerCase();
    out += word + ' ' + counts[idx] + '\n';
  }

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, id + '.out'), out);
}

main();
