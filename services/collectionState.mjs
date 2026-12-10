export function collectionDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function initialCollectionEntries(examples) {
  return examples.map(({ pointId, savedAt }) => ({ pointId, savedAt }));
}

// A missing value means first use; an explicitly empty collection must stay empty.
export function readCollectionEntries(saved, legacy, examples, knownIds, today = collectionDate()) {
  let entries;
  if (saved !== null) {
    const parsed = JSON.parse(saved);
    if (parsed?.version !== 2 || !Array.isArray(parsed.entries)) throw new Error('Invalid collection data');
    entries = parsed.entries;
  } else if (legacy !== null) {
    const ids = JSON.parse(legacy);
    if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string')) throw new Error('Invalid legacy collection');
    const dates = new Map(examples.map(item => [item.pointId, item.savedAt]));
    entries = ids.map(pointId => ({ pointId, savedAt: dates.get(pointId) ?? today }));
  } else {
    entries = initialCollectionEntries(examples);
  }

  const seen = new Set();
  return entries.filter(entry => {
    if (typeof entry?.pointId !== 'string' || !isDateKey(entry.savedAt)) throw new Error('Invalid collection entry');
    if (!knownIds.has(entry.pointId) || seen.has(entry.pointId)) return false;
    seen.add(entry.pointId);
    return true;
  }).map(({ pointId, savedAt }) => ({ pointId, savedAt }));
}

export function serializeCollection(entries) {
  return JSON.stringify({ version: 2, entries });
}

export function collectionReducer(state, action) {
  switch (action.type) {
    case 'load':
      return { entries: action.entries, undoEntries: null };
    case 'toggle': {
      const saved = state.entries.some(entry => entry.pointId === action.pointId);
      return {
        entries: saved
          ? state.entries.filter(entry => entry.pointId !== action.pointId)
          : [{ pointId: action.pointId, savedAt: action.savedAt }, ...state.entries],
        // A later bookmark edit starts a new action; an old Undo must not erase it.
        undoEntries: null,
      };
    }
    case 'remove': {
      const ids = new Set(action.ids);
      const entries = state.entries.filter(entry => !ids.has(entry.pointId));
      return entries.length === state.entries.length ? state : { entries, undoEntries: state.entries };
    }
    case 'undo':
      return state.undoEntries ? { entries: state.undoEntries, undoEntries: null } : state;
    default:
      return state;
  }
}

export function buildCollectionItems(entries, points, examples) {
  const pointById = new Map(points.map(point => [point.id, point]));
  const exampleById = new Map(examples.map(item => [item.pointId, item]));
  return entries.flatMap(({ pointId, savedAt }) => {
    const point = pointById.get(pointId);
    if (!point) return [];
    const example = exampleById.get(pointId);
    return [{
      id: pointId,
      pointId,
      name: example?.name ?? point.name,
      address: example?.address ?? point.condition ?? '',
      type: point.kind,
      savedAt,
      imageSource: point.photoSources?.approach ?? point.photoSources?.detail ?? point.photoSources?.all?.[0] ?? null,
    }];
  });
}
