const suggestionLimit = 5;

function normalize(value) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');
}

function matchRank(names, query) {
  if (names.some(name => name === query)) return 0;
  if (names.some(name => name.startsWith(query))) return 1;
  if (names.some(name => name.split(/[\s·-]+/u).some(word => word.startsWith(query)))) return 2;
  if (names.some(name => name.includes(query))) return 3;
  return Infinity;
}

export function createCampusPlaceSuggest(geojson, campusMapLabels) {
  const index = geojson.features.flatMap(({ id, properties }) => {
    const placeId = id ?? properties?.['@id'];
    const label = campusMapLabels[placeId];
    if (!label) return [];

    const title = label.shortText || properties?.['name:en'] || label.text;
    const originalName = properties?.name;
    const names = [title, label.text, label.shortText, originalName, properties?.['name:en']];
    if (title === 'Milan Building') names.push('Milano Building');
    const subtitle = originalName && originalName !== title ? originalName : undefined;
    return [{ id: placeId, title, subtitle, names: names.filter(Boolean).map(normalize), priority: label.priority }];
  });

  return function suggest(value) {
    const query = normalize(value);
    if (!query) return [];

    return index.map(place => ({ place, rank: matchRank(place.names, query) }))
      .filter(({ rank }) => Number.isFinite(rank))
      .sort((a, b) => a.rank - b.rank || b.place.priority - a.place.priority)
      .slice(0, suggestionLimit)
      .map(({ place: { id, title, subtitle } }) => ({ id, title, subtitle }));
  };
}
