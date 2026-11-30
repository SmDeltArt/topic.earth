// Editorial publication order; never derive layer order from live feed timestamps.
export function timestamp(value) {
  const time = typeof value === 'string' && value.trim() ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : -Infinity;
}
export function publicationTime(item) {
  for (const value of [item?.publishedAt, item?.createdAt, item?.date]) {
    const time = timestamp(value);
    if (time !== -Infinity) return time;
  }
  return -Infinity;
}
export function newestFirst(items) {
  return [...items].sort((a,b) => {
    const x=publicationTime(a), y=publicationTime(b);
    return x===y ? 0 : x>y ? -1 : 1;
  });
}
export function editorialTopicOrder(items, layer) {
  if (layer.topicOrderField || layer.chronologySort === 'asc' || ['space','earths-fever','meteo-live'].includes(layer.id)) return [...items];
  const editorial = newestFirst(items.filter(item => !item.onlineLayerSignal));
  const live = items.filter(item => item.onlineLayerSignal);
  return [...editorial,...live];
}
