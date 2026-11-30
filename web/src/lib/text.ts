/** Start/end offsets of the sentence that contains `pos`. */
export function sentenceRange(text: string, pos: number): [number, number] {
  const at = (i: number): string => text.charAt(i);
  let s = pos;
  while (s > 0 && !/[.!?\n]/.test(at(s - 1))) s--;
  while (s < pos && /\s/.test(at(s))) s++;
  let e = pos;
  while (e < text.length && !/[.!?\n]/.test(at(e))) e++;
  while (e < text.length && /[.!?…"'”’)\]]/.test(at(e))) e++;
  return [s, e];
}

export const replaceRange = (text: string, from: number, to: number, insert: string): string =>
  text.slice(0, from) + insert + text.slice(to);

export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(" ");
