import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import useMapCamera from '../hooks/useMapCamera.web';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';
import { prepareGeoJsonMap } from './geoJsonMapGeometry';

const mapColors = {
  ground: '#f1f3ed',
  green: '#dce7d7',
  greenEdge: '#bccfb9',
  building: '#bac9d6',
  buildingEdge: '#627d92',
  road: '#fffcf6',
  roadEdge: '#adb5a8',
  footway: '#547e70',
  landmarkText: '#1e3547',
  streetText: '#45554d',
};

const emptySize = { width: 0, height: 0 };
const noMarkers = [];

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function visibleLabels(labels, toScreen, viewport, markers, zoom, isHome, controlsHidden) {
  const { width, height } = viewport;
  const occupied = markers.map(({ x, y }) => ({ left: x - 15, top: y - 43, right: x + 15, bottom: y + 3 }));
  if (!controlsHidden) occupied.push({
    left: width - 63, top: height - (isHome ? 246 : 166), right: width, bottom: height,
  });
  const result = [];

  for (const { text, shortText, kind, priority, anchors } of labels) {
    if (priority < 40 && width < 600 && zoom < 1.5) continue;
    const isRoad = kind === 'road';
    const name = shortText && width < 600 && zoom < 1.9 ? shortText : text;
    const fontSize = isRoad ? 11 : 13;
    const halfWidth = name.length * fontSize * (isRoad ? 0.27 : 0.28) + 4;
    const halfHeight = fontSize / 2 + 3;
    const offsets = isRoad ? [[0, 0]] : [[0, 0], [0, -17], [0, 17], [-18, 0], [18, 0], [0, -29], [0, 29]];
    for (const anchor of anchors) {
      const point = toScreen(anchor);
      const angle = anchor.angle ?? 0;
      const radians = angle * Math.PI / 180;
      const boundX = Math.abs(Math.cos(radians)) * halfWidth + Math.abs(Math.sin(radians)) * halfHeight;
      const boundY = Math.abs(Math.sin(radians)) * halfWidth + Math.abs(Math.cos(radians)) * halfHeight;
      let placed = false;

      for (const [offsetX, offsetY] of offsets) {
        const x = point.x + offsetX + (isRoad ? 8 * Math.sin(radians) : 0);
        const y = point.y + offsetY - (isRoad ? 8 * Math.cos(radians) : 0);
        const box = { left: x - boundX, right: x + boundX, top: y - boundY, bottom: y + boundY };
        if (box.left < 8 || box.right > width - 8 || box.top < (isHome ? 82 : 8) ||
          box.bottom > height - (isHome ? 93 : 20) || occupied.some(other => overlaps(box, other))) continue;
        occupied.push(box);
        result.push({ name, x, y, angle, fontSize, isRoad, kind });
        placed = true;
        break;
      }
      if (placed) break;
    }
  }
  return result;
}

function MapShapeLayer({ paths, ...props }) {
  return (
    <g {...props}>
      {paths.map((d, index) => (
        <path key={index} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
}

function MapButton({ label, onPress, disabled = false, children }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered, pressed }) => [
        styles.button,
        (hovered || pressed) && !disabled && styles.buttonActive,
        disabled && styles.buttonDisabled,
      ]}
    >
      {children}
    </Pressable>
  );
}

