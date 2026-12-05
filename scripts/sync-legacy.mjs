// Переносит движки разбора из legacy/ в проект Next.js — их код не меняется ни на символ.
//  • analyzer.js и cs2demo.js оборачиваются в ES-модули (lib/);
//  • парсер демок (WebAssembly) и фоновый обработчик копируются в public/cs2/ как есть.
// Запуск после правок в legacy/:  node scripts/sync-legacy.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const MODULES = [
  ["legacy/analyzer.js", "lib/analyzer.js"],
  ["legacy/cs2/cs2demo.js", "lib/cs2demo.js"],
];
for (const [src, dst] of MODULES) {
  const code = readFileSync(src, "utf8");
  writeFileSync(dst,
    `// СГЕНЕРИРОВАНО scripts/sync-legacy.mjs из ${src} — не редактируйте вручную.\n` +
    `const _m = { exports: {} };\n(function (module) {\n${code}\n})(_m);\nexport default _m.exports;\n`);
  console.log(`${src} -> ${dst}`);
}

mkdirSync("public/cs2", { recursive: true });
for (const f of ["cs2worker.js", "demoparser2.js", "demoparser2_bg.wasm", "fzstd.js"]) {
  copyFileSync(`legacy/cs2/${f}`, `public/cs2/${f}`);
  console.log(`legacy/cs2/${f} -> public/cs2/${f}`);
}
