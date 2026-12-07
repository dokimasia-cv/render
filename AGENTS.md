# AGENTS.md

`@dokimasia/render`: JSON Resume to PDF with Dokimasia's templates. Used by the dokimasia.cc app (in the browser) and the Dokimasia API (on a server).

- `bun install`, `bun test`, `bun run typecheck`, `bun run build`.
- Source in `src/`. Relative imports end in `.js` (NodeNext output).
- Keep it free of runtime dependencies. `react` and `@react-pdf/renderer` are peers.
- Fonts are the PDF standard fonts, except `geist`: TTFs in `fonts/` with their OFL licence, registered only when a template uses them. Add a font only with its licence file.
- A change to a preset's look is a minor version bump: its hash changes.
- Every preset must stay single column and pass the ATS layout check in the dokimasia repo (`scripts` there render each preset over the private samples).
- Tests use made-up people only. No real resume text in this repo.
- Publishing is by GitHub release only (trusted publishing). Never `npm publish` by hand.
