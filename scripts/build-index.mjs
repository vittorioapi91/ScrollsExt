#!/usr/bin/env node
/**
 * Validate every board folder under boards/ against the Scrolls board-validate
 * spec (layout, board_json, widgets_json, assemble) and generate boards/index.json.
 *
 * Usage:
 *   node scripts/build-index.mjs          # validate & write boards/index.json
 *   node scripts/build-index.mjs --check  # validate only (no write)
 */

import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const BOARDS_DIR = path.join(REPO_ROOT, "boards");
const INDEX_PATH = path.join(BOARDS_DIR, "index.json");
const CHECK_ONLY = process.argv.includes("--check");

function fail(errors) {
  for (const err of errors) {
    console.error(`ERROR: ${err}`);
  }
  process.exit(1);
}

async function readJson(filePath) {
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw);
}

async function main() {
  if (!existsSync(BOARDS_DIR)) {
    fail([`Missing boards directory: ${BOARDS_DIR}`]);
  }

  const entries = await readdir(BOARDS_DIR, { withFileTypes: true });
  const handles = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const errors = [];
  const boards = [];
  const seenHandles = new Set();

  for (const handle of handles) {
    if (seenHandles.has(handle)) {
      errors.push(`Duplicate board handle "${handle}".`);
      continue;
    }
    seenHandles.add(handle);

    const boardDir = path.join(BOARDS_DIR, handle);
    const boardRelFile = `boards/${handle}/${handle}.json`;
    const boardFilePath = path.join(REPO_ROOT, boardRelFile);

    // 1. layout
    if (!existsSync(boardFilePath)) {
      errors.push(`[layout] ${handle}: missing ${boardRelFile}`);
      continue;
    }

    // 2. board_json
    let boardJson;
    try {
      boardJson = await readJson(boardFilePath);
    } catch (err) {
      errors.push(
        `[board_json] ${handle}: invalid JSON in ${boardRelFile}: ${err.message}`,
      );
      continue;
    }
    if (!boardJson || typeof boardJson !== "object" || Array.isArray(boardJson)) {
      errors.push(`[board_json] ${handle}: ${boardRelFile} must be a JSON object.`);
      continue;
    }
    if (Array.isArray(boardJson.widgets) && boardJson.widgets.length > 0) {
      errors.push(
        `[layout] ${handle}: ${boardRelFile} must not embed widgets inline (use widgets/*.json).`,
      );
    }

    // 3. widgets_json
    const widgetFiles = Array.isArray(boardJson.widgetFiles)
      ? boardJson.widgetFiles.filter((f) => typeof f === "string" && f.trim())
      : [];
    const widgetsDir = path.join(boardDir, "widgets");
    let widgetsOk = true;
    for (const fileName of widgetFiles) {
      const widgetPath = path.join(widgetsDir, fileName);
      if (!existsSync(widgetPath)) {
        errors.push(
          `[widgets_json] ${handle}: missing widget file boards/${handle}/widgets/${fileName}`,
        );
        widgetsOk = false;
        continue;
      }
      try {
        const widget = await readJson(widgetPath);
        if (!widget || typeof widget !== "object" || Array.isArray(widget)) {
          errors.push(
            `[widgets_json] ${handle}: boards/${handle}/widgets/${fileName} must be a JSON object.`,
          );
          widgetsOk = false;
        }
      } catch (err) {
        errors.push(
          `[widgets_json] ${handle}: invalid JSON in boards/${handle}/widgets/${fileName}: ${err.message}`,
        );
        widgetsOk = false;
      }
    }
    if (!widgetsOk) continue;

    // 4. assemble / index projection
    const library =
      boardJson.library && typeof boardJson.library === "object"
        ? boardJson.library
        : {};
    const name =
      (typeof library.name === "string" && library.name.trim()) ||
      (typeof boardJson.title === "string" && boardJson.title.trim()) ||
      handle;
    const entry = {
      handle,
      name,
      boardFile: boardRelFile,
    };
    if (typeof library.iconId === "string" && library.iconId.trim()) {
      entry.iconId = library.iconId.trim();
    }
    if (typeof library.description === "string" && library.description.trim()) {
      entry.description = library.description.trim();
    }
    if (typeof library.updatedAt === "string" && library.updatedAt.trim()) {
      entry.updatedAt = library.updatedAt.trim();
    }
    boards.push(entry);
  }

  if (errors.length > 0) {
    fail(errors);
  }

  boards.sort((a, b) => a.name.localeCompare(b.name));

  // Keep updatedAt stable when the board entries themselves did not change.
  let existingIndex = null;
  if (existsSync(INDEX_PATH)) {
    try {
      existingIndex = await readJson(INDEX_PATH);
    } catch {
      existingIndex = null;
    }
  }
  const sameBoards =
    existingIndex &&
    existingIndex.version === 1 &&
    JSON.stringify(existingIndex.boards) === JSON.stringify(boards);

  const output = {
    version: 1,
    updatedAt:
      sameBoards && typeof existingIndex.updatedAt === "string"
        ? existingIndex.updatedAt
        : new Date().toISOString(),
    boards,
  };

  console.log(`Validated ${boards.length} board(s) successfully.`);

  if (CHECK_ONLY) {
    return;
  }

  const serialized = `${JSON.stringify(output, null, 2)}\n`;
  if (sameBoards) {
    console.log("boards/index.json is already up to date.");
    return;
  }
  await writeFile(INDEX_PATH, serialized, "utf8");
  console.log(`Updated boards/index.json (${boards.length} board(s)).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
