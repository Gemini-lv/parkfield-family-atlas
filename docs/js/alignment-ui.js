export function alignmentRefinementView(refinement = null) {
  if (!refinement) return {label:'alignment refinement unavailable', className:'alignment-unavailable', warning:''};
  const reliable = Number(refinement.reliableEventCount ?? 0);
  const total = Number(refinement.eventCount ?? 0);
  const median = Number(refinement.postAlignedMedianCc ?? 0);
  const minimum = Number(refinement.postAlignedMinimumCc ?? 0);
  const complete = Boolean(refinement.allEventsReliable) && reliable === total;
  return {
    label: `refined ${reliable}/${total} · post-aligned CC ${median.toFixed(3)} · minimum ${minimum.toFixed(3)}`,
    className: complete ? 'alignment-refined' : 'alignment-partial',
    warning: complete ? '' : `${Math.max(0, total - reliable)} members did not pass the shared cross-station shift check; their original graph shift is retained.`,
  };
}

export function familyEvidenceTierView(family) {
  const evidence = family?.populationEvidence ?? {};
  const tier = evidence.evidenceTier;
  const labels = {
    strong:'Strong waveform family',
    weak:'Weak waveform family',
    unverified:'Unverified Broad candidate',
  };
  const fallback = family?.constraint === 'strong' ? 'Conservative family' : family?.constraint === 'broad' ? 'Broad N community' : 'Exploratory family';
  return {
    tier: tier ?? family?.constraint ?? 'weak',
    label: labels[tier] ?? fallback,
    provenance: evidence.sourcePopulation === 'broad' ? `promoted from Broad N ${evidence.sourceBroadFamilyId ?? ''}`.trim() : '',
  };
}
