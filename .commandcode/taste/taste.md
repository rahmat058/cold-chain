# Taste

- Wants documentation/skill files to be self-contained: requirement content should be copied into the matching skill's own doc (e.g. PRD content in the prd-writer doc) rather than referenced from an external source folder that may later be deleted. Confidence: 0.75
- Does not want speculative tooling/config for tools not currently in use — only generate the adapters that are actively needed (e.g. no `.claude`, `.qoder`, `.cursor` folders), adding others later when adopted. Confidence: 0.7
- Prefers grouping files by owning folder (e.g. one folder per skill/topic) over flat directories, and rejects numeric filename prefixes like `1_`/`2_` — names should be plain and self-descriptive, with folders providing the grouping. Confidence: 0.6
- Formatting scripts should cover all markdown in the repo recursively (`../**/*.md`), not just root-level files — a script that leaves nested skill/doc markdown untouched counts as "not formatting the md files". Confidence: 0.6
- Rules and regulations should live as documentation in the relevant `skill-docs` markdown file rather than being enforced by a repo script — a rules-checking script (e.g. `check-structure.mjs` + its npm script) is unwanted; fold its rules into the matching doc and drop the script. Confidence: 0.7
- Prefers taking the latest version of a framework ("nextjs latest") rather than whatever older stack is already scaffolded, and prefers the docs describing the current stack to be updated to match. Confidence: 0.55
