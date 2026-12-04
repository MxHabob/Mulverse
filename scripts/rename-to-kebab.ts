import fs from "fs";
import path from "path";

function toKebabCase(str: string): string {
  return str
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

const SRC_DIR = path.resolve(process.cwd(), "apps/dashboard/src");

function getAllFiles(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllFiles(filePath, fileList);
    } else {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const allFiles = getAllFiles(SRC_DIR);

// Build rename map: { oldPath: newPath, oldBaseNameWithoutExt: newBaseNameWithoutExt }
const renameMap: {
  oldPath: string;
  newPath: string;
  oldBase: string;
  newBase: string;
}[] = [];

for (const file of allFiles) {
  const ext = path.extname(file);
  const baseName = path.basename(file, ext);

  // Don't rename index or main if already lowercase
  const kebabBase = toKebabCase(baseName);

  if (baseName !== kebabBase) {
    const dir = path.dirname(file);
    const newPath = path.join(dir, `${kebabBase}${ext}`);
    renameMap.push({
      oldPath: file,
      newPath,
      oldBase: baseName,
      newBase: kebabBase,
    });
  }
}

console.log(`Found ${renameMap.length} files to rename to kebab-case:`);
renameMap.forEach((r) => console.log(`  ${r.oldBase} -> ${r.newBase}`));

// Step 1: Update import statements in all files
const textExtensions = [".ts", ".tsx", ".css", ".html"];
const allSourceFiles = getAllFiles(SRC_DIR).filter((f) =>
  textExtensions.includes(path.extname(f)),
);

// Also check index.html if exists
const indexHtmlPath = path.resolve(process.cwd(), "apps/dashboard/index.html");
if (fs.existsSync(indexHtmlPath)) {
  allSourceFiles.push(indexHtmlPath);
}

for (const file of allSourceFiles) {
  let content = fs.readFileSync(file, "utf8");
  let modified = false;

  for (const { oldBase, newBase } of renameMap) {
    // Replace import/export paths matching oldBase
    // e.g. from './CreateEditionSheet' or from '@/components/pages/OverviewPage'
    const regex = new RegExp(
      `(?<=['"\`])([^'"\`]*\\/)?${oldBase}(?=['"\`])`,
      "g",
    );
    if (regex.test(content)) {
      content = content.replace(regex, (match) => {
        return match.replace(new RegExp(`${oldBase}$`), newBase);
      });
      modified = true;
    }

    // Also match explicit extensions e.g. App.tsx, App.css
    const extRegex = new RegExp(
      `(?<=['"\`])([^'"\`]*\\/)?${oldBase}\\.(tsx|ts|css)(?=['"\`])`,
      "g",
    );
    if (extRegex.test(content)) {
      content = content.replace(extRegex, (match, prefix, ext) => {
        return `${prefix || ""}${newBase}.${ext}`;
      });
      modified = true;
    }
  }

  if (modified) {
    fs.writeFileSync(file, content, "utf8");
    console.log(`Updated imports in: ${path.relative(process.cwd(), file)}`);
  }
}

// Step 2: Perform renaming (using temp names for case-insensitive filesystems on Windows)
for (const { oldPath, newPath } of renameMap) {
  if (oldPath !== newPath) {
    const tempPath = `${oldPath}.tmp_rename`;
    fs.renameSync(oldPath, tempPath);
    fs.renameSync(tempPath, newPath);
    console.log(
      `Renamed: ${path.basename(oldPath)} -> ${path.basename(newPath)}`,
    );
  }
}

console.log("✅ All files and imports successfully migrated to kebab-case!");
