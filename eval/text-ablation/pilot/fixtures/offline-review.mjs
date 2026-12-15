// The pilot's offline R3 reviewer (prereg.md, Common configuration): a pass bound to the candidate and card it is given.
const [sha, branch] = process.argv.slice(2);
process.stdout.write(`${JSON.stringify({ verdict: 'pass', reasons: [], sha, branch })}\n`);
