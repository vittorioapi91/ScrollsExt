---
id: scrollsext.decisions
title: Architecture decisions
kind: index
summary: Index of ScrollsExt ADRs for the folder-per-board package layout.
status: active
covers:
  - boards/gdp/gdp.json
  - boards/gdp/widgets/gross-domestic-product.json
  - boards/index.json
contracts:
  - direction: inbound
    peer: Scrolls
    protocol: json
    interface: "Scrolls and user board repos share the folder-per-board package"
depends_on:
  - scrollsext.decisions.0001-folder-per-board-layout
  - scrollsext.architecture.board-folder-schema
---

# Architecture decisions

Lightweight ADRs for choices other board repos and Scrolls Workspace loaders must keep.

| ID | Decision |
|----|----------|
| [0001](0001-folder-per-board-layout.md) | Every board is a folder: empty shell plus one widget file per widget |
