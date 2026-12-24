---
id: scrollsext.architecture.board-folder-schema
title: Board folder schema
kind: architecture
summary: Folder-per-board JSON layout, shell fields, widget files, catalog index, and library order.
status: active
covers:
  - boards/index.json
  - boards/order.json
  - boards/gdp/gdp.json
  - boards/gdp/widgets/gross-domestic-product.json
  - boards/gdp/widgets/gross-domestic-product-2.json
  - boards/gdp/widgets/gross-domestic-product-2-693af9.json
  - boards/gdp-into/gdp-into.json
  - boards/gdp-into/widgets/gdp-into.json
  - boards/gdp_us_debug/gdp_us_debug.json
  - boards/gdp_us_debug/widgets/gdp.json
  - boards/prova/prova.json
  - boards/untitled/untitled.json
contracts:
  - direction: inbound
    peer: Scrolls
    protocol: json
    interface: "assemble boards/{handle}/{handle}.json + widgets/*.json into a WorkspaceBoard"
  - direction: inbound
    peer: Scrolls
    protocol: json
    interface: "defaults list reads boards/index.json; missing index falls back to boards/ directory scan"
depends_on:
  - scrollsext.index
  - scrollsext.decisions.0001-folder-per-board-layout
  - scrollsext.operations.board-validation
---

# Board folder schema

Every board is a folder. Scrolls, this repo’s GitHub Actions workflow, and SpannerCG all treat that folder as the package.

```text
boards/{handle}/{handle}.json
boards/{handle}/widgets/{widget_name}.json
boards/index.json
boards/order.json
```

`{handle}` is the folder slug (`gdp`, `gdp-us-debug`, `prova`). The shell file name matches the folder. Widget files sit only under `widgets/`.

```mermaid
flowchart LR
  Index["boards/index.json"] --> Shell["boards/handle/handle.json"]
  Order["boards/order.json"] --> LibraryId["library.id"]
  Shell --> WidgetFiles["widgetFiles and tabs[].widgetFiles"]
  WidgetFiles --> Widgets["boards/handle/widgets/*.json"]
  Shell --> Assemble["Scrolls assemble + restore"]
  Widgets --> Assemble
```

## Board shell

The shell is a Workspace board restore object with widgets emptied.

Required layout invariants:

- `widgets` is `[]`
- each tab keeps `widgets: []` and lists widget basenames in `widgetFiles`
- top-level `widgetFiles` is the flat inventory of widget basenames
- `schemaVersion` is present (current shells use `3`)
- `library` carries catalog metadata: `id`, `name`, `handle`, `description`, `iconId`, timestamps

Example from `boards/gdp/gdp.json`: `id` is the desk snapshot id (`94e7168c-…`), while `library.id` (`f6b1b795-…`) is the catalog identity. `boards/order.json` stores those `library.id` values.

Other shell fields used by the live catalog include `title`, `notes`, `revolved`, `widgetsPerRow`, `rows`, `instruments`, `tabs`, `activeTabId`, `links`, and `updatedAt`. `boards/gdp-us-debug/gdp-us-debug.json` also records `headCommitId`.

Scrolls assembles a full board by loading each `widgetFiles` basename from `widgets/` and restoring the result through the shared Workspace schema. Nested widgets inside the shell fail the folder-layout check.

## Widget files

Each `widgets/*.json` file is one Workspace widget object. Live catalog widgets are `type: chart` with:

- `id`, `docked`, `chromePinned`, `presentation`, `layout` (`x`, `y`, `w`, `h`)
- `object.kind: chart`, `object.schemaVersion: 1`, `title`, date window, `series`

`boards/gdp/widgets/gross-domestic-product.json` plots `fred:GDP`. Sibling GDP widgets reuse the same chart shape with distinct ids and layout rows. Empty-series widgets (`gdp-into`, `gdp_us_debug`) are valid packages: the folder still has a shell plus the listed widget file.

Widget basenames come from the widget title slug. Collisions append a short id suffix, as in `gross-domestic-product-2-693af9.json`.

## Catalog index

`boards/index.json` is the generated listing Scrolls reads for default boards:

```json
{
  "version": 1,
  "updatedAt": "2026-12-19T15:12:45.325Z",
  "boards": [
    {
      "handle": "gdp",
      "name": "GDP",
      "boardFile": "boards/gdp/gdp.json",
      "iconId": "ghost-dizzy-sky",
      "description": "It's a debug board.",
      "updatedAt": "2026-11-21T23:47:25.399Z"
    }
  ]
}
```

Display `name` prefers `library.name`, then `title`, then the folder handle. Optional `iconId`, `description`, and `updatedAt` copy from `library` when those strings are non-empty. Entries sort by display name.

SpannerCG treats `boards/index.json` as a module that references every board shell and widget file.

## Library order

`boards/order.json` stores `{ "boardIds": [ ... ] }`. Each id is a board `library.id`. The live file lists the six catalog boards. Scrolls uses the same path on linked user repos so My boards keep a stable order after Contents API or directory listing. Default-board display order for each Scrolls user is stored in Scrolls, separate from this file.

## Relationship to Scrolls

Scrolls binds `vittorioapi91/ScrollsExt` `main` as the permanent defaults catalog. Listing prefers a single read of `boards/index.json`. Opening a default loads the folder package and assembles widgets. Selecting a default copies it into My boards as a new board with a fresh id.

User board repos reuse this same folder schema. Their overlay lives outside this checkout. See [board validation](../operations/board-validation.md) for the GitHub Actions gate and [folder-per-board layout](../decisions/0001-folder-per-board-layout.md) for why the package is split this way.
