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

 // Promote a layer using editorial publication dates, not live weather/feed refreshes.
export function newestActiveLayers(layers, points = []) {
  const activity = new Map(layers.map(layer => [layer.id, publicationTime(layer)]));
  for (const point of points) {
    if (!activity.has(point.category) || point.onlineLayerSignal || point.isRealtimeMeteo || point.isAutoMeteoEvent || point.worldMeteoRuntime || point.category === 'meteo-live') continue;
    // Legacy event dates may describe historical or future events, not publication.
    const time = Math.max(timestamp(point.publishedAt), timestamp(point.createdAt));
    activity.set(point.category, Math.max(activity.get(point.category), time));
  }
  return [...layers].sort((a,b) => {
    const x=activity.get(a.id), y=activity.get(b.id);
    return x===y ? 0 : x>y ? -1 : 1;
  });
}
