import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const check = process.argv.includes("--check");

const read = (path) => readFileSync(join(root, path), "utf8").trimEnd();
const sortNames = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const nextManagedNames = ["nextjs-agent-rules", "nextjs-agent-upgrade", "nextjs-agent-feedback"];

const preserveNextManagedBlocks = (content, relativePath) => {
  const absolute = join(root, relativePath);
  if (!existsSync(absolute)) return content;
  const existing = readFileSync(absolute, "utf8");
  const blocks = nextManagedNames
    .map((name) => existing.match(new RegExp(`<!-- BEGIN:${name} -->[\\s\\S]*?<!-- END:${name} -->`))?.[0])
    .filter(Boolean);
  return blocks.length > 0 ? `${content.trimEnd()}\n\n${blocks.join("\n\n")}\n` : content;
};

const alwaysDir = join(root, "rules", "always");
const alwaysFiles = readdirSync(alwaysDir)
  .filter((file) => file.endsWith(".md"))
  .sort()
  .map((file) => `rules/always/${file}`);

const always = alwaysFiles.map((file) => read(file)).join("\n\n");
const frontendRule = read("rules/scoped/frontend.md");
const backendRule = read("rules/scoped/backend.md");

const parseFrontmatter = (content, source) => {
  const match = content.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) throw new Error(`Missing frontmatter in ${source}`);
  const lines = match[1].split("\n");
  const meta = {};
  for (const line of lines) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  if (!meta.name) throw new Error(`Missing name in frontmatter of ${source}`);
  if (!meta.description) throw new Error(`Missing description in frontmatter of ${source}`);
  return meta;
};

