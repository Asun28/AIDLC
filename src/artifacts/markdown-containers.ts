// The list items and block quotes of Markdown lines, read in order (issue 1418).
// RED stand-in: each line unchanged, every container continued.
export function markdownContainers(): (bare: string, literal: boolean) => { content: string; continued: boolean } {
  return (bare) => ({ content: bare, continued: true });
}
