---
id: scrollsext.decisions.0001-folder-per-board-layout
title: Folder-per-board layout
kind: decision
summary: Boards ship as boards/{handle}/{handle}.json plus widgets/*.json so Git diffs, validation, and Scrolls assemble stay file-scoped.
status: active
covers:
  - boards/gdp/gdp.json
  - boards/gdp/widgets/gross-domestic-product.json
  - boards/gdp-us-debug/gdp-us-debug.json
  - boards/prova/prova.json
  - boards/untitled/untitled.json
  - boards/index.json
contracts:
  - direction: inbound
    peer: Scrolls
    protocol: json
    interface: "folder packages assemble into WorkspaceBoard; nested widgets in the shell are rejected"
  - direction: inbound
    peer: Scrolls
    protocol: github
    interface: "Scrolls GitHub App writes the same folder layout on catalog and user board repos"
depends_on:
  - scrollsext.architecture.board-folder-schema
  - scrollsext.operations.board-validation
  - scrollsext.decisions
---

# 0001. Folder-per-board layout

## Context

Workspace desks hold many chart widgets, each with layout, series, and transforms. A single nested JSON file made Git diffs noisy, hid which widget changed, and mixed catalog metadata with widget payloads. Scrolls import, GitHub Contents reads, and CI all needed one package shape that both the owner catalog and user board repos could share.

## Decision

- Each board lives at `boards/{handle}/{handle}.json` with `widgets: []` and tab `widgets: []`.
- Each widget is a separate file under `boards/{handle}/widgets/{widget_name}.json`.
- The shell records widget order in top-level `widgetFiles` and per-tab `widgetFiles`.
- Catalog listing uses generated `boards/index.json`. Library identity lives on the shell `library` object.
- Single-file packages that nest widgets inside the board JSON are unsupported.

The live catalog follows this layout, including empty desks (`prova`, `untitled`) that still have a shell and an empty `widgets/` inventory.

## Consequences

- Git history, code review, and SpannerCG can point at one widget file.
- `board-validate.yml` can check layout, parse, and assemble without loading the Scrolls app.
- Scrolls restore stays a two-step read: shell, then widget files named by `widgetFiles`.
- Adding a board means adding a folder whose name matches the shell file. The next `main` push regenerates `boards/index.json`.
- User board repos copy this workflow and folder contract. ScrollsExt remains the owner defaults catalog.
