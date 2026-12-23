/** The characters that move a cursor, end a line or reorder text and that JSON can leave raw: controls, format characters, line and paragraph separators. */
const RAW_MARKS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
const MAX_CHARACTERS = 80;

/** Text from outside the repository, for a message: a JSON string of its first 80 characters with no raw mark in it, then `...` when the text is longer. */
export function quotedText(text: string): string {
  const characters = [...text];
  const quoted = JSON.stringify(characters.slice(0, MAX_CHARACTERS).join('')).replace(RAW_MARKS, (mark) => mark.split('').map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`).join(''));
  return characters.length > MAX_CHARACTERS ? `${quoted}...` : quoted;
}
