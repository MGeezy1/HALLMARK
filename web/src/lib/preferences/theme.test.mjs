import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const dir = path.dirname(fileURLToPath(import.meta.url));
const themeTs = fs.readFileSync(path.join(dir, "theme.ts"), "utf8");
const prefsTs = fs.readFileSync(path.join(dir, "preferences-config.ts"), "utf8");

test("christmas preset is registered in THEME_PRESET_OPTIONS", () => {
  assert.match(themeTs, /value:\s*"christmas"/, "theme.ts must list the christmas preset (run npm run generate:presets)");
});

test("christmas is the default theme preset", () => {
  assert.match(prefsTs, /theme_preset:\s*"christmas"/, "preferences-config.ts default must be christmas");
});
