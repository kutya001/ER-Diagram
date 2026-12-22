#!/usr/bin/env bash
# PreToolUse для Edit/Write: index.html собирается из src/, legacy/ заморожена.
node -e '
  let s = "";
  process.stdin.on("data", (d) => (s += d)).on("end", () => {
    const path = require("node:path");
    const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const file = String(JSON.parse(s).tool_input?.file_path ?? "");
    const rel = path.relative(root, path.resolve(root, file)).split(path.sep).join("/");
    if (rel === "index.html" || rel === "sw.js") {
      console.error(rel + " — результат сборки. Правьте src/ и выполните npm run build.");
      process.exit(2);
    }
    if (rel.startsWith("legacy/")) {
      console.error("legacy/ — сохранённая прежняя версия, её не меняем.");
      process.exit(2);
    }
  });'
