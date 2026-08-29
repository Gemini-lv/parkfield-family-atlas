function formattedCount(value) {
  return Number(value ?? 0).toLocaleString('en-US');
}

export function buildAtlasSummaryHtml(summary) {
  const strongTotal = formattedCount(summary.strongFamilyCount);
  const weakTotal = formattedCount(summary.weakFamilyCount);
  const strongAddition = formattedCount(summary.promotedStrongCoreCount);
  const weakAddition = formattedCount(summary.promotedWeakExtensionCount);
  const unverified = formattedCount(summary.unverifiedCandidateCount);
  const memberships = formattedCount(summary.eventCount);

  return `<div><strong>${strongTotal}</strong><span>Strong families · +${strongAddition} from Broad N</span></div><div><strong>${weakTotal}</strong><span>Weak families · +${weakAddition} from Broad N</span></div><div><strong>${unverified}</strong><span>Unverified Broad candidates</span></div><div><strong>${memberships}</strong><span>source memberships</span></div><div><strong>5</strong><span>fixed-UTC stations</span></div>`;
}
