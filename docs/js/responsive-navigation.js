export function revealViewerForViewport(viewportWidth, viewer) {
  if (viewportWidth > 1000) return false;
  viewer.scrollIntoView({behavior: 'smooth', block: 'start'});
  return true;
}
