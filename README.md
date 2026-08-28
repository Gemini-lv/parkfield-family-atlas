# Parkfield Family Atlas

**[Open the interactive waveform atlas →](https://gemini-lv.github.io/parkfield-family-atlas/)**

This public repository contains a results-only, ten-year visual atlas of cross-station waveform families observed at five Parkfield stations. It publishes aligned waveform evidence, searchable family metadata, and independent post-detection catalog associations.

## Method statement

The atlas was produced by a deterministic, catalog-independent signal-discovery workflow. It is **not a conventional machine-learning model**, is **not a supervised-learning system**, does **not** use neural-network classification, and does **not** require labeled earthquake examples for training. Existing earthquake catalogs are used only for post-detection evaluation and annotation; they do not decide which waveform families are included.

This is intentionally a results-only release. Implementation details are withheld while the associated scientific study is in preparation. The repository therefore does not include discovery code, training code, internal intermediate products, parameter-selection records, or engineering notes.

## Published evidence views

- **Strong evidence:** the original conservative population plus 11,784 strong waveform cores promoted from Broad N. A promoted non-anchor member requires at least three supporting stations, median high-energy CC of at least `0.85`, at least three station CC values of at least `0.80`, and no more than `0.25 s` of station-lag spread.
- **Weak evidence:** the original exploratory population plus 4,672 Broad-derived weak extensions. These retain every member that passes the shared two-station CC ≥`0.70` and lag-spread ≤`0.50 s` waveform check when the extension contains evidence not already represented by its strong core.
- **Unverified:** 10,685 Broad-derived candidate subsets containing only the anchor and members that failed the shared waveform-residual check. They are retained for auditability and are not presented as confirmed repeaters.

These names describe result populations, not machine-learning classes. Broad N now displays two separate quantities: the discovery-stage similarity used to rank the community, and a post-alignment waveform CC computed after residual alignment against the fixed-UTC traces. Their implementation and the discovery-stage representation are not disclosed here.

## Broad N waveform alignment

Broad N release `v2` checks the actual station waveforms after discovery. For each non-anchor event, local residual-lag evidence is estimated at every available station and reduced to one robust event-level consensus shift. That same shift is applied at all five stations; traces are never independently shifted station by station.

- 10,435 / 21,120 Broad N families have waveform-consensus support for every displayed member.
- 43,508 / 69,464 non-anchor memberships have a reliable residual shift supported by at least two stations.
- The median family-level post-alignment high-energy CC is `0.898` across the complete Broad N population.

Members that do not pass the shared-shift check retain the original graph shift and are visibly labelled `graph shift only`. A high discovery similarity is therefore no longer presented as proof that the fixed-UTC waveforms have been successfully aligned.

Promoted entries retain the original Broad N identifier and are labelled `promoted from Broad N`. Their fixed-UTC waveforms are loaded on demand from the companion [waveform-data repository](https://github.com/Gemini-lv/parkfield-family-atlas-waveforms), and no Broad-derived PDFs are published. The original 21,120 Broad N source communities remain recoverable from the versioned `v2` data release; the default atlas no longer treats Broad N as a final evidence class.

## Catalog annotations

Catalog labels are independent validation metadata:

- `EQ k/n` counts family members associated with the NCEDC/NCSS earthquake catalog.
- `REP k/n` counts members associated with the published Parkfield repeater catalog.
- A family is labeled as previously reported only when at least two of its displayed members are associated with the same published repeater sequence.

No catalog association is not, by itself, proof that an event is new.

## Scope and caveat

The atlas publishes waveform evidence and family-level associations. It does not by itself provide definitive event locations, magnitudes, or independent confirmation for every catalog-unassociated candidate. Please use `CITATION.cff` when citing the dataset.
