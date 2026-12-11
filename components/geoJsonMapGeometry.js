import { campusMapLabels } from '../data/campusMapLabels';

const footways = new Set(['footway', 'pedestrian', 'steps', 'path', 'corridor']);

function isPosition(point) {
  return Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]);
}

function collectShapes(geometry, properties, shapes, label) {
  const { type, coordinates } = geometry ?? {};
  if (type === 'GeometryCollection') {
    for (const part of geometry.geometries ?? []) collectShapes(part, properties, shapes, label);
    return;
  }
  if (!Array.isArray(coordinates)) return;

  const { building, 'building:part': buildingPart, highway, area, leisure, natural, amenity } = properties;
  if (type === 'Polygon' || type === 'MultiPolygon') {
    const isBuilding = (building && building !== 'no') || (buildingPart && buildingPart !== 'no');
    const isGreenSpace = leisure === 'park' || leisure === 'pitch';
    const isPlaza = footways.has(highway) && area === 'yes';
    const isWater = natural === 'water' || amenity === 'fountain';
    const isParking = amenity === 'parking';
    if (!isBuilding && !isGreenSpace && !isPlaza && !isWater && !isParking && !label) return;
    for (const rings of type === 'Polygon' ? [coordinates] : coordinates) {
      if (!Array.isArray(rings)) continue;
      const lines = rings.filter(ring => Array.isArray(ring) && ring.length >= 4 && ring.every(isPosition));
      if (lines.length) shapes.push({ layer: isBuilding ? 'buildings' : isWater ? 'water' : isParking ? 'parking' : 'areas', lines, closed: true, label });
    }
  } else if (highway && area !== 'yes' && (type === 'LineString' || type === 'MultiLineString')) {
    const lines = (type === 'LineString' ? [coordinates] : coordinates)
      .filter(line => Array.isArray(line) && line.length >= 2 && line.every(isPosition));
    if (lines.length) shapes.push({ layer: footways.has(highway) ? 'footways' : 'roads', lines, label });
  }
}

function boundsFor(shapes) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const { lines } of shapes) {
    for (const line of lines) {
      for (const [longitude, latitude] of line) {
        west = Math.min(west, longitude);
        east = Math.max(east, longitude);
        south = Math.min(south, latitude);
        north = Math.max(north, latitude);
      }
    }
  }
  return [west, south, east, north];
}

function polygonCenter(ring) {
  let area = 0, x = 0, y = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const start = ring[index];
    const end = ring[(index + 1) % ring.length];
    const cross = start.x * end.y - end.x * start.y;
    area += cross;
    x += (start.x + end.x) * cross;
    y += (start.y + end.y) * cross;
  }
  return area ? { x: x / (3 * area), y: y / (3 * area), angle: 0 } : ring[0];
}

function roadAnchors(lines, focusSize) {
  const anchors = [];
  for (const line of lines) {
    for (let index = 1; index < line.length; index += 1) {
      const start = line[index - 1];
      const end = line[index];
      const dx = end.x - start.x, dy = end.y - start.y;
      const length = Math.hypot(dx, dy);
      if (length < 8) continue;
      const angle = (Math.atan2(dy, dx) * 180 / Math.PI + 270) % 180 - 90;
      const count = Math.ceil(length / 65);
      for (let step = 0; step < count; step += 1) {
        const ratio = (step + 0.5) / count;
        const x = start.x + ratio * dx, y = start.y + ratio * dy;
        const outside = Math.max(0, Math.abs(x) - focusSize.width / 2)
          + Math.max(0, Math.abs(y) - focusSize.height / 2);
        anchors.push({ x, y, angle, score: outside * 3 + Math.hypot(x, y) });
      }
    }
  }
  return anchors.sort((left, right) => left.score - right.score);
}

export function prepareGeoJsonMap(geojson) {
  const features = geojson?.type === 'FeatureCollection'
    ? geojson.features : geojson?.type === 'Feature' ? [geojson] : [];
  const shapes = [];
  const pointLabels = [];
  for (const feature of features ?? []) {
    const properties = feature?.properties ?? {};
    const label = campusMapLabels[feature?.id ?? properties['@id']];
    const englishName = properties['name:en'];
    const namedLabel = label && { ...label, text: englishName || label.text };
    const geometry = feature?.geometry;
    if (namedLabel && geometry?.type === 'Point' && isPosition(geometry.coordinates)) {
      pointLabels.push({ ...namedLabel, coordinate: geometry.coordinates });
    }
    collectShapes(geometry, properties, shapes, namedLabel);
  }
  if (!shapes.length) return null;

  const bounds = boundsFor(shapes);
  const bbox = geojson?.bbox;
  const [west, south, east, north] = bbox?.length === 4 && bbox.every(Number.isFinite)
    && bbox[0] < bbox[2] && bbox[1] < bbox[3] ? bbox : bounds;
  const latitude = (south + north) / 2;
  const longitude = (west + east) / 2;
  const longitudeScale = Math.cos(latitude * Math.PI / 180) * 100000;
  const project = ([lon, lat]) => ({ x: (lon - longitude) * longitudeScale, y: (latitude - lat) * 100000 });
  const unproject = ({ x, y }) => [longitude + x / longitudeScale, latitude - y / 100000];
  const focusSize = {
    width: Math.max(1, (east - west) * longitudeScale),
    height: Math.max(1, (north - south) * 100000),
  };
  const northwest = project([bounds[0], bounds[3]]);
  const southeast = project([bounds[2], bounds[1]]);
  const contentSize = {
    width: 2 * Math.max(Math.abs(northwest.x), Math.abs(southeast.x), focusSize.width / 2),
    height: 2 * Math.max(Math.abs(northwest.y), Math.abs(southeast.y), focusSize.height / 2),
  };
  const paths = { areas: [], roads: [], footways: [], buildings: [], water: [], parking: [] };
  const labels = pointLabels.map(({ coordinate, ...label }) => ({
    ...label,
    anchors: [{ ...project(label.anchor ?? coordinate), angle: 0 }],
  }));
  for (const { layer, lines, closed, label } of shapes) {
    const projected = lines.map(line => line.map(project));
    const path = projected.map(line => {
      const points = line.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`);
      return `M${points.join(' L')}${closed ? ' Z' : ''}`;
    }).join(' ');
    paths[layer].push(path);

    if (label) {
      const anchors = closed
        ? [label.anchor ? project(label.anchor) : polygonCenter(projected[0])]
        : roadAnchors(projected, focusSize);
      labels.push({ ...label, anchors });
    }
  }
  labels.sort((left, right) => right.priority - left.priority);
  return { paths, labels, focusSize, contentSize, project, unproject };
}
