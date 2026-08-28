# Parkfield Family Atlas

**[Open the interactive waveform atlas →](https://gemini-lv.github.io/parkfield-family-atlas/)**

This public repository contains a results-only, ten-year visual atlas of cross-station waveform families observed at five Parkfield stations. It publishes aligned waveform evidence, searchable family metadata, and independent post-detection catalog associations.

## Method statement

The atlas was produced by a deterministic, catalog-independent signal-discovery workflow. It is **not a conventional machine-learning model**, is **not a supervised-learning system**, does **not** use neural-network classification, and does **not** require labeled earthquake examples for training. Existing earthquake catalogs are used only for post-detection evaluation and annotation; they do not decide which waveform families are included.

This is intentionally a results-only release. Implementation details are withheld while the associated scientific study is in preparation. The repository therefore does not include discovery code, training code, internal intermediate products, parameter-selection records, or engineering notes.

## Published result sets

- **Exploratory:** the higher-recall population for broad visual inspection.
- **Conservative:** the more stringently validated population for higher-confidence inspection.
- **Broad N:** the complete relaxed neighboring-event population. Each retained relation is supported at at least two stations, has a displayed median similarity of at least `0.50`, and has no more than `1.0 s` of inter-station timing spread. This tier can include nearby earthquakes whose waveforms are similar but are not strict repeaters.

These names describe result populations, not machine-learning classes. Broad N now displays two separate quantities: the discovery-stage similarity used to rank the community, and a post-alignment waveform CC computed after residual alignment against the fixed-UTC traces. Their implementation and the discovery-stage representation are not disclosed here.

## Broad N waveform alignment

Broad N release `v2` checks the actual station waveforms after discovery. For each non-anchor event, local residual-lag evidence is estimated at every available station and reduced to one robust event-level consensus shift. That same shift is applied at all five stations; traces are never independently shifted station by station.

- 10,435 / 21,120 Broad N families have waveform-consensus support for every displayed member.
- 43,508 / 69,464 non-anchor memberships have a reliable residual shift supported by at least two stations.
- The median family-level post-alignment high-energy CC is `0.898` across the complete Broad N population.

Members that do not pass the shared-shift check retain the original graph shift and are visibly labelled `graph shift only`. A high discovery similarity is therefore no longer presented as proof that the fixed-UTC waveforms have been successfully aligned.

Broad N entries are labeled `N only`, `also R`, and/or `also strong` according to whether at least two of their events also occur together in an exploratory or conservative family. Broad N is browser-only: its fixed-UTC waveforms are loaded on demand from the companion [waveform-data repository](https://github.com/Gemini-lv/parkfield-family-atlas-waveforms), and no Broad N PDFs are published.

## Catalog annotations

Catalog labels are independent validation metadata:

- `EQ k/n` counts family members associated with the NCEDC/NCSS earthquake catalog.
- `REP k/n` counts members associated with the published Parkfield repeater catalog.
- A family is labeled as previously reported only when at least two of its displayed members are associated with the same published repeater sequence.

No catalog association is not, by itself, proof that an event is new.

## Scope and caveat

The atlas publishes waveform evidence and family-level associations. It does not by itself provide definitive event locations, magnitudes, or independent confirmation for every catalog-unassociated candidate. Please use `CITATION.cff` when citing the dataset.
