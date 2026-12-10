function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function filterCollection(items, { days, type = 'all', query = '' } = {}, now = new Date()) {
  const search = query.trim().toLocaleLowerCase();
  const start = new Date(now);
  if (days) start.setDate(start.getDate() - days + 1);
  const since = days ? localDateKey(start) : null;
  const today = localDateKey(now);
  return items.filter(item => {
    const savedDate = item.savedAt.slice(0, 10);
    return (type === 'all' || item.type === type)
      && (!since || (savedDate >= since && savedDate <= today))
      && (!search || `${item.name} ${item.address}`.toLocaleLowerCase().includes(search));
  });
}

export function formatCollectionDate(value) {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
