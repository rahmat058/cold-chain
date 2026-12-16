import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const src = join(root, "src");
const registryPath = join(root, "skill-docs", "04-components.md");
const registry = existsSync(registryPath) ? readFileSync(registryPath, "utf8") : "";

const errors = [];
const files = [];

const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
};

if (existsSync(src)) walk(src);

const rel = (file) => relative(root, file).replace(/\\/g, "/");
const hasFile = (dir, pattern) =>
  existsSync(dir) &&
  readdirSync(dir, { withFileTypes: true }).some(
    (entry) => entry.isFile() && pattern.test(entry.name),
  );

const requireBarrel = (dir) => {
  if (!existsSync(join(dir, "index.ts"))) {
    errors.push(`Missing index.ts barrel: ${rel(dir)}`);
  }
};

const requireTest = (dir) => {
  if (!hasFile(dir, /\.Tests\.tsx?$/)) {
    errors.push(`Missing X.Tests.ts file: ${rel(dir)}`);
  }
};

const requireRegistryRow = (name) => {
  if (!registry.includes(`| ${name} |`)) {
    errors.push(`Component not registered in docs/04-components.md: ${name}`);
  }
};

const checkComponentGroup = (layer) => {
  const groupDir = join(src, "components", layer);
  if (!existsSync(groupDir)) return;
  requireBarrel(groupDir);

  for (const entry of readdirSync(groupDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const componentDir = join(groupDir, entry.name);
    requireBarrel(componentDir);
    requireTest(componentDir);
    requireRegistryRow(entry.name);

    for (const file of readdirSync(componentDir)) {
      if (!file.endsWith(".tsx")) continue;
      if (!/^[A-Z][A-Za-z0-9]*\.(Component|Layout)\.tsx$/.test(file)) {
        errors.push(`Bad component filename (expected X.Component.tsx or X.Layout.tsx): ${rel(join(componentDir, file))}`);
      }
    }
    if (hasFile(componentDir, /^[A-Z][A-Za-z0-9]*\.tsx$/)) {
      errors.push(`Component folder must use X.Component.tsx, not X.tsx: ${rel(componentDir)}`);
    }
  }
};

for (const layer of ["atoms", "molecules", "organisms", "templates"]) {
  checkComponentGroup(layer);
}

const pagesDir = join(src, "components", "pages");
if (existsSync(pagesDir)) {
  requireBarrel(pagesDir);
  for (const area of readdirSync(pagesDir, { withFileTypes: true })) {
    if (!area.isDirectory()) continue;
    const areaDir = join(pagesDir, area.name);
    requireBarrel(areaDir);
    for (const page of readdirSync(areaDir, { withFileTypes: true })) {
      if (!page.isDirectory()) continue;
      const pageDir = join(areaDir, page.name);
      requireBarrel(pageDir);
      requireTest(pageDir);
      requireRegistryRow(page.name);
      for (const file of readdirSync(pageDir)) {
        if (file.endsWith(".tsx") && !/^[A-Z][A-Za-z0-9]*\.Layout\.tsx$/.test(file)) {
          errors.push(`Bad page filename (expected X.Layout.tsx): ${rel(join(pageDir, file))}`);
        }
      }
    }
  }
}

for (const file of files) {
  const content = readFileSync(file, "utf8");
  const path = rel(file);

  if (/\.Styles\.module\.css$/.test(file) && /#[0-9a-fA-F]{3,8}\b/.test(content)) {
    errors.push(`Raw hex color in module styles (use tokens): ${path}`);
  }

  if (/\.(ts|tsx)$/.test(file) && /(:\s*any\b|\bas\s+any\b|<any>)/.test(content)) {
    errors.push(`Explicit any found: ${path}`);
  }

  if (/\.styles\.ts$/.test(file)) {
    errors.push(`Bad styles filename (expected X.Styles.module.css): ${path}`);
  }
}

if (errors.length > 0) {
  console.error(`Structure check failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`Structure check passed (${files.length} files scanned).`);
