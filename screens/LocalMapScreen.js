import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { G, Path } from 'react-native-svg';
import UserLocationMarker, { UserLocationButton, UserLocationFeedback } from '../components/UserLocationMarker';
import useCampusLocation from '../hooks/useCampusLocation';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const pedestrianHighways = new Set(['footway', 'pedestrian', 'path', 'steps', 'corridor']);
const earthRadius = 6378137;
const radians = Math.PI / 180;

function collectLayers(features) {
  const layers = { plazas: [], roads: [], walkways: [], buildings: [] };

  for (const { geometry, properties = {} } of features) {
    const { type, coordinates } = geometry ?? {};
    const isPedestrian = pedestrianHighways.has(properties.highway);
    if (type === 'LineString' || type === 'MultiLineString') {
      if (!properties.highway) continue;
      const lines = type === 'LineString' ? [coordinates] : coordinates;
      layers[isPedestrian ? 'walkways' : 'roads'].push(...lines.map((line) => [line]));
    } else if (type === 'Polygon' || type === 'MultiPolygon') {
      const polygons = type === 'Polygon' ? [coordinates] : coordinates;
      if (properties.building && properties.building !== 'no') {
        layers.buildings.push(...polygons);
      } else if (isPedestrian && properties.area === 'yes') {
        layers.plazas.push(...polygons);
      }
    }
  }

  return layers;
}

function prepareMap(features) {
  const layers = collectLayers(features);
  const points = Object.values(layers).flat(3);
  const longitudes = points.map(([longitude]) => longitude);
  const latitudes = points.map(([, latitude]) => latitude);
  // The export's bbox covers the study area, but several ways extend beyond it.
  const west = Math.min(...longitudes);
  const east = Math.max(...longitudes);
  const south = Math.min(...latitudes);
  const north = Math.max(...latitudes);
  const metersPerLongitude = earthRadius * radians * Math.cos(((north + south) / 2) * radians);
  const metersPerLatitude = earthRadius * radians;
  const width = (east - west) * metersPerLongitude;
  const height = (north - south) * metersPerLatitude;
  const padding = Math.max(width, height) * 0.035;

  function toPath(shapes, closed = false) {
    return shapes.flatMap((rings) => rings.map((ring) => {
      const coordinates = ring.map(([lon, lat]) => {
        const x = (lon - west) * metersPerLongitude;
        const y = (north - lat) * metersPerLatitude;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      });
      return `M${coordinates.join('L')}${closed ? 'Z' : ''}`;
    })).join(' ');
  }

  return {
    viewBox: `${-padding} ${-padding} ${width + 2 * padding} ${height + 2 * padding}`,
    bounds: { x: -padding, y: -padding, width: width + 2 * padding, height: height + 2 * padding },
    project: ([longitude, latitude]) => ({
      x: (longitude - west) * metersPerLongitude,
      y: (north - latitude) * metersPerLatitude,
    }),
    plazas: toPath(layers.plazas, true),
    roads: toPath(layers.roads),
    walkways: toPath(layers.walkways),
    buildings: toPath(layers.buildings, true),
  };
}

export default function LocalMapScreen({ geojson, isHome = false }) {
  const map = useMemo(() => prepareMap(geojson.features), [geojson]);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const { coordinate, message, locating, locate } = useCampusLocation();
  const scale = Math.min(viewport.width / map.bounds.width, viewport.height / map.bounds.height);
  const projectedLocation = coordinate && scale > 0 ? map.project(coordinate) : null;
  const userPoint = projectedLocation ? {
    x: (viewport.width - map.bounds.width * scale) / 2 + (projectedLocation.x - map.bounds.x) * scale,
    y: (viewport.height - map.bounds.height * scale) / 2 + (projectedLocation.y - map.bounds.y) * scale,
  } : null;

  return (
    <SafeAreaView pointerEvents="box-none" style={styles.screen}>
      <View
        pointerEvents="box-none"
        style={styles.map}
        onLayout={({ nativeEvent: { layout: { width, height } } }) => {
          setViewport(current => current.width === width && current.height === height ? current : { width, height });
        }}
      >
        <Svg
          pointerEvents="none"
          accessible
          accessibilityRole="image"
          accessibilityLabel="Campus map showing roads, footpaths, and building outlines"
          width="100%" height="100%" viewBox={map.viewBox} preserveAspectRatio="xMidYMid meet"
        >
          <Path d={map.plazas} fill="#DCE9D9" fillRule="evenodd" stroke="#95AB95" strokeWidth={5} />
          <G fill="none" strokeLinecap="round" strokeLinejoin="round">
            <Path d={map.roads} stroke="#A2A69E" strokeWidth={23} />
            <Path d={map.roads} stroke="#FFFFFF" strokeWidth={14} />
            <Path d={map.walkways} stroke="#41766B" strokeWidth={8} />
          </G>
          <Path d={map.buildings} fill="#B4C3D3" fillRule="evenodd" stroke="#576E84" strokeWidth={6} />
        </Svg>
        {userPoint && <UserLocationMarker point={userPoint} />}
        <View style={[styles.controls, isHome && styles.homeControls]}>
          <UserLocationButton locating={locating} onPress={() => locate()} />
        </View>
        <UserLocationFeedback message={message} style={isHome && styles.homeFeedback} />
      </View>
      <Text style={styles.attribution}>{geojson.attribution} · ODbL</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F1' },
  map: { flex: 1, overflow: 'hidden' },
  controls: {
    ...floatingShadow,
    position: 'absolute',
    right: spacing.lg,
    bottom: 28,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
  },
  homeControls: { bottom: sizes.bottomControl + spacing.xl + spacing.md },
  homeFeedback: { bottom: sizes.bottomControl + spacing.xl + spacing.md },
  attribution: {
    ...typography.caption,
    alignSelf: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
});
