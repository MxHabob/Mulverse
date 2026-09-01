#!/usr/bin/env node

/**
 * Script to rebrand company name while preserving case conventions
 * Replaces all variations of "Eurecah"/"Eureach" with "MULVERSE" 
 * while maintaining the original case pattern
 */

const fs = require('fs');
const path = require('path');

// Target directory
const targetDir = path.join(__dirname, '../apps/web');

// Patterns to replace with their replacements
const replacementMap = [
  { pattern: /\bEURCAH\b/g, replacement: 'MULVERSE', description: 'EURCAH → MULVERSE (all caps)' },
  { pattern: /\bEurcah\b/g, replacement: 'Mulverse', description: 'Eurcah → Mulverse (PascalCase)' },
  { pattern: /\beurcah\b/g, replacement: 'mulverse', description: 'eurcah → mulverse (lowercase)' },
  { pattern: /\bEURECAH\b/g, replacement: 'MULVERSE', description: 'EURECAH → MULVERSE (all caps)' },
  { pattern: /\bEurecah\b/g, replacement: 'Mulverse', description: 'Eurecah → Mulverse (PascalCase)' },
  { pattern: /\beurecah\b/g, replacement: 'mulverse', description: 'eurecah → mulverse (lowercase)' },
  { pattern: /\bEUREACH\b/g, replacement: 'MULVERSE', description: 'EUREACH → MULVERSE (all caps)' },
  { pattern: /\bEureach\b/g, replacement: 'Mulverse', description: 'Eureach → Mulverse (PascalCase)' },
  { pattern: /\beureach\b/g, replacement: 'mulverse', description: 'eureach → mulverse (lowercase)' },
];

// File extensions to process
const processableExtensions = ['.tsx', '.ts', '.jsx', '.js', '.json', '.md', '.css', '.scss', '.html'];

// Directories to skip
const skipDirs = ['node_modules', '.next', '.turbo', '.git', 'dist', 'build'];

let filesModified = 0;
let replacementsCount = 0;

function shouldSkipDir(dirPath) {
  return skipDirs.some(dir => dirPath.includes(path.sep + dir + path.sep) || dirPath.endsWith(path.sep + dir));
}

function processFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf-8');
    let originalContent = content;
    let fileReplacements = 0;

    // Apply all replacement patterns
    replacementMap.forEach(({ pattern, replacement, description }) => {
      const matches = content.match(pattern) || [];
      if (matches.length > 0) {
        console.log(`  ✓ ${description}: ${matches.length} occurrence(s)`);
        fileReplacements += matches.length;
        content = content.replace(pattern, replacement);
      }
    });

    // Write file if content changed
    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf-8');
      filesModified++;
      replacementsCount += fileReplacements;
      console.log(`  → ${filePath}\n`);
    }
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error.message);
  }
}

function walkDir(dirPath) {
  if (shouldSkipDir(dirPath)) {
    return;
  }

  try {
    const files = fs.readdirSync(dirPath);

    files.forEach(file => {
      const fullPath = path.join(dirPath, file);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        walkDir(fullPath);
      } else if (stat.isFile()) {
        const ext = path.extname(fullPath).toLowerCase();
        if (processableExtensions.includes(ext)) {
          processFile(fullPath);
        }
      }
    });
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error.message);
  }
}

console.log('🔄 Starting rebranding process...\n');
console.log(`📁 Target directory: ${targetDir}\n`);
console.log('Patterns to replace:');
replacementMap.forEach(({ description }) => {
  console.log(`  • ${description}`);
});
console.log('\n---\n');

// Start the process
walkDir(targetDir);

console.log('\n---\n');
console.log(`✅ Rebranding complete!`);
console.log(`📊 Summary:`);
console.log(`   Files modified: ${filesModified}`);
console.log(`   Total replacements: ${replacementsCount}`);
