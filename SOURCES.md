This counter is original work written from scratch for this entry
during this session.

- The supplied kit's `RULES.txt` and `competition.yaml`: the task
  specification — what counts as a word (a maximal run of ASCII
  letters, compared case-insensitively, printed lower case), the
  output format and ordering (count descending, ties by word in
  ascending byte order), the file-based interface
  (`/input/<id>.in` to `/output/<id>.out`), and the limits. Followed
  as a specification; no kit code is used in the entry.
- The kit's `program/scorer/main.ts` and its examples were executed
  for validation only; the scorer's code was not used in the
  implementation.
- FNV-1a hashing (Fowler/Noll/Vo): a long-published, public-domain
  hash algorithm, implemented here from its definition (offset basis
  0x811c9dc5, prime 0x01000193) with an additional self-written
  multiply-xor finaliser. No implementation was copied.
- Open addressing with linear probing and a 70% load factor, the
  byte-table case fold, and the bounded top-ten selection are
  standard techniques, implemented here directly.

No code, table, or data from any other word counter, tutorial, or
repository was used. Test inputs and outputs from validation are not
included in the repository.
