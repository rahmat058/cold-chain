import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const check = process.argv.includes("--check");

const read = (path) => readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n").trimEnd();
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
const alwaysRuleNames = readdirSync(alwaysDir)
  .filter((file) => file.endsWith(".md"))
  .sort(sortNames);
const alwaysFiles = alwaysRuleNames.map((file) => `rules/always/${file}`);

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
  const skillRoot = ".commandcode/skills";
  const duplicateSkillDocs = readdirSync(join(root, "skills"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(root, "skills", d.name, "SKILL.md")))
    .map((d) => `skills/${d.name}/SKILL.md`)
    .sort(sortNames);
  if (duplicateSkillDocs.length > 0) {
    throw new Error(
      `Duplicate SKILL.md files found under skills/ (keep skills in ${skillRoot}/ only):\n` +
        duplicateSkillDocs.map((path) => `  - ${path}`).join("\n"),
    );
  }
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
  return skills.sort((a, b) => sortNames(a.name, b.name));
};

const parseAgent = (source) => {
  const content = read(source);
  const match = content.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) throw new Error(`Missing frontmatter in ${source}`);
  const meta = {};
  for (const line of match[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value
        .slice(1, -1)
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, "\\");
    }
    meta[key] = value;
  }
  if (!meta.name) throw new Error(`Missing name in frontmatter of ${source}`);
  if (!meta.description) throw new Error(`Missing description in frontmatter of ${source}`);
  return {
    name: meta.name,
    description: meta.description,
    tools: (meta.tools ?? "")
      .split(",")
      .map((tool) => tool.trim())
      .filter(Boolean),
    body: content.slice(match[0].length).trim(),
  };
};

