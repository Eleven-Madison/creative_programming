import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as MapText } from 'react-native-svg';
import { colors, radii, spacing, typography } from '../theme';
import { CENTERED_CAMERA, createMapFrame, mapTransform, visibleLabels } from './campusMapViewport';
import { prepareGeoJsonMap } from './geoJsonMapGeometry';
import { isMappedCollectionPoint } from '../services/collectionDestination.mjs';

const geojson = require('../data/milan_building_area_v2.geojson');
const map = prepareGeoJsonMap(geojson);
const palette = {
  ground: '#F1F3ED', green: '#DCE7D7', greenEdge: '#BCCFB9',
  building: '#BAC9D6', buildingEdge: '#627D92', road: '#FFFCF6',
  roadEdge: '#ADB5A8', footway: '#547E70', landmarkText: '#1E3547', streetText: '#45554D',
};
const detailZoom = 1.8;

function ShapeLayer({ paths, ...props }) {
  return (
    <G {...props}>
      {paths.map((d, index) => <Path key={index} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" />)}
    </G>
  );
}

export default function CollectionLocationMap({ point }) {
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const mapped = Boolean(map) && isMappedCollectionPoint(point, geojson.bbox);
  const coordinate = mapped ? map.project(point.mapCoordinate) : null;
  const frame = createMapFrame(map, viewport);
  // Move the actual coordinate to the frame center before zooming. This keeps
  // the marker's tip anchored to the same location at every preview size.
  const focusedFrame = coordinate ? {
    ...frame,
    originX: frame.centerX - coordinate.x * frame.scale,
    originY: frame.centerY - coordinate.y * frame.scale,
  } : frame;
  const camera = coordinate ? { ...CENTERED_CAMERA, zoom: detailZoom } : CENTERED_CAMERA;
  const { scale, x, y, toScreen } = mapTransform(focusedFrame, camera);
  const ready = Boolean(map) && viewport.width > 0 && viewport.height > 0;
  const pin = ready && coordinate ? toScreen(coordinate) : null;
  const labels = ready ? visibleLabels(
    map.labels, toScreen, viewport, pin ? [{ x: pin.x, y: pin.y - 20, radius: 26 }] : [],
    camera.zoom, { controlsHidden: true },
  ) : [];
  const message = !map ? 'Map preview unavailable.'
    : mapped ? null : 'This location is outside the available campus map.';

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={mapped ? 'Campus map showing ' + point.name : 'Campus overview. ' + message}
      pointerEvents="none"
      style={styles.map}
      onLayout={({ nativeEvent: { layout: { width, height } } }) => {
        setViewport(current => current.width === width && current.height === height ? current : { width, height });
      }}
    >
      {ready && (
        <Svg pointerEvents="none" accessible={false} width="100%" height="100%" viewBox={`0 0 ${viewport.width} ${viewport.height}`}>
          <G transform={`translate(${x} ${y}) scale(${scale})`} strokeLinejoin="round" strokeLinecap="round">
            <ShapeLayer paths={map.paths.areas} fill={palette.green} stroke={palette.greenEdge} strokeWidth={1} />
            <ShapeLayer paths={map.paths.roads} fill="none" stroke={palette.roadEdge} strokeWidth={7} />
            <ShapeLayer paths={map.paths.roads} fill="none" stroke={palette.road} strokeWidth={5} />
            <ShapeLayer paths={map.paths.footways} fill="none" stroke={palette.footway} strokeWidth={2.25} />
            <ShapeLayer paths={map.paths.buildings} fill={palette.building} stroke={palette.buildingEdge} strokeWidth={1.25} />
          </G>
          {labels.map(({ name, x: labelX, y: labelY, angle, fontSize, isRoad, kind }) => {
            const props = { x: labelX, y: labelY, fontSize, fontWeight: isRoad ? '500' : '700', alignmentBaseline: 'middle', textAnchor: 'middle' };
            return (
              <G key={name} transform={angle ? `rotate(${angle} ${labelX} ${labelY})` : undefined}>
                <MapText {...props} fill="#FFF" stroke="#FFF" strokeWidth={2.5} strokeLinejoin="round">{name}</MapText>
                <MapText {...props} fill={isRoad || kind === 'area' ? palette.streetText : palette.landmarkText}>{name}</MapText>
              </G>
            );
          })}
          {pin && (
            <G transform={`translate(${pin.x - 16} ${pin.y - 39})`}>
              <Path d="M16 39C10 32 1 24 1 16a15 15 0 0 1 30 0c0 8-9 16-15 23Z" fill={colors.text} stroke="#FFF" strokeWidth={1.5} />
              <Circle cx={16} cy={16} r={5.5} fill="#FFF" />
            </G>
          )}
        </Svg>
      )}
      {!!message && <View style={styles.message}><Text style={styles.messageText}>{message}</Text></View>}
      <View style={styles.attributionArea}>
        <Text style={styles.attribution}>{geojson.attribution || '© OpenStreetMap contributors'} · ODbL</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { ...StyleSheet.absoluteFillObject, backgroundColor: palette.ground, overflow: 'hidden', borderRadius: radii.photo },
  attributionArea: { position: 'absolute', right: 0, bottom: 0, maxWidth: '100%', paddingHorizontal: spacing.xs, paddingVertical: 2, backgroundColor: 'rgba(255,255,255,0.88)' },
  attribution: { fontSize: 9, lineHeight: 13, color: colors.placeholder },
  message: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.xl, padding: spacing.sm, borderRadius: radii.photo, backgroundColor: colors.surface },
  messageText: { ...typography.caption, textAlign: 'center' },
});
