# Quickstart: from install to a first pull request

Run these commands in order in the repository (card T1-INIT-PROFILE). The list below the block states what each step needs and does.

```bash
npm i -D github:Asun28/AIDLC
npx --no-install aidlc init --profile claude-github --reviewer-model <model id>
npx --no-install aidlc doctor
npx --no-install aidlc goal new "<request>"
npx --no-install aidlc run --goal <goal id>
npx --no-install aidlc card next <card id> --goal <goal id>
```

1. Install: the machine needs Node 22.18 or newer, git 2.45 or newer, `gh` signed in to the host of the repository, and the `claude` CLI. The install is a git dependency, and it builds `dist/` while it installs.
2. Init: you choose the reviewer model. `--reviewer-model` takes a model id that the `claude` CLI accepts for `--model`. Init writes it into `formalReview.command` and `formalReview.reviewer`, and aidlc names no model. Without the option, init exits 1 and writes nothing. The profile also sets `gateRequired` to `true`, so every block verdict of the formal review keeps the card from shipping.
3. Hooks: with the package installed this way, the hook command in the committed `.claude/settings.json` is `node node_modules/aidlc/bin/aidlc-hook.js`, so a teammate needs `npm install` and nothing else. In a repository where aidlc is not installed as a package and `aidlc init` runs from a CLI elsewhere, the hook entries go to `.claude/settings.local.json`, which is not committed, and each teammate runs `aidlc init` once.
4. After init, edit `aidlc.config.json`: set `repository` to `<owner>/<name>`, and list in `github.requiredChecks` the check names that the CI of the repository reports. Then commit the files init wrote and push them to the base branch, because card branches start from `origin/<base>`. In a git repository, a session can edit `aidlc.config.json` until you `git add` it. After that, change it on a card branch or edit it yourself ([Hooks](OPERATIONS.md#hooks)).
5. Doctor: `aidlc doctor` shows the toolchain, with the installed git version on its `git` line, the configuration and the `hookCommand` line.
6. Goal: `aidlc goal new` prints the goal id. `aidlc run` drives the goal with Claude Code until a directive needs a person or the shipping boundary is reached, and prints the pending directive.
7. Ship: at the shipping boundary, `aidlc card next` runs the `github` ship path. It pushes the card branch, opens the pull request, waits for the checks and merges.