const collectAgents = () => {
  const agentRoot = ".commandcode/agents";
  const files = readdirSync(join(root, agentRoot))
    .filter((file) => file.endsWith(".md"))
    .sort(sortNames);
  return files
    .map((file) => {
      const agent = parseAgent(`${agentRoot}/${file}`);
      if (agent.name !== file.replace(/\.md$/, "")) {
        throw new Error(`Agent name "${agent.name}" must match file "${file}" (${agentRoot}/${file})`);
      }
      return agent;
    })
    .sort((a, b) => sortNames(a.name, b.name));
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

const generatedComment =
  "<!-- Generated by scripts/sync-agent-rules.mjs. Edit the source files in rules/, .commandcode/skills/<name>/SKILL.md or .commandcode/agents/<name>.md, then run scripts/sync-agent-rules.sh. -->";

const header = (title, scope) =>
  `# ${title}\n\n${generatedComment}\n\n` +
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
const agents = collectAgents();

const skillList = (list) =>
  `## Available skills\n\n` +
  list.map((skill) => `- \`${skill.name}\` — ${skill.description}`).join("\n") +
  `\n\nSkill sources live in \`.commandcode/skills/<name>/SKILL.md\`; each writer skill keeps its output doc (without numeric prefix) under \`skills/<name>/\`, and the design-system writer's \`DESIGN.md\` + assets live under \`frontend/skill-docs/design-system-writer/\`. Tool adapters mirror the same skills under \`.agents/skills/\`, \`.claude/skills/\`, \`.cursor/skills/\`, \`.gemini/skills/\`, \`.windsurf/skills/\` and \`.github/skills/\`. Never duplicate \`SKILL.md\` under \`skills/\`.`;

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

const sharedRules = `${header("ColdChain Pro — Agent Rules", "repository root")}\n\n${overview}\n\n## Shared rules (all folders)\n\n${always}\n\n${skillList(skills)}\n`;

const frontendRulesOnly = `${header("ColdChain Pro — Frontend Rules", "frontend/**")}\n\n${frontendRule}\n`;
const backendRulesOnly = `${header("ColdChain Pro — Backend Rules", "backend/**")}\n\n${backendRule}\n`;

const yamlString = (value) => JSON.stringify(value);

const toolMaps = {
  claude: {
    read_file: "Read",
    read_directory: "Glob",
    grep: "Grep",
    glob: "Glob",
    edit_file: "Edit",
    write_file: "Write",
    shell_command: "Bash",
  },
  copilot: {
    read_file: "read",
    read_directory: "search",
    grep: "search",
    glob: "search",
    edit_file: "edit",
    write_file: "edit",
    shell_command: "execute",
  },
};

const mapTools = (tools, adapter, toolMap) => {
  const mapped = [];
  for (const tool of tools) {
    const value = toolMap[tool];
    if (!value) throw new Error(`No ${adapter} adapter for tool "${tool}"`);
    if (!mapped.includes(value)) mapped.push(value);
  }
  return mapped;
};

const canEdit = (tools) => tools.includes("edit_file") || tools.includes("write_file");

const claudeAgent = (agent) =>
  `---\nname: ${agent.name}\ndescription: ${yamlString(agent.description)}\n` +
  `tools: ${mapTools(agent.tools, "Claude Code", toolMaps.claude).join(", ")}\n---\n\n${agent.body}\n`;

const cursorAgent = (agent) =>
  `---\nname: ${agent.name}\ndescription: ${yamlString(agent.description)}\n` +
  `model: inherit\nreadonly: ${!canEdit(agent.tools)}\n---\n\n${agent.body}\n`;

const codexAgent = (agent) => {
  if (agent.body.includes("'''")) throw new Error(`Codex agent body contains ''' (${agent.name})`);
  return (
    `name = ${yamlString(agent.name)}\ndescription = ${yamlString(agent.description)}\n\n` +
    `developer_instructions = '''\n${agent.body}\n'''\n`
  );
};

const geminiAgent = (agent) =>
  `---\nname: ${agent.name}\ndescription: ${yamlString(agent.description)}\nkind: local\n---\n\n${agent.body}\n`;

const copilotAgent = (agent) =>
  `---\nname: ${agent.name}\ndescription: ${yamlString(agent.description)}\n` +
  `tools: ${JSON.stringify(mapTools(agent.tools, "GitHub Copilot", toolMaps.copilot))}\n---\n\n${agent.body}\n`;

const windsurfWorkflow = (agent) =>
  `---\ndescription: ${yamlString(agent.description)}\n---\n\n${agent.body}\n`;

const expected = new Map([
  ["AGENTS.md", rootAgents],
  ["frontend/AGENTS.md", frontendAgents],
  ["backend/AGENTS.md", backendAgents],
  ["CLAUDE.md", `${rootAgents.trimEnd()}\n`],
  ["frontend/CLAUDE.md", `${frontendAgents.trimEnd()}\n`],
  ["backend/CLAUDE.md", `${backendAgents.trimEnd()}\n`],
  ["GEMINI.md", `${rootAgents.trimEnd()}\n`],
  ["frontend/GEMINI.md", `${frontendAgents.trimEnd()}\n`],
  ["backend/GEMINI.md", `${backendAgents.trimEnd()}\n`],
  [".github/copilot-instructions.md", `${sharedRules.trimEnd()}\n`],
  [
    ".github/instructions/frontend.instructions.md",
    `---\nname: "ColdChain Pro frontend rules"\ndescription: "Apply the ColdChain Pro frontend rules to frontend files"\napplyTo: "frontend/**"\n---\n\n${frontendRulesOnly.trimEnd()}\n`,
  ],
  [
    ".github/instructions/backend.instructions.md",
    `---\nname: "ColdChain Pro backend rules"\ndescription: "Apply the ColdChain Pro backend rules to backend files"\napplyTo: "backend/**"\n---\n\n${backendRulesOnly.trimEnd()}\n`,
  ],
  [
    ".cursor/rules/coldchain-root.mdc",
    `---\nalwaysApply: true\n---\n\n${sharedRules.trimEnd()}\n`,
  ],
  [
    ".cursor/rules/coldchain-frontend.mdc",
    `---\ndescription: "ColdChain Pro frontend rules (frontend/**)"\nglobs: "frontend/**"\nalwaysApply: false\n---\n\n${frontendRulesOnly.trimEnd()}\n`,
  ],
  [
    ".cursor/rules/coldchain-backend.mdc",
    `---\ndescription: "ColdChain Pro backend rules (backend/**)"\nglobs: "backend/**"\nalwaysApply: false\n---\n\n${backendRulesOnly.trimEnd()}\n`,
  ],
  [
    ".codex/config.toml",
    `# Generated by scripts/sync-agent-rules.mjs. Edit the source files in rules/ or .commandcode/skills/<name>/SKILL.md, then run scripts/sync-agent-rules.sh.\nproject_doc_max_bytes = 131072\n`,
  ],
]);

for (const file of alwaysRuleNames) {
  const content = read(`rules/always/${file}`);
  expected.set(
    `.windsurf/rules/${file}`,
    `---\ntrigger: always_on\n---\n\n${generatedComment}\n\n${content}\n`,
  );
}

expected.set(
  ".windsurf/rules/frontend.md",
  `---\ntrigger: glob\nglobs: "frontend/**"\n---\n\n${generatedComment}\n\n${frontendRule}\n`,
);
expected.set(
  ".windsurf/rules/backend.md",
  `---\ntrigger: glob\nglobs: "backend/**"\n---\n\n${generatedComment}\n\n${backendRule}\n`,
);

const skillAdapterRoots = [
  ".agents/skills",
  ".claude/skills",
  ".cursor/skills",
  ".windsurf/skills",
  ".gemini/skills",
  ".github/skills",
];

for (const skill of skills) {
  for (const base of skillAdapterRoots) {
    expected.set(`${base}/${skill.name}/SKILL.md`, `${skill.content}\n`);
  }
}

for (const agent of agents) {
  expected.set(`.claude/agents/${agent.name}.md`, claudeAgent(agent));
  expected.set(`.cursor/agents/${agent.name}.md`, cursorAgent(agent));
  expected.set(`.codex/agents/${agent.name}.toml`, codexAgent(agent));
  expected.set(`.windsurf/workflows/${agent.name}.md`, windsurfWorkflow(agent));
  expected.set(`.gemini/agents/${agent.name}.md`, geminiAgent(agent));
  expected.set(`.github/agents/${agent.name}.agent.md`, copilotAgent(agent));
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

for (const [relativePath, content] of expected) {
  writeOrCompare(relativePath, content);
}

if (check) {
  if (drift.length > 0) {
    const uniqueDrift = [...new Set(drift)];
    console.error(`Agent adapters out of date (${uniqueDrift.length}):\n` + uniqueDrift.map((p) => `  - ${p}`).join("\n"));
    console.error("Run scripts/sync-agent-rules.sh to regenerate them.");
    process.exit(1);
  }
  console.log("Agent adapters are up to date.");
} else {
  console.log(
    `Synced ${expected.size} generated adapter files using ${skills.length} skills and ${agents.length} subagents from .commandcode.`,
  );
}
