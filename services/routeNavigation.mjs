const radians = Math.PI / 180;
const metersPerDegree = 6371008.8 * radians;

export const watchTurnDistanceMeters = 5;

function isCoordinate(value) {
  return Array.isArray(value) && Number.isFinite(value[0]) && Number.isFinite(value[1])
    && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;
}

// Campus routes are short enough to work in a local meter grid.
export function createRouteNavigation(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 2 || !coordinates.every(isCoordinate)) {
    throw new TypeError('Expected a route with at least two [longitude, latitude] points');
  }
  const [longitude, latitude] = coordinates[0];
  const longitudeScale = metersPerDegree * Math.cos(latitude * radians);
  const project = ([lon, lat]) => [(lon - longitude) * longitudeScale, (lat - latitude) * metersPerDegree];
  const points = coordinates.map(project);
  const segments = [];
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [x, y] = points[index - 1];
    const dx = points[index][0] - x;
    const dy = points[index][1] - y;
    const length = Math.hypot(dx, dy);
    if (length < 0.1) continue;
    segments.push({ x, y, dx, dy, length, start: total });
    total += length;
  }
  if (!segments.length) throw new RangeError('Route has no measurable length');

  const turns = [];
  for (let index = 1; index < segments.length; index += 1) {
    const before = segments[index - 1];
    const after = segments[index];
    const cross = before.dx * after.dy - before.dy * after.dx;
    const dot = before.dx * after.dx + before.dy * after.dy;
    const angle = Math.atan2(cross, dot) / radians;
    if (Math.abs(angle) < 40) continue;
    const direction = Math.abs(angle) >= 150 ? 'u_turn' : angle > 0 ? 'left' : 'right';
    turns.push({ id: index, direction, at: after.start });
  }

  const destination = points.at(-1);
  return {
    totalDistanceMeters: Math.round(total),
    update(coordinate, previous = null) {
      if (!isCoordinate(coordinate)) return { ...previous, status: 'waiting_for_location' };
      const [x, y] = project(coordinate);
      let nearest;
      for (const segment of segments) {
        const { dx, dy, length, start } = segment;
        const fraction = Math.max(0, Math.min(1,
          ((x - segment.x) * dx + (y - segment.y) * dy) / (length * length)));
        const offset = Math.hypot(x - segment.x - fraction * dx, y - segment.y - fraction * dy);
        const along = start + length * fraction;
        // Prefer continuity where two portions of the route share the same location.
        const prior = previous?.progressMeters ?? 0;
        const sameDistance = nearest && Math.abs(offset - nearest.offset) <= 1;
        if (!nearest || (sameDistance
          ? Math.abs(along - prior) < Math.abs(nearest.along - prior)
          : offset < nearest.offset)) {
          nearest = { offset, along };
        }
      }

      const distanceFromRouteMeters = Math.round(nearest.offset);
      const destinationDistance = Math.hypot(destination[0] - x, destination[1] - y);
      const arrived = total - nearest.along <= 12 && destinationDistance <= 12;
      // Require two fixes away from the route to avoid alerts on a single GPS jump.
      const offRouteFixes = nearest.offset > 25 ? (previous?.offRouteFixes ?? 0) + 1 : 0;
      const status = arrived ? 'arrived' : offRouteFixes >= 2 ? 'off_route' : 'en_route';
      const progress = offRouteFixes && previous ? previous.progressMeters ?? nearest.along : nearest.along;
      const next = turns.find(turn => turn.at >= progress - 3);
      // A GPS update can jump from before a turn to beyond the on-screen prompt.
      const crossedTurn = previous?.status === 'en_route' && !previous.offRouteFixes &&
        turns.findLast(turn => turn.at >= previous.progressMeters &&
          turn.at < progress && progress - turn.at <= watchTurnDistanceMeters);
      return {
        status,
        progressMeters: progress,
        remainingDistanceMeters: arrived ? 0 : Math.round(total - progress),
        distanceFromRouteMeters,
        offRouteFixes,
        crossedTurn: arrived || offRouteFixes || !crossedTurn ? null : {
          id: crossedTurn.id,
          direction: crossedTurn.direction,
        },
        nextTurn: arrived || offRouteFixes || !next ? null : {
          id: next.id,
          direction: next.direction,
          distanceMeters: Math.max(0, next.at - progress),
        },
      };
    },
  };
}
