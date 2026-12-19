// Vérifie la syntaxe de tous les fichiers .js du backend (utilisé par la CI).
// Usage : npm run check
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const ignored = new Set(["node_modules", ".git"]);

function listJsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (ignored.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsFiles(full);
    return entry.name.endsWith(".js") ? [full] : [];
  });
}

let failed = 0;
for (const file of listJsFiles(root)) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  } catch (error) {
    failed++;
    console.error(`✗ ${path.relative(root, file)}\n${error.stderr}`);
  }
}

if (failed) {
  console.error(`${failed} fichier(s) avec une erreur de syntaxe.`);
  process.exit(1);
}
console.log("✓ Syntaxe OK");
