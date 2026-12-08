import React, { useMemo } from 'react';
import { View } from 'react-native';

const FOOTWAYS = new Set(['footway', 'pedestrian', 'steps', 'path']);
const ROADS = new Set([
  'motorway', 'trunk', 'primary', 'secondary', 'tertiary',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link',
  'unclassified', 'residential', 'living_street', 'service', 'road', 'track', 'cycleway',
]);
const LAYERS = {
  building: { fill: '#e5e8ed', stroke: '#8a96a5', strokeWidth: 1 },
  road: { fill: 'none', stroke: '#68778a', strokeWidth: 2 },
  footway: { fill: 'none', stroke: '#338176', strokeWidth: 1.5 },
};

function mapPaths(geojson) {
  const features = geojson?.type === 'FeatureCollection'
    ? geojson.features : geojson?.type === 'Feature' ? [geojson] : [];
  const shapes = [];

  function collect(geometry, properties) {
    const { type, coordinates } = geometry ?? {};
    if (type === 'GeometryCollection') {
      for (const part of geometry.geometries ?? []) collect(part, properties);
      return;
    }
    const { building, 'building:part': part, highway, area } = properties;
    if (!Array.isArray(coordinates)) return;
    if ((type === 'Polygon' || type === 'MultiPolygon') && (
      (building && building !== 'no') || (part && part !== 'no')
    )) {
      for (const rings of type === 'Polygon' ? [coordinates] : coordinates) {
        if (!Array.isArray(rings)) continue;
        shapes.push({ layer: 'building', lines: rings });
      }
    } else if ((ROADS.has(highway) || FOOTWAYS.has(highway)) && area !== 'yes' &&
      (type === 'LineString' || type === 'MultiLineString')) {
      const layer = FOOTWAYS.has(highway) ? 'footway' : 'road';
      shapes.push({ layer, lines: type === 'LineString' ? [coordinates] : coordinates });
    }
  }

  for (const feature of features ?? []) collect(feature?.geometry, feature?.properties ?? {});
  const paths = shapes.map(({ layer, lines }) => ({
    layer,
    lines: lines.filter(line => Array.isArray(line) &&
      line.length >= (layer === 'building' ? 4 : 2) &&
      line.every(point => Array.isArray(point) &&
        Number.isFinite(point[0]) && Number.isFinite(point[1]))),
  })).filter(shape => shape.lines.length);
  if (!paths.length) return null;

  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const { lines } of paths) {
    for (const line of lines) {
      for (const [lon, lat] of line) {
        west = Math.min(west, lon);
        east = Math.max(east, lon);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
    }
  }

  // Campus scale: account for the difference between longitude and latitude distances.
  const longitudeScale = Math.cos((south + north) / 2 * Math.PI / 180);
  const width = (east - west) * longitudeScale;
  const height = north - south;
  const unit = 1000 / (Math.max(width, height) || 1);
  const padding = 24;
  const layers = Object.fromEntries(Object.keys(LAYERS).map(layer => [layer, []]));
  for (const { layer, lines } of paths) {
    const d = lines.map(line => {
      const points = line.map(([lon, lat]) =>
        `${(lon - west) * longitudeScale * unit} ${(north - lat) * unit}`);
      return `M${points.join(' L')}${layer === 'building' ? ' Z' : ''}`;
    }).join(' ');
    layers[layer].push(d);
  }
  return {
    layers,
    viewBox: `${-padding} ${-padding} ${width * unit + 2 * padding} ${height * unit + 2 * padding}`,
  };
}

/**
 * Renders local WGS84 GeoJSON using OSM-style highway and building properties.
 * The parent should give the map a height, or pass one in style.
 *
 * Example for App.js (data/campus.json is your own local GeoJSON file):
 * import GeoJsonMap from './components/GeoJsonMap';
 * import campus from './data/campus.json';
 * <GeoJsonMap geojson={campus} style={{ flex: 0, height: 360 }} />
 */
export default function GeoJsonMap({ geojson, style, label = '校园地图' }) {
  const map = useMemo(() => mapPaths(geojson), [geojson]);
  return (
    <View style={[{ flex: 1, backgroundColor: '#f6f7f9', overflow: 'hidden' }, style]}>
      {map && (
        <svg role="img" aria-label={label} width="100%" height="100%"
          viewBox={map.viewBox} preserveAspectRatio="xMidYMid meet"
          style={{ position: 'absolute', inset: 0 }}>
          {Object.entries(map.layers).map(([layer, paths]) => (
            <g key={layer} {...LAYERS[layer]}>
              {paths.map((d, index) => (
                <path key={index} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round" strokeLinecap="round" />
              ))}
            </g>
          ))}
        </svg>
      )}
    </View>
  );
}
