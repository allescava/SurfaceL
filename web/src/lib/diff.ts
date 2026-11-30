// Word-level diff (LCS) between the user's text and the improved text.

export interface Token {
  op: "eq" | "ins" | "del";
  t: string;
  /** Offset in the improved text (not set for deleted tokens). */
  start: number;
  word: boolean;
  space: boolean;
}

const TOKEN_RE = /\s+|[\p{L}\p{N}_]+(?:['’\-][\p{L}\p{N}_]+)*|[^\s]/gu;
const tokenize = (s: string): string[] => s.match(TOKEN_RE) ?? [];
export const isWord = (t: string): boolean => /[\p{L}\p{N}]/u.test(t);
export const isSpace = (t: string): boolean => /^\s+$/.test(t);

type Op = { op: Token["op"]; t: string };

function diff(aText: string, bText: string): Op[] {
  const a = tokenize(aText), b = tokenize(bText);
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const A = a.slice(pre, a.length - suf), B = b.slice(pre, b.length - suf);
  const ops: Op[] = a.slice(0, pre).map((t) => ({ op: "eq", t }));
  const n = A.length, m = B.length;
  if ((n + 1) * (m + 1) > 6e6) {
    // Too big to diff cheaply: show without highlights.
    for (const t of B) ops.push({ op: "eq", t });
  } else {
    const W = m + 1, dp = new Int32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i * W + j] = A[i] === B[j] ? dp[(i + 1) * W + j + 1]! + 1 : Math.max(dp[(i + 1) * W + j]!, dp[i * W + j + 1]!);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { ops.push({ op: "eq", t: B[j]! }); i++; j++; }
      else if (dp[(i + 1) * W + j]! >= dp[i * W + j + 1]!) ops.push({ op: "del", t: A[i++]! });
      else ops.push({ op: "ins", t: B[j++]! });
    }
    while (i < n) ops.push({ op: "del", t: A[i++]! });
    while (j < m) ops.push({ op: "ins", t: B[j++]! });
  }
  for (const t of b.slice(b.length - suf)) ops.push({ op: "eq", t });
  return ops;
}

/** Tokens to render plus the number of changed spans. */
export function buildTokens(base: string, output: string): { tokens: Token[]; changes: number } {
  const tokens: Token[] = [];
  let offset = 0, changes = 0, inChange = false;
  for (const { op, t } of diff(base, output)) {
    const space = isSpace(t);
    if (op === "del") {
      if (space) continue; // deleted whitespace is noise
      tokens.push({ op, t, start: -1, word: false, space });
      if (!inChange) { changes++; inChange = true; }
      continue;
    }
    tokens.push({ op, t, start: offset, word: isWord(t), space });
    offset += t.length;
    if (op === "ins" && !space) { if (!inChange) { changes++; inChange = true; } }
    else if (!space) inChange = false;
  }
  return { tokens, changes };
}
