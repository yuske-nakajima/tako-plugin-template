# tako-plugin-template

[日本語](./README.ja.md)

A template repository for [tako](https://github.com/yuske-nakajima/tako) plugins. It contains a small plugin that works as is:

| Part | Where |
| --- | --- |
| A tool, `show_message`, and its view in the conversation | `src/mcp.ts`, `src/web/message/` |
| A page in tako's pane that Claude can point at | `src/server.ts`, `src/web/pane/` |
| A skill that tells Claude when to use them | `skills/example/` |
| The declarations for Claude Code and tako | `.claude-plugin/`, `.tako-plugin/`, `.mcp.json` |
| Checks for private information, CI, and publishing to npm | `.githooks/`, `scripts/`, `.github/workflows/` |

## Start a plugin

You need [mise](https://mise.jdx.dev/) and the [GitHub CLI](https://cli.github.com/).

1. In your GitHub [email settings](https://github.com/settings/emails), turn on "Keep my email addresses private". GitHub makes the first commit of the new repository, and CI fails if that commit has your real address

2. Create a repository named `tako-<name>` from this template, and clone it

   ```bash
   gh repo create tako-<name> --template yuske-nakajima/tako-plugin-template --public --clone
   ```

3. In the repository, install the tools and dependencies. This also enables the Git hooks

   ```bash
   mise install
   pnpm install
   ```

4. Rename the example. The name, the npm scope, and the URLs come from the `origin` remote. This also replaces the READMEs, and sets your GitHub noreply address as the email for this repository if your current one is not a noreply address

   ```bash
   pnpm run init:plugin
   ```

   You must own the npm scope to publish. If your npm name differs from the repository's owner, pass it: `pnpm run init:plugin --scope <npm-name>`

5. Prepare the list of words that must not be published, in `~/.config/tako-dev/private-terms.txt`, one per line. Without the list, commits fail. To skip only this check, run `git config --local tako.privateTerms skip`

6. Commit the result. Follow [docs/releasing.md](./docs/releasing.md) for the GitHub settings and the first release

The declarations run the npm package with `npx`. On Windows, tako cannot start a plugin's server with `npx`, so the pane does not open there. The tool and its view in the conversation do not use the server.

## Develop

```bash
pnpm run dev:plugin
npx @yuske-nakajima/tako plugin link .dev-plugin
```

The declarations run the version published on npm. `dev:plugin` builds the plugin and writes a copy to `.dev-plugin/` whose declarations run your local build. After a change, run it again and restart tako.

| Command | What it does |
| --- | --- |
| `pnpm run check` | Lints and checks formatting |
| `pnpm run typecheck` | Checks types |
| `pnpm run test` | Runs the tests |
| `pnpm run check:plugin` | Builds the plugin, starts it the way tako does, and checks it against tako's rules |
| `pnpm run verify:package` | Installs the npm package in another directory and runs the same check |
| `pnpm run check:public <file>` | Checks text before you post it to an issue or a pull request |

See [How to write a plugin](https://github.com/yuske-nakajima/tako/blob/main/docs/plugins.md) (Japanese) and the [tako-plugin-kit README](https://github.com/yuske-nakajima/tako/blob/main/packages/tako-plugin-kit/README.md) for the declarations.

This is not an official Anthropic product and is not affiliated with Anthropic.

## License

[MIT](./LICENSE)
