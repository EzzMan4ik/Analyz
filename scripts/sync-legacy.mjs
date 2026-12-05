// Оборачивает движки разбора из legacy/ в ES-модули для Next.js — их код не меняется ни на символ.
// Запуск после правок в legacy/analyzer.js:  node scripts/sync-legacy.mjs
import { readFileSync, writeFileSync } from "node:fs";

const FILES = [["legacy/analyzer.js", "lib/analyzer.js"]];

for (const [src, dst] of FILES) {
  const code = readFileSync(src, "utf8");
  writeFileSync(dst,
    `// СГЕНЕРИРОВАНО scripts/sync-legacy.mjs из ${src} — не редактируйте вручную.\n` +
    `/* eslint-disable */\nconst _m = { exports: {} };\n(function (module) {\n${code}\n})(_m);\nexport default _m.exports;\n`);
  console.log(`${src} -> ${dst}`);
}
