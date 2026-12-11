export const maxCommentLength = 500;
export const communityLimits = { markers: 300, reviews: 3000 };
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/;
const markerTypes = ['steps', 'steep-slope', 'narrow-path', 'uneven-road', 'warning',
  'accessibility', 'bicycle-lane', 'tactile-paving'];

export function normalizeCommunityItem(kind, item, bounds) {
  if (!item || typeof item.id !== 'string' || !idPattern.test(item.id)) return null;
  const { id } = item;
  if (kind === 'review') {
    const { pointId, author, text, createdAt } = item;
    if (typeof pointId !== 'string' || !idPattern.test(pointId) ||
      typeof author !== 'string' || !author.trim() || author.length > 40 ||
      typeof text !== 'string' || !text.trim() || text.length > maxCommentLength ||
      !Number.isInteger(createdAt) || createdAt < 0 || !Number.isFinite(new Date(createdAt).getTime())) return null;
    return { id, pointId, author: author.trim(), text: text.trim(), createdAt };
  }
  if (kind !== 'marker' || !id.startsWith('local-marker-')) return null;
  const { name, description, barrierType, mapCoordinate } = item;
  if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
    typeof description !== 'string' || description.length > 1500 ||
    !markerTypes.includes(barrierType) || !Array.isArray(mapCoordinate) ||
    mapCoordinate.length !== 2 || !mapCoordinate.every(Number.isFinite)) return null;
  const [longitude, latitude] = mapCoordinate;
  if (longitude < bounds[0] || longitude > bounds[2] || latitude < bounds[1] || latitude > bounds[3]) return null;
  return { id, name: name.trim(), description: description.trim(), barrierType, mapCoordinate: [longitude, latitude] };
}
