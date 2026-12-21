// RED stand-in: the export the test imports, with no detection.
export type CardIdComment = { line: number; id: string };
export function findCardIdComments(_text: string): CardIdComment[] {
  return [];
}
