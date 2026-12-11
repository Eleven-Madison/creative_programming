import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import useCampusLocation from '../hooks/useCampusLocation';
import useMapCamera from '../hooks/useMapCamera.web';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';
import { prepareGeoJsonMap } from './geoJsonMapGeometry';
import { createMapFrame, mapTransform, visibleLabels } from './campusMapViewport';
import UserLocationMarker, {
  UserLocationButton, UserLocationFeedback, userLocationMarkerRadius,
} from './UserLocationMarker';

const mapColors = {
  ground: '#f1f3ed',
  green: '#dce7d7',
  greenEdge: '#bccfb9',
  water: '#B5D9E5',
  waterEdge: '#86B5C6',
  parking: '#E7E3D8',
  parkingEdge: '#B8AE9B',
  landmarkDot: '#735842',
  building: '#bac9d6',
  buildingEdge: '#627d92',
  road: '#fffcf6',
  roadEdge: '#adb5a8',
  footway: '#547e70',
  landmarkText: '#1e3547',
  streetText: '#45554d',
  route: '#086860',
};

const emptySize = { width: 0, height: 0 };
const noMarkers = [];
const noRoute = [];

function MapShapeLayer({ paths, ...props }) {
  return (
    <g {...props}>
      {paths.map((d, index) => (
        <path key={index} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
}

function MapButton({ label, onPress, disabled = false, size = sizes.touchTarget, children }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered, pressed }) => [
        styles.button,
        { width: size, height: size },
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
  onBackgroundPress, controlsHidden = false, routePoints, topInset = 0, isRouteMap = false,
  mapOnly = false, onCenterCoordinateChange, followLocation = false, heading = null, trackHeading = followLocation,
}) {
  const hideControls = controlsHidden || mapOnly;
  const map = useMemo(() => prepareGeoJsonMap(geojson), [geojson]);
  const [viewport, setViewport] = useState(emptySize);
  const [following, setFollowing] = useState(true);
  const { coordinate, message, locating, locate } = useCampusLocation();
  const latestCenter = useRef(null);
  const reportedCenter = useRef(null);
  const isHome = Boolean(renderMarkers);
  const projectedRoute = useMemo(() => (
    map && routePoints?.length ? routePoints.map(map.project) : noRoute
  ), [map, routePoints]);
  const frame = createMapFrame(map, viewport, { isHome, isRouteMap, topInset, projectedRoute });
  const contentSize = map ? {
    width: map.contentSize.width * frame.scale,
    height: map.contentSize.height * frame.scale,
  } : emptySize;
  const {
    camera, surfaceRef, gestureProps, zoomIn, zoomOut, reset, centerOn, canZoomIn, canZoomOut, isDragging,
  } = useMapCamera(viewport, contentSize, onBackgroundPress, {
    x: frame.centerX, y: frame.centerY, resetKey: projectedRoute,
  });
  const { scale, x: offsetX, y: offsetY, toScreen } = mapTransform(frame, camera);
  const ready = map && scale > 0;
  const screenRoute = ready && projectedRoute.length ? projectedRoute.map(toScreen) : noRoute;
  const routeEnds = screenRoute.length ? [screenRoute[0], screenRoute.at(-1)] : noRoute;
  const visibleMarkers = ready ? markerCoordinates.map(position => toScreen(map.project(position))) : noMarkers;
  const userPoint = !mapOnly && ready && coordinate ? toScreen(map.project(coordinate)) : null;
  const controlSize = isHome ? sizes.mapControlButton : sizes.touchTarget;
  const labels = ready ? visibleLabels(
    map.labels, toScreen, viewport,
    [
      ...visibleMarkers,
      ...routeEnds.map(point => ({ ...point, radius: 10 })),
      ...(userPoint ? [{ ...userPoint, radius: userLocationMarkerRadius }] : []),
    ],
    camera.zoom, {
      isHome, controlsHidden: hideControls, topInset: frame.topInset, compactControls: frame.compactControls, controlSize,
    },
  ) : [];

  useLayoutEffect(() => {
    latestCenter.current = position => {
      if (ready) centerOn(frame, map.project(position));
    };
  });

  useLayoutEffect(() => {
    if (!onCenterCoordinateChange) {
      reportedCenter.current = null;
      return;
    }
    if (!map || !viewport.width || !viewport.height || !Number.isFinite(scale) || scale <= 0) return;
    const coordinate = map.unproject({
      x: (viewport.width / 2 - offsetX) / scale,
      y: (viewport.height / 2 - offsetY) / scale,
    });
    const previous = reportedCenter.current;
    if (previous && previous[0] === coordinate[0] && previous[1] === coordinate[1]) return;
    reportedCenter.current = coordinate;
    onCenterCoordinateChange(coordinate);
  }, [map, viewport.width, viewport.height, scale, offsetX, offsetY, onCenterCoordinateChange]);

  useLayoutEffect(() => {
    if (isDragging) setFollowing(false);
    else if (followLocation && following && coordinate) latestCenter.current?.(coordinate);
  }, [isDragging, followLocation, following, coordinate, frame.scale, frame.originX, frame.originY]);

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
              <MapShapeLayer paths={map.paths.parking} fill={mapColors.parking} stroke={mapColors.parkingEdge} strokeWidth={1} />
              <MapShapeLayer paths={map.paths.water} fill={mapColors.water} stroke={mapColors.waterEdge} strokeWidth={1} />
              <MapShapeLayer paths={map.paths.buildings} fill={mapColors.building} stroke={mapColors.buildingEdge} strokeWidth={1.25} />
            </g>
            {screenRoute.length >= 2 && (
              <g strokeLinejoin="round" strokeLinecap="round" fill="none">
                <polyline points={screenRoute.map(({ x, y }) => `${x},${y}`).join(' ')}
                  data-testid="calculated-route-line" stroke={mapColors.route} strokeWidth={5} />
                {routeEnds.map(({ x, y }, index) => (
                  <circle key={index} cx={x} cy={y} r={6}
                    fill={index === 0 ? colors.routeStart : colors.routeEnd} stroke="#fff" strokeWidth={2} />
                ))}
              </g>
            )}
            <g textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif"
              stroke="#fff" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
              {labels.map(({ labelIndex, name, x, y, angle, fontSize, isRoad, kind, anchor }) => (
                <g key={labelIndex} transform={angle ? `rotate(${angle} ${x} ${y})` : undefined}>
                  {kind === 'poi' && <circle cx={anchor.x} cy={anchor.y} r={3.5} fill={mapColors.landmarkDot} strokeWidth={1.5} />}
                  <text
                    x={x}
                    y={y}
                    fontSize={fontSize}
                    fontWeight={isRoad ? 550 : 650}
                    fill={isRoad || kind === 'area' ? mapColors.streetText : mapColors.landmarkText}
                  >{name}</text>
                </g>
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
      <UserLocationMarker point={userPoint} heading={heading} trackHeading={trackHeading} />
      {ready && !hideControls && (
        <View style={[styles.controls, !isHome && styles.standardControls, isHome && styles.homeControls, frame.compactControls && styles.compactControls]}>
          <MapButton label="Zoom in" size={controlSize} disabled={!canZoomIn} onPress={zoomIn}>
            <Text style={[styles.buttonText, isHome && styles.homeButtonText]}>+</Text>
          </MapButton>
          <MapButton label="Zoom out" size={controlSize} disabled={!canZoomOut} onPress={zoomOut}>
            <Text style={[styles.buttonText, isHome && styles.homeButtonText]}>−</Text>
          </MapButton>
          <MapButton label="Reset map view" size={controlSize} onPress={() => {
            setFollowing(false);
            reset();
          }}>
            <svg aria-hidden="true" width={20} height={20}
              viewBox="0 0 24 24" fill="none"
              stroke={colors.text} strokeWidth="1.5" strokeLinecap="round">
              <circle cx="12" cy="12" r={isHome ? 7 : 6} />
              <path d={isHome ? 'M12 1v4m0 14v4M1 12h4m14 0h4' : 'M12 2v4m0 12v4M2 12h4m12 0h4'} />
            </svg>
          </MapButton>
          <UserLocationButton size={controlSize} locating={locating}
            onPress={() => {
              setFollowing(true);
              locate(position => latestCenter.current(position));
            }} />
        </View>
      )}
      {!hideControls && !followLocation && (
        <UserLocationFeedback message={message} style={isHome ? styles.homeFeedback : frame.compactControls && styles.compactFeedback} />
      )}
      {ready && geojson.attribution && (
        <View pointerEvents="none" style={styles.attributionArea}>
          <Text style={styles.attribution}>{geojson.attribution}{isRouteMap ? ' · ODbL' : ''}</Text>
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
    right: spacing.lg,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  standardControls: { bottom: 28 },
  homeControls: {
    top: '50%',
    marginTop: -sizes.mapControlButton * 2,
    width: sizes.mapControlButton,
    borderRadius: radii.pill,
    zIndex: 5,
  },
  homeFeedback: {
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    alignItems: 'center',
  },
  compactControls: { flexDirection: 'row' },
  compactFeedback: { bottom: 78, right: spacing.lg },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonActive: { backgroundColor: colors.selected },
  buttonDisabled: { opacity: 0.35 },
  buttonText: { color: colors.text, fontSize: 24, lineHeight: 28 },
  homeButtonText: { fontSize: 22, lineHeight: 26 },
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