export default function GeoJsonMap({
  geojson, style, label = 'Campus map', renderMarkers, markerCoordinates = noMarkers,
  onBackgroundPress, controlsHidden = false,
}) {
  const map = useMemo(() => prepareGeoJsonMap(geojson), [geojson]);
  const [viewport, setViewport] = useState(emptySize);
  const isHome = Boolean(renderMarkers);
  const baseScale = map ? Math.max(0, Math.min(
    (viewport.width - 36) / map.focusSize.width,
    (viewport.height - (isHome ? 168 : 36)) / map.focusSize.height,
  )) : 0;
  const contentSize = map ? {
    width: map.contentSize.width * baseScale,
    height: map.contentSize.height * baseScale,
  } : emptySize;
  const {
    camera, surfaceRef, gestureProps, zoomIn, zoomOut, reset, canZoomIn, canZoomOut, isDragging,
  } = useMapCamera(viewport, contentSize, onBackgroundPress);
  const scale = baseScale * camera.zoom;
  const offsetX = viewport.width / 2 + camera.x;
  const offsetY = viewport.height / 2 + camera.y;
  const toScreen = ({ x, y }) => ({ x: offsetX + scale * x, y: offsetY + scale * y });
  const ready = map && scale > 0;
  const labels = ready ? visibleLabels(
    map.labels, toScreen, viewport, markerCoordinates.map(position => toScreen(map.project(position))),
    camera.zoom, isHome, controlsHidden,
  ) : [];

  function measure({ nativeEvent: { layout: { width, height } } }) {
    setViewport(previous => previous.width === width && previous.height === height ? previous : { width, height });
  }

  return (
    <View style={[styles.map, style]} onLayout={measure}>
      <div
        ref={surfaceRef}
        {...gestureProps}
        role="region"
        aria-label={label}
        aria-description="Drag or use arrow keys to move. Scroll, pinch, or use plus and minus to zoom. Press Home to reset the view."
        tabIndex={0}
        style={{
          position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none',
          cursor: isDragging ? 'grabbing' : 'grab', outlineOffset: -3,
        }}
      >
        {ready && (
          <svg
            role="img"
            aria-label={labels.length ? labels.map(({ name }) => name).join(', ') : 'Roads, footpaths, and building outlines'}
            width="100%"
            height="100%"
            viewBox={`0 0 ${viewport.width} ${viewport.height}`}
            style={{ display: 'block', pointerEvents: 'none' }}
          >
            <g transform={`translate(${offsetX} ${offsetY}) scale(${scale})`} strokeLinejoin="round" strokeLinecap="round">
              <MapShapeLayer paths={map.paths.areas} fill={mapColors.green} stroke={mapColors.greenEdge} strokeWidth={1} />
              <MapShapeLayer paths={map.paths.roads} fill="none" stroke={mapColors.roadEdge} strokeWidth={7} />
              <MapShapeLayer paths={map.paths.roads} fill="none" stroke={mapColors.road} strokeWidth={5} />
              <MapShapeLayer paths={map.paths.footways} fill="none" stroke={mapColors.footway} strokeWidth={2.25} />
              <MapShapeLayer paths={map.paths.buildings} fill={mapColors.building} stroke={mapColors.buildingEdge} strokeWidth={1.25} />
            </g>
            <g textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif"
              stroke="#fff" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
              {labels.map(({ name, x, y, angle, fontSize, isRoad, kind }) => (
                <text
                  key={name}
                  x={x}
                  y={y}
                  transform={angle ? `rotate(${angle} ${x} ${y})` : undefined}
                  fontSize={fontSize}
                  fontWeight={isRoad ? 550 : 650}
                  fill={isRoad || kind === 'area' ? mapColors.streetText : mapColors.landmarkText}
                >{name}</text>
              ))}
            </g>
          </svg>
        )}
      </div>
      {ready && renderMarkers && (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {renderMarkers((position) => {
            const { x, y } = toScreen(map.project(position));
            return { x: x * 100 / viewport.width, y: y * 100 / viewport.height };
          })}
        </View>
      )}
      {ready && !controlsHidden && (
        <View style={[styles.controls, isHome && styles.homeControls]}>
          <MapButton label="Zoom in" disabled={!canZoomIn} onPress={zoomIn}>
            <Text style={styles.buttonText}>+</Text>
          </MapButton>
          <MapButton label="Zoom out" disabled={!canZoomOut} onPress={zoomOut}>
            <Text style={styles.buttonText}>−</Text>
          </MapButton>
          <MapButton label="Reset map view" onPress={reset}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke={colors.text} strokeWidth="1.5" strokeLinecap="round">
              <circle cx="12" cy="12" r="6" />
              <path d="M12 2v4m0 12v4M2 12h4m12 0h4" />
            </svg>
          </MapButton>
        </View>
      )}
      {ready && geojson.attribution && (
        <View pointerEvents="none" style={styles.attributionArea}>
          <Text style={styles.attribution}>{geojson.attribution}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, backgroundColor: mapColors.ground, overflow: 'hidden' },
  controls: {
    ...floatingShadow,
    position: 'absolute',
    bottom: 28,
    right: spacing.lg,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  homeControls: { bottom: 100 },
  button: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonActive: { backgroundColor: colors.selected },
  buttonDisabled: { opacity: 0.35 },
  buttonText: { color: colors.text, fontSize: 24, lineHeight: 28 },
  attributionArea: { position: 'absolute', alignSelf: 'center', bottom: spacing.xs },
  attribution: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    color: mapColors.streetText,
    fontSize: 11,
    lineHeight: 15,
  },
});
