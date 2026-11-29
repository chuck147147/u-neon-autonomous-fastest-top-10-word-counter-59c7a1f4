[![make.fun · u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)
[![rank](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/chuck147147/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/rank.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)
[![reward](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/chuck147147/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/reward.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)

An original, dependency-free top-10 word counter for Node 22, built for
speed. It reads the one case file in the input directory
(`/input/<id>.in`), counts maximal runs of ASCII letters
case-insensitively, and writes the ten most frequent words to
`/output/<id>.out`, one `word count` line each: count descending, ties
broken by word in ascending byte order.

How it works:

- One pass over the input bytes. A 256-entry table folds A-Z to a-z and
  marks every other byte (digits, punctuation, whitespace, NUL, bytes of
  128 and above) as a separator.
- While scanning, each token accumulates an FNV-1a hash over its folded
  bytes. At a separator the token is looked up in an open-addressing
  hash table that stores, per distinct word, the mixed hash, the offset
  and length of its first occurrence in the input buffer, and its
  count. No string is allocated for any token: two occurrences are the
  same word exactly when their folded bytes agree, compared in place in
  the buffer.
- The table's initial capacity is sized from the input length and it
  doubles whenever its load passes 70%. A member list records the
  occupied slots so the final sweep touches distinct words only.
- The top ten are kept in a small sorted list during one sweep over the
  distinct words; almost every candidate is rejected by a single
  integer comparison against the current tenth count. Only the ten
  winning words are ever materialised as strings, for the output.

The program is a pure function of the input bytes — no clock, no
randomness, no iteration-order dependence — so repeated runs write
identical bytes.

Run with standard-library-only Node:

```sh
MAKEFUN_INPUT_DIR=/path/to/input MAKEFUN_OUTPUT_DIR=/path/to/output node main.ts
```

Defaults are `/input` and `/output`.

Validation: the kit's six public examples match the reference outputs
byte for byte, and the kit's own scorer (`program/scorer/main.ts`)
scores them 6/6. A slower independent reference implementation
(regular-expression tokenisation, a plain `Map`, a full sort) agrees
byte for byte on a generated campaign modelled on the hidden tests:
Zipf natural text at 50 KB / 1 MiB / 5 MiB in mixed case, 60,000 and
250,000 distinct random words, text dense with non-ASCII bytes
(accents, Greek, Cyrillic, CJK, emoji, the Kelvin, Angstrom and Ohm
signs, the long s, raw bytes of 128 and above inside words), thousands
of words tied at the tenth place's count, 1000-letter words differing
only in a last or middle letter, random byte soup, and the degenerate
inputs (empty, no letters, one word, separators only, CRLF, a trailing
word with no separator).

Local timings on a shared, throttled VM (Node startup alone measures
~0.14 s of user CPU here and is charged to every entry alike; the
grader nets out a do-nothing control): about 0.25 s user CPU in total
for a 5 MiB natural text and for a 1.8 MiB text of 250,000 distinct
words, against per-case caps of 2.2 s and 2.4 s on the graders.
