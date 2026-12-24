---
id: scrollsext.operations.board-validation
title: Board validation
kind: operation
summary: GitHub Actions board-validate.yml checks folder layout, JSON, and assemble, then regenerates boards/index.json on main.
status: active
covers:
  - boards/index.json
  - boards/gdp/gdp.json
  - boards/gdp/widgets/gross-domestic-product.json
  - boards/prova/prova.json
  - boards/untitled/untitled.json
  - boards/gdp-into/gdp-into.json
contracts:
  - direction: inbound
    peer: Scrolls
    protocol: github-actions
    interface: "workflow_dispatch board-validate.yml with board_name, spec_version, run_id; attestation artifact board-validate-attestation"
  - direction: inbound
    peer: Scrolls
    protocol: json
    interface: "defaults catalog trusts ScrollsExt packages; user-repo import attests GHA evidence keys"
depends_on:
  - scrollsext.architecture.board-folder-schema
  - scrollsext.decisions.0001-folder-per-board-layout
  - scrollsext.index
---

# Board validation

`.github/workflows/board-validate.yml` is the repo gate for board packages. Scrolls owns the step-spec (`BOARD_VALIDATE_SPEC_VERSION` `1`) and the evidence keys. This workflow must emit those keys on success.

## Triggers

| Event | What runs |
|-------|-----------|
| `pull_request` touching `boards/**` except `boards/index.json` | Validate every board folder under `boards/` |
| `push` to `main` with the same path filter | Validate every board folder, then regenerate `boards/index.json` |
| `workflow_dispatch` | Validate one `board_name`, write `board-validate-attestation.json`, upload artifact `board-validate-attestation` |

Dispatch inputs: `board_name` (required), `spec_version` (default `"1"`), optional `run_id`. Scrolls Workspace Link dispatches this workflow when the last GitHub editor of a board path is not the Scrolls App.

The workflow requests `contents: write` so the `main` push job can commit a regenerated index.

## Checks

The validate step is inline Python 3 on `ubuntu-latest`.

1. **Layout.** Each `boards/{handle}/` directory must contain `{handle}.json`. Dispatch fails if that file is missing.
2. **Board JSON.** The shell must parse as a JSON object. `widgets` must be empty or absent. Nested widgets fail with a layout error.
3. **Widget JSON.** Every `widgets/*.json` file must parse as JSON.
4. **Assemble.** For each name in `widgetFiles` (or sorted widget basenames when `widgetFiles` is empty), the matching file must exist. The shell must include `schemaVersion`. Loaded widgets are attached in memory as `board["widgets"]`.

Success prints:

```text
folder_layout_ok
board_json_ok
widgets_json_ok
assemble_ok
```

Those four strings are the evidence keys Scrolls attests. Spec version `1` stages are `layout`, `board_json`, `widgets_json`, and `assemble`.

## Attestation

On `workflow_dispatch` success the job writes:

- `specVersion`
- `conclusion: success`
- `evidence` with the four keys set true
- `boardPath` (`boards/{board_name}`)
- `commitSha`
- `runId`

Scrolls matches that artifact to the dispatched run before binding a user-edited board. Catalog boards offered from this repo bind without that user-import validation path.

## Index regeneration

On `push` to `main`, after validation, the workflow rebuilds `boards/index.json` from each board folder:

- `handle` is the folder name
- `name` prefers `library.name`, then `title`, then handle
- `boardFile` is `boards/{handle}/{handle}.json`
- optional `iconId`, `description`, `updatedAt` copy from `library`
- `version` stays `1`
- `updatedAt` on the index changes only when the boards array or version changes

If the file changed, `github-actions[bot]` commits `chore: update boards/index.json [skip ci]` and pushes. `boards/order.json` is outside this regeneration step.

## Local check

From the repo root, after editing a board folder:

```bash
python3 - <<'PY'
import json, pathlib, sys
boards_root = pathlib.Path("boards")
for entry in sorted(boards_root.iterdir()):
    if not entry.is_dir():
        continue
    handle = entry.name
    board_file = entry / f"{handle}.json"
    if not board_file.is_file():
        raise SystemExit(f"missing {board_file}")
    board = json.load(board_file.open())
    if board.get("widgets"):
        raise SystemExit(f"{board_file}: widgets must be []")
    widgets = {p.name: json.load(p.open()) for p in (entry / "widgets").glob("*.json")} if (entry / "widgets").is_dir() else {}
    for name in board.get("widgetFiles") or sorted(widgets):
        if pathlib.Path(str(name)).name not in widgets:
            raise SystemExit(f"{board_file}: missing widget {name}")
    if "schemaVersion" not in board:
        raise SystemExit(f"{board_file}: schemaVersion required")
print("ok")
PY
```

Keep `{handle}` equal to the folder name. After merge to `main`, confirm `boards/index.json` lists the new handle. Schema details live in [board folder schema](../architecture/board-folder-schema.md).