const collectSkills = () => {
  const skills = [];
  const skillRoots = ["skills"];
  for (const skillRoot of skillRoots) {
    const skillsDir = join(root, skillRoot);
    const dirs = readdirSync(skillsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .sort((a, b) => sortNames(a.name, b.name));
    for (const dir of dirs) {
      const source = `${skillRoot}/${dir.name}/SKILL.md`;
      const content = read(source);
      const meta = parseFrontmatter(content, source);
      if (meta.name !== dir.name) {
        throw new Error(`Skill name "${meta.name}" must match folder "${dir.name}" (${source})`);
      }
      skills.push({ name: meta.name, description: meta.description, content });
    }
  }
  return skills.sort((a, b) => sortNames(a.name, b.name));
};

const requiredPaths = [
  "skills/prd-writer/PRD.md",
  "skills/architecture-writer/ARCHITECTURE.md",
  "skills/backend-writer/DATABASE.md",
  "skills/api-spec-writer/API.md",
  "skills/agents-writer/AGENTS.md",
  "skills/readme-writer/README.md",
  "skills/plan-writer/PLAN.md",
  "skills/setup-guide-writer/SETUP.md",
  "skills/features-writer/FEATURES.md",
  "skills/integrations-writer/INTEGRATIONS.md",
  "skills/testing-writer/TESTING.md",
  "skills/debugging-writer/DEBUGGING.md",
  "frontend/skill-docs/design-system-writer/DESIGN.md",
  "frontend/skill-docs/design-system-writer/assets/public/brand/coldchain-logo.svg",
  "frontend/skill-docs/design-system-writer/assets/public/brand/coldchain-mark.svg",
  "frontend/skill-docs/design-system-writer/assets/public/brand/coldchain-logo-white.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/dashboard.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/shipments.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/truck.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/bookings.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/rescue-planner.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/alerts.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/reports.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/settings.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/snowflake.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/temperature-warning.svg",
  "frontend/skill-docs/design-system-writer/assets/public/icons/map-pin.svg",
  "frontend/skill-docs/design-system-writer/assets/website-mockup-images/ColdChain Logistics Dashboard Mockup-1.png",
  "frontend/skill-docs/design-system-writer/assets/website-mockup-images/ColdChain Logistics Platform Mockup-2.png",
  "frontend/skill-docs/design-system-writer/assets/website-mockup-images/ColdChain Pro_ Landing Page and Operations Dashboard-3.png",
];

const missingRequired = requiredPaths.filter((path) => !existsSync(join(root, path)));
if (missingRequired.length > 0) {
  console.error(
    `Required skill output docs/assets missing (${missingRequired.length}):\n` +
      missingRequired.map((path) => `  - ${path}`).join("\n"),
  );
  process.exit(1);
}

const header = (title, scope) =>
  `# ${title}\n\n<!-- Generated by scripts/sync-agent-rules.mjs. Edit the source files in rules/ or skills/<name>/SKILL.md, then run scripts/sync-agent-rules.sh. -->\n\n` +
  `Scope: ${scope}. These rules apply to Command Code and any other coding agent reading this repository.`;

const overview = `## Project overview

ColdChain Pro is a B2B cold-chain cargo capacity and emergency re-allocation platform. TypeScript everywhere: Next.js latest (App Router) + React 19 frontend under frontend/ and Express + Prisma + PostgreSQL backend under backend/. Start the full stack with \`docker compose up --build\` from the repository root.

Project requirement docs live under \`skills/\`. Frontend conventions: \`frontend/skill-docs/\`. Backend conventions: \`backend/README.md\`, \`backend/skill-docs/\`.

## Commands

- Repo root: \`docker compose up --build\`
- Frontend (\`frontend/\`): \`pnpm dev\`, \`pnpm typecheck\`, \`pnpm lint\`, \`pnpm format:check\`, \`pnpm test\`, \`pnpm build\`
- Backend (\`backend/\`): \`pnpm dev\`, \`pnpm typecheck\`, \`pnpm format:check\`, \`pnpm test\`, \`pnpm build\`, \`pnpm prisma:migrate\`, \`pnpm db:seed\`
- Agent adapter sync: \`scripts/sync-agent-rules.sh\` and \`scripts/sync-agent-rules.sh --check\``;

const skills = collectSkills();

const skillList = (list) =>
  `## Available skills\n\n` +
  list.map((skill) => `- \`${skill.name}\` — ${skill.description}`).join("\n") +
  `\n\nSkill sources live in \`skills/<name>/SKILL.md\`; each writer skill keeps its output doc (without numeric prefix) beside \`SKILL.md\`, and the design-system writer's \`DESIGN.md\` + assets live under \`frontend/skill-docs/design-system-writer/\`. Generated copies live in \`.commandcode/skills/<name>/SKILL.md\` and contain only \`SKILL.md\`; never edit generated copies.`;

const rootAgents =
  `${header("ColdChain Pro — Agent Rules", "repository root")}\n\n${overview}\n\n` +
  `## Shared rules (all folders)\n\n${always}\n\n` +
  `## Frontend rules (frontend/**)\n\n${frontendRule}\n\n` +
  `## Backend rules (backend/**)\n\n${backendRule}\n\n${skillList(skills)}\n`;

const frontendAgents = preserveNextManagedBlocks(
  `${header("ColdChain Pro — Frontend Rules", "frontend/**")}\n\n${overview}\n\n` +
    `## Shared rules (all folders)\n\n${always}\n\n` +
    `## Frontend rules (frontend/**)\n\n${frontendRule}\n\n${skillList(skills)}\n`,
  "frontend/AGENTS.md",
);

const backendAgents =
  `${header("ColdChain Pro — Backend Rules", "backend/**")}\n\n${overview}\n\n` +
  `## Shared rules (all folders)\n\n${always}\n\n` +
  `## Backend rules (backend/**)\n\n${backendRule}\n\n${skillList(skills)}\n`;

const expected = new Map([
  ["AGENTS.md", rootAgents],
  ["frontend/AGENTS.md", frontendAgents],
  ["backend/AGENTS.md", backendAgents],
]);

const skillTargets = [".commandcode/skills"];

for (const target of skillTargets) {
  for (const skill of skills) {
    expected.set(`${target}/${skill.name}/SKILL.md`, `${skill.content}\n`);
  }
}

const drift = [];

const writeOrCompare = (relativePath, content) => {
  const absolute = join(root, relativePath);
  if (check) {
    if (!existsSync(absolute) || readFileSync(absolute, "utf8") !== content) {
      drift.push(relativePath);
    }
    return;
  }
  mkdirSync(join(absolute, ".."), { recursive: true });
  writeFileSync(absolute, content, "utf8");
};

const collectEntries = (target, base, rel = "") => {
  const entries = [];
  for (const entry of readdirSync(base, { withFileTypes: true }).sort((a, b) => sortNames(a.name, b.name))) {
    const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
    entries.push(`${target}/${nextRel}`);
    if (entry.isDirectory()) {
      entries.push(...collectEntries(target, join(base, entry.name), nextRel));
    }
  }
  return entries;
};

if (!check) {
  for (const target of skillTargets) {
    rmSync(join(root, target), { recursive: true, force: true });
  }
}

for (const [relativePath, content] of expected) {
  writeOrCompare(relativePath, content);
}

if (check) {
  for (const target of skillTargets) {
    const dir = join(root, target);
    const expectedEntries = new Set();
    for (const relativePath of expected.keys()) {
      if (!relativePath.startsWith(`${target}/`)) continue;
      const parts = relativePath.slice(target.length + 1).split("/");
      let prefix = target;
      for (const part of parts) {
        prefix += `/${part}`;
        expectedEntries.add(prefix);
      }
    }

    if (!existsSync(dir)) {
      drift.push(target);
      continue;
    }

    const actualEntries = collectEntries(target, dir);
    for (const actual of actualEntries) {
      if (!expectedEntries.has(actual)) {
        drift.push(actual);
      }
    }
  }

  if (drift.length > 0) {
    const uniqueDrift = [...new Set(drift)];
    console.error(`Agent adapters out of date (${uniqueDrift.length}):\n` + uniqueDrift.map((p) => `  - ${p}`).join("\n"));
    console.error("Run scripts/sync-agent-rules.sh to regenerate them.");
    process.exit(1);
  }
  console.log("Agent adapters are up to date.");
} else {
  console.log(`Synced ${expected.size} generated adapter files and ${skills.length} skills across ${skillTargets.length} tool skill folders.`);
}
