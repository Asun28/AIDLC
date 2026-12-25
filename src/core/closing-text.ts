/** `text` without the characters of `chars` that close it. The scan starts at the end and stops at the first other character. */
export function withoutClosing(text: string, chars: string): string {
  let end = text.length;
  while (end > 0 && chars.includes(text.charAt(end - 1))) end--;
  return text.slice(0, end);
}
