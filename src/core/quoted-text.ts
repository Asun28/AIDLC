/** The characters that move a cursor, end a line or reorder text and that JSON can leave raw: controls, format characters, line and paragraph separators. */
const RAW_MARKS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** `text` with each raw mark written as a `\u` escape, so a terminal acts on none of them; every other character stays as it is. */
export function escapeMarks(text: string): string {
  return text.replace(RAW_MARKS, (mark) => mark.split('').map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`).join(''));
}

/** Text from outside the repository, for a message: a JSON string of its first `max` characters with no raw mark in it, then `...` when the text is longer. */
export function quotedText(text: string, max = 80): string {
  const characters = [...text];
  const quoted = escapeMarks(JSON.stringify(characters.slice(0, max).join('')));
  return characters.length > max ? `${quoted}...` : quoted;
}
