import { readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

type Options = {
    root: string;
    apply: boolean;
};

type RenamePlan = {
    from: string;
    to: string;
};

const IGNORED_DIRECTORIES = new Set([
    '.git',
    '.next',
    '.turbo',
    'dist',
    'node_modules',
]);

const PRESERVED_FILE_NAMES = new Set([
    '.gitignore',
    'AGENTS.md',
    'CLAUDE.md',
    'Cargo.toml',
    'Dockerfile',
    'LICENSE',
    'README.md',
    'biome.json',
    'biome.jsonc',
    'index.html',
    'next.config.js',
    'next.config.mjs',
    'next.config.ts',
    'package.json',
    'postcss.config.js',
    'postcss.config.mjs',
    'postcss.config.ts',
    'site.webmanifest',
    'tailwind.config.js',
    'tailwind.config.ts',
    'turbo.json',
    'vite.config.js',
    'vite.config.ts',
]);

const TEXT_EXTENSIONS = new Set([
    '.css',
    '.jsx',
    '.js',
    '.json',
    '.md',
    '.mjs',
    '.scss',
    '.ts',
    '.tsx',
]);

function parseOptions(args: string[]): Options {
    const apply = args.includes('--apply');
    const rootIndex = args.indexOf('--root');
    const rootArg = rootIndex >= 0 ? args[rootIndex + 1] : '.';

    if (!rootArg || rootArg.startsWith('--')) {
        throw new Error('The --root option requires a directory path.');
    }

    return {
        root: path.resolve(rootArg),
        apply,
    };
}

function toKebabCase(value: string): string {
    return value
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
        .replace(/[\s_]+/g, '-')
        .replace(/[^a-zA-Z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
}

function getRenamedFileName(fileName: string): string {
    const suffixMatch = fileName.match(/(\.(?:module|test|spec|stories|d))?(\.[^.]+)$/);

    if (!suffixMatch) return toKebabCase(fileName);

    const suffix = `${suffixMatch[1] ?? ''}${suffixMatch[2]}`;
    const baseName = fileName.slice(0, -suffix.length);
    return `${toKebabCase(baseName)}${suffix}`;
}

function shouldRename(fileName: string): boolean {
    return !PRESERVED_FILE_NAMES.has(fileName) && !/^tsconfig(?:\..+)?\.json$/.test(fileName);
}

async function collectFiles(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
        if (entry.isDirectory() && !IGNORED_DIRECTORIES.has(entry.name)) {
            files.push(...await collectFiles(path.join(directory, entry.name)));
        } else if (entry.isFile()) {
            files.push(path.join(directory, entry.name));
        }
    }

    return files;
}

function createPlan(files: string[]): RenamePlan[] {
    return files.flatMap((filePath) => {
        const fileName = path.basename(filePath);
        if (!shouldRename(fileName)) return [];

        const renamedFileName = getRenamedFileName(fileName);

        if (fileName === renamedFileName) return [];

        return [{
            from: filePath,
            to: path.join(path.dirname(filePath), renamedFileName),
        }];
    });
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function updateImportPaths(source: string, plan: RenamePlan[]): string {
    let updatedSource = source;

    for (const item of plan) {
        const oldBaseName = path.basename(item.from, path.extname(item.from));
        const newBaseName = path.basename(item.to, path.extname(item.to));
        const oldPathSegment = escapeRegExp(oldBaseName);
        const importPathPattern = new RegExp(
            "(['\"])([^'\"]*[/\\\\])" + oldPathSegment + "(?=[/\\\\'\"])",
            'g',
        );

        updatedSource = updatedSource.replace(importPathPattern, `$1$2${newBaseName}`);
    }

    return updatedSource;
}

async function updateTextReferences(files: string[], plan: RenamePlan[], apply: boolean): Promise<number> {
    let changedFiles = 0;

    for (const filePath of files) {
        if (!TEXT_EXTENSIONS.has(path.extname(filePath).toLowerCase())) continue;

        const source = await readFile(filePath, 'utf8');
        const updatedSource = updateImportPaths(source, plan);

        if (source === updatedSource) continue;

        changedFiles += 1;
        console.log(`${apply ? 'update' : 'would update'} ${path.relative(process.cwd(), filePath)}`);

        if (apply) {
            await writeFile(filePath, updatedSource, 'utf8');
        }
    }

    return changedFiles;
}

async function applyRenames(plan: RenamePlan[]): Promise<void> {
    for (const item of [...plan].sort((left, right) => right.from.length - left.from.length)) {
        await rename(item.from, item.to);
        console.log(`rename ${path.relative(process.cwd(), item.from)} -> ${path.relative(process.cwd(), item.to)}`);
    }
}

async function main(): Promise<void> {
    const options = parseOptions(process.argv.slice(2));
    const rootStats = await stat(options.root);

    if (!rootStats.isDirectory()) {
        throw new Error(`The root path is not a directory: ${options.root}`);
    }

    const files = await collectFiles(options.root);
    const plan = createPlan(files);

    if (plan.length === 0) {
        console.log('No files need renaming.');
        return;
    }

    console.log(`${options.apply ? 'Applying' : 'Previewing'} ${plan.length} file rename(s) under ${options.root}`);
    plan.forEach((item) => console.log(`${options.apply ? 'would rename' : 'rename'} ${path.relative(process.cwd(), item.from)} -> ${path.relative(process.cwd(), item.to)}`));

    const changedFiles = await updateTextReferences(files, plan, options.apply);

    if (options.apply) {
        await applyRenames(plan);
        console.log(`Updated ${changedFiles} file reference(s).`);
    } else {
        console.log('Dry run only. Re-run with --apply to rename files and update import paths.');
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});