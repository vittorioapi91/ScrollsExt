---
id: scrollsext.index
title: ScrollsExt
kind: index
summary: Owner board library for Scrolls default Workspace desks, stored as folder-per-board JSON.
status: active
covers:
  - boards/index.json
  - boards/order.json
  - boards/gdp/gdp.json
  - boards/gdp/widgets/gross-domestic-product.json
contracts:
  - direction: inbound
    peer: Scrolls
    protocol: json
    interface: "defaults catalog reads boards/index.json, board shells, and widgets/*.json"
  - direction: inbound
    peer: Scrolls
    protocol: github
    interface: "GitHub App admin create/patch/delete of boards/{handle}/ on vittorioapi91/ScrollsExt"
depends_on:
  - scrollsext.architecture.board-folder-schema
  - scrollsext.decisions
  - scrollsext.operations.board-validation
---

# ScrollsExt

ScrollsExt is the owner board library for [Scrolls](https://github.com/vittorioapi91/Scrolls). It stores the default Workspace desks that Scrolls offers to every signed-in user. The product UI, BFF, and restore schema live in Scrolls. This repo holds the durable JSON packages and the GitHub Actions gate that keeps those packages assemblable.

Start with [board folder schema](architecture/board-folder-schema.md), then [decisions](decisions/index.md) and [board validation](operations/board-validation.md). Git `docs/` is the living knowledge base. Wiki.js, when published, is a disposable renderer of this tree.

## Owns

- Default Workspace board packages under `boards/{handle}/`
- Generated catalog `boards/index.json` (handle, display name, board file, library metadata)
- Library order file `boards/order.json` (`boardIds` of `library.id` values)
- Canonical `board-validate.yml` workflow for layout, JSON parse, and assemble checks
- The folder-per-board contract Scrolls and user board repos copy

## Does not own

- Workspace UI, welcome Defaults rail, and per-user default-board display order (`Scrolls`)
- Restore parsers, widget types, and `@scrolls/shared` board schema (`Scrolls`)
- User-linked GitHub board overlays (`ScrollsExt-user` and each user’s chosen repo)
- Series values, catalog SQL, and chart data fetches (IDP via the Scrolls BFF)
- End-user product docs on the Scrolls website (`/docs/workspace`)

## Current catalog

`boards/index.json` lists six debug desks. SpannerCG indexes every `boards/**/*.json` file in this repo (16 files).

| Handle | Display name | Shell | Widgets |
|--------|--------------|-------|---------|
| `gdp` | GDP | `boards/gdp/gdp.json` | 3 chart widgets |
| `gdp-us-debug` | GDP US debug | `boards/gdp-us-debug/gdp-us-debug.json` | 3 chart widgets |
| `gdp_us_debug` | gdp_us_debug | `boards/gdp_us_debug/gdp_us_debug.json` | 1 chart widget |
| `gdp-into` | gdp-into | `boards/gdp-into/gdp-into.json` | 1 chart widget |
| `prova` | prova | `boards/prova/prova.json` | empty |
| `untitled` | Untitled | `boards/untitled/untitled.json` | empty |

## Map

| Area | Doc |
|------|-----|
| Folder layout, shells, widgets, catalog, and order | [architecture/board-folder-schema.md](architecture/board-folder-schema.md) |
| Why boards are folders | [decisions/index.md](decisions/index.md) |
| GitHub Actions validation and index regeneration | [operations/board-validation.md](operations/board-validation.md) |

The root [README](../README.md) stays the short front door. Scrolls ecosystem ownership is described in [Scrolls ecosystem](repo:scrolls/docs/architecture/ecosystem.md).
