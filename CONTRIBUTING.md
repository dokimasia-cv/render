# Contributing

Issues and pull requests are welcome.

1. `bun install`
2. Make the change, with a test if it changes behaviour.
3. `bun run typecheck && bun test && bun run build`

New presets: add an object to `PRESETS` in `src/template.ts`. Keep it one column. Say in the pull request whether it is for resumes or CVs, and attach a render of a made-up resume.

Security issues: see the [security policy](https://github.com/dokimasia-cv/.github/blob/main/SECURITY.md). Don't open a public issue.
