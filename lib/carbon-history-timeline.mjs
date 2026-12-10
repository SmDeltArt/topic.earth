export function carbonHistoryTime(point = {}, locale = 'en') {
  if (point.isCarbonHistoryIntro || point.id === 'carbon-history-intro') {
    return { badge: 'Overview', detail: 'Historical timeline · overview' };
  }
  const history = point.carbonHistory || {};
  const start = String(history.periodStart || point.date || '');
  const year = start.match(/^\d{4}/)?.[0];
  if (!year) return { badge: 'Timeline', detail: 'Historical timeline' };
  const endYear = String(history.periodEnd || '').match(/^\d{4}/)?.[0];
  if (endYear && endYear !== year) {
    const range = `${year}–${endYear}`;
    return { badge: range, detail: `Historical period · ${range}` };
  }
  if (history.chronologyType === 'context') {
    return { badge: `c. ${year}`, detail: `Historical context · c. ${year}` };
  }
  if (history.chronologyType === 'period') {
    return { badge: `${year}+`, detail: `Historical period · ${year} onward` };
  }
  if (history.datePrecision === 'year' || /-01-01$/.test(start)) {
    return { badge: year, detail: `Historical timeline · ${year}` };
  }
  const date = new Date(`${start.slice(0, 10)}T12:00:00Z`);
  const detail = Number.isNaN(date.getTime()) ? year : date.toLocaleDateString(locale, {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
  });
  return { badge: year, detail: `Historical timeline · ${detail}` };
}
