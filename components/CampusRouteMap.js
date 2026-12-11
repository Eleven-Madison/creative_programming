import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Text as MapText } from 'react-native-svg';
import useCampusLocation from '../hooks/useCampusLocation';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';
import UserLocationMarker, {
  UserLocationButton, UserLocationFeedback, userLocationMarkerRadius,
} from './UserLocationMarker';
import {
  CENTERED_CAMERA, MAP_ZOOM, centerMapCamera, constrainMapCamera, createMapFrame, mapTransform, visibleLabels, zoomMapCamera,
} from './campusMapViewport';
import { prepareGeoJsonMap } from './geoJsonMapGeometry';

const geojson = require('../data/milan_building_area_v2.geojson');
const map = prepareGeoJsonMap(geojson);
const palette = {
  ground: '#F1F3ED',
  green: '#DCE7D7',
  greenEdge: '#BCCFB9',
  water: '#B5D9E5',
  waterEdge: '#86B5C6',
  parking: '#E7E3D8',
  parkingEdge: '#B8AE9B',
  landmarkDot: '#735842',
  building: '#BAC9D6',
  buildingEdge: '#627D92',
  road: '#FFFCF6',
  roadEdge: '#ADB5A8',
  footway: '#547E70',
  landmarkText: '#1E3547',
  streetText: '#45554D',
  line: '#086860',
};

const noRoute = [];
const moveThreshold = 5;

function touchPosition(touches) {
  const [first, second] = touches;
  if (!first) return null;
  if (!second) return { x: first.pageX, y: first.pageY, distance: 0, count: 1 };
  return {
    x: (first.pageX + second.pageX) / 2,
    y: (first.pageY + second.pageY) / 2,
    distance: Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY),
    count: 2,
  };
}

function ShapeLayer({ paths, ...props }) {
  return (
    <G {...props}>
      {paths.map((d, index) => (
        <Path key={index} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
      ))}
    </G>
  );
}

function MapButton({ label, disabled = false, onPress, size = sizes.touchTarget, children }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { width: size, height: size }, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {children}
    </Pressable>
  );
}

export default function CampusRouteMap({
  points = noRoute, controlsHeight = 0, onBackgroundPress, onInteractionChange,
  isHome = false, renderMarkers, markerCoordinates = noRoute, controlsHidden = false,
  mapOnly = false, onCenterCoordinateChange, followLocation = false, heading = null, trackHeading = followLocation,
}) {
  const hideControls = controlsHidden || mapOnly;
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [camera, setCamera] = useState(CENTERED_CAMERA);
  const [following, setFollowing] = useState(true);
  const { coordinate, message, locating, locate } = useCampusLocation();
  const gesture = useRef(null);
  const latest = useRef(null);
  const reportedCenter = useRef(null);
  const projectedRoute = useMemo(() => points.map(map.project), [points]);
  const frame = createMapFrame(map, viewport, {
    isHome,
    isRouteMap: !isHome && !mapOnly,
    topInset: controlsHeight,
    projectedRoute,
  });

  useEffect(() => {
    setCamera(CENTERED_CAMERA);
    setFollowing(true);
  }, [points]);

  function updateCamera(ratio, from, to) {
    const scaledContent = {
      width: map.contentSize.width * frame.scale,
      height: map.contentSize.height * frame.scale,
    };
    setCamera(previous => {
      const next = zoomMapCamera(previous, ratio, from, to);
      const { x, y, zoom } = constrainMapCamera(next, viewport, scaledContent);
      return x === previous.x && y === previous.y && zoom === previous.zoom ? previous : { x, y, zoom };
    });
  }

  function centerOnLocation(location) {
    const { frame: currentFrame, viewport: currentViewport } = latest.current;
    if (!currentFrame.scale) return;
    const point = map.project(location);
    setCamera(previous => {
      const centered = centerMapCamera(currentFrame, previous, point);
      return followLocation ? centered : constrainMapCamera(centered, currentViewport, {
        width: map.contentSize.width * currentFrame.scale,
        height: map.contentSize.height * currentFrame.scale,
      });
    });
  }

  useLayoutEffect(() => {
    latest.current = { frame, viewport, updateCamera, onBackgroundPress, onInteractionChange };
  });

  useLayoutEffect(() => {
    if (followLocation && following && coordinate) centerOnLocation(coordinate);
  }, [followLocation, following, coordinate, frame.scale, frame.originX, frame.originY]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: ({ nativeEvent }) => {
      const { pageX, pageY, locationX, locationY, touches } = nativeEvent;
      const position = touchPosition(touches);
      const { centerX, centerY } = latest.current.frame;
      gesture.current = {
        position,
        moved: position?.count > 1,
        centerX: pageX - locationX + centerX,
        centerY: pageY - locationY + centerY,
      };
      latest.current.onInteractionChange?.(true);
    },
    onPanResponderStart: ({ nativeEvent }) => {
      const position = touchPosition(nativeEvent.touches);
      if (gesture.current && position?.count === 2) {
        gesture.current.position = position;
        gesture.current.moved = true;
      }
    },
    onPanResponderMove: ({ nativeEvent }) => {
      const current = gesture.current;
      const next = touchPosition(nativeEvent.touches);
      if (!current || !next) return;
      const previous = current.position;
      if (!previous || previous.count !== next.count) {
        current.position = next;
        if (next.count === 2) current.moved = true;
        return;
      }
      const movement = Math.hypot(next.x - previous.x, next.y - previous.y);
      if (next.count === 1 && !current.moved && movement < moveThreshold) return;
      setFollowing(false);
      current.position = next;
      current.moved = true;
      const from = { x: previous.x - current.centerX, y: previous.y - current.centerY };
      const to = { x: next.x - current.centerX, y: next.y - current.centerY };
      const ratio = next.count === 2 ? next.distance / Math.max(previous.distance, 1) : 1;
      latest.current.updateCamera(ratio, from, to);
    },
    onPanResponderRelease: () => {
      const wasTap = gesture.current && !gesture.current.moved;
      gesture.current = null;
      latest.current.onInteractionChange?.(false);
      if (wasTap) latest.current.onBackgroundPress?.();
    },
    onPanResponderTerminate: () => {
      gesture.current = null;
      latest.current.onInteractionChange?.(false);
    },
    onShouldBlockNativeResponder: () => true,
  }), []);

  const { scale, x: originX, y: originY, toScreen } = mapTransform(frame, camera);
  useLayoutEffect(() => {
    if (!onCenterCoordinateChange) {
      reportedCenter.current = null;
      return;
    }
    if (!map || !viewport.width || !viewport.height || !Number.isFinite(scale) || scale <= 0) return;
    const coordinate = map.unproject({
      x: (viewport.width / 2 - originX) / scale,
      y: (viewport.height / 2 - originY) / scale,
    });
    const previous = reportedCenter.current;
    if (previous && previous[0] === coordinate[0] && previous[1] === coordinate[1]) return;
    reportedCenter.current = coordinate;
    onCenterCoordinateChange(coordinate);
  }, [viewport.width, viewport.height, scale, originX, originY, onCenterCoordinateChange]);

  const routePins = projectedRoute.length ? [
    { ...toScreen(projectedRoute[0]), radius: 12 },
    { ...toScreen(projectedRoute.at(-1)), radius: 12 },
  ] : [];
  const [first, last] = routePins;
  const userPoint = !mapOnly && coordinate && scale > 0 ? toScreen(map.project(coordinate)) : null;
  const pointMarkers = markerCoordinates.map(point => ({ ...toScreen(map.project(point)), radius: sizes.barrierPinHeight / 2 }));
  const labelMarkers = [
    ...routePins,
    ...pointMarkers,
    ...(userPoint ? [{ ...userPoint, radius: userLocationMarkerRadius }] : []),
  ];
  const labels = scale > 0 ? visibleLabels(
    map.labels, toScreen, viewport, labelMarkers, camera.zoom,
    {
      isHome, topInset: frame.topInset, compactControls: frame.compactControls,
      controlSize: isHome ? sizes.mapControlButton : sizes.touchTarget, controlsHidden: hideControls,
    },
  ) : [];

  return (
    <View
      style={styles.map}
      onLayout={({ nativeEvent: { layout: { width, height } } }) => {
        setViewport(current => current.width === width && current.height === height ? current : { width, height });
      }}
    >
      {scale > 0 && (
        <Svg
          pointerEvents="none" width="100%" height="100%"
          viewBox={`0 0 ${viewport.width} ${viewport.height}`}
          accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        >
          <G transform={`translate(${originX} ${originY}) scale(${scale})`} strokeLinejoin="round" strokeLinecap="round">
            <ShapeLayer paths={map.paths.areas} fill={palette.green} stroke={palette.greenEdge} strokeWidth={1} />
            <ShapeLayer paths={map.paths.roads} fill="none" stroke={palette.roadEdge} strokeWidth={7} />
            <ShapeLayer paths={map.paths.roads} fill="none" stroke={palette.road} strokeWidth={5} />
            <ShapeLayer paths={map.paths.footways} fill="none" stroke={palette.footway} strokeWidth={2.25} />
            <ShapeLayer paths={map.paths.parking} fill={palette.parking} stroke={palette.parkingEdge} strokeWidth={1} />
            <ShapeLayer paths={map.paths.water} fill={palette.water} stroke={palette.waterEdge} strokeWidth={1} />
            <ShapeLayer paths={map.paths.buildings} fill={palette.building} stroke={palette.buildingEdge} strokeWidth={1.25} />
          </G>
          {first && (
            <Polyline
              testID="calculated-route-line"
              points={projectedRoute.map(point => {
                const { x, y } = toScreen(point);
                return `${x},${y}`;
              }).join(' ')}
              fill="none" stroke={palette.line} strokeWidth={5}
              strokeLinejoin="round" strokeLinecap="round"
            />
          )}
          {labels.map(({ name, x, y, angle, fontSize, isRoad, kind, anchor }) => {
            const textProps = {
              x, y, fontSize, fontWeight: isRoad ? '500' : '700',
              alignmentBaseline: 'middle', textAnchor: 'middle',
            };
            const fill = isRoad || kind === 'area' ? palette.streetText : palette.landmarkText;
            return (
              <G key={name} transform={angle ? `rotate(${angle} ${x} ${y})` : undefined}>
                {kind === 'poi' && <Circle cx={anchor.x} cy={anchor.y} r={3.5} fill={palette.landmarkDot} stroke="#FFF" strokeWidth={1.5} />}
                <MapText {...textProps} fill="#FFF" stroke="#FFF" strokeWidth={2.5} strokeLinejoin="round">{name}</MapText>
                <MapText {...textProps} fill={fill}>{name}</MapText>
              </G>
            );
          })}
          {first && (
            <>
              <Circle cx={first.x} cy={first.y} r={6} fill={colors.routeStart} stroke="#FFF" strokeWidth={2} />
              <Circle cx={last.x} cy={last.y} r={6} fill={colors.routeEnd} stroke="#FFF" strokeWidth={2} />
            </>
          )}
        </Svg>
      )}
      <View
        {...panResponder.panHandlers}
        accessible
        accessibilityRole="image"
        accessibilityLabel={labels.length ? `Campus map. ${labels.map(({ name }) => name).join(', ')}` : 'Campus map'}
        accessibilityHint={mapOnly ? "Drag to pan or pinch to zoom." : "Drag to pan, pinch or use the buttons to zoom."}
        style={StyleSheet.absoluteFill}
      />
      {renderMarkers && scale > 0 && viewport.width > 0 && viewport.height > 0 && (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {renderMarkers(position => {
            const point = toScreen(map.project(position));
            return { x: point.x * 100 / viewport.width, y: point.y * 100 / viewport.height };
          })}
        </View>
      )}
      {userPoint && <UserLocationMarker point={userPoint} heading={heading} trackHeading={trackHeading} />}
      {scale > 0 && !hideControls && (
        <View style={[styles.controls, isHome ? styles.homeControls : styles.standardControls, frame.compactControls && styles.compactControls]}>
          <MapButton size={isHome ? sizes.mapControlButton : sizes.touchTarget} label="Zoom in" disabled={camera.zoom >= MAP_ZOOM.max} onPress={() => updateCamera(MAP_ZOOM.step)}>
            <Text style={[styles.buttonText, isHome && styles.homeButtonText]}>+</Text>
          </MapButton>
          <MapButton size={isHome ? sizes.mapControlButton : sizes.touchTarget} label="Zoom out" disabled={camera.zoom <= MAP_ZOOM.min} onPress={() => updateCamera(1 / MAP_ZOOM.step)}>
            <Text style={[styles.buttonText, isHome && styles.homeButtonText]}>−</Text>
          </MapButton>
          <MapButton size={isHome ? sizes.mapControlButton : sizes.touchTarget} label={points.length ? 'Fit route' : 'Reset map view'} onPress={() => {
            setFollowing(false);
            setCamera(CENTERED_CAMERA);
          }}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.5}>
              <Circle cx={12} cy={12} r={isHome ? 7 : 6} />
              <Path d={isHome ? 'M12 1v4m0 14v4M1 12h4m14 0h4' : 'M12 2v4m0 12v4M2 12h4m12 0h4'} strokeLinecap="round" />
            </Svg>
          </MapButton>
          <UserLocationButton size={isHome ? sizes.mapControlButton : sizes.touchTarget}
            locating={locating} onPress={() => {
              setFollowing(true);
              locate(centerOnLocation);
            }} />
        </View>
      )}
      {!hideControls && !followLocation && <UserLocationFeedback message={message} style={isHome ? styles.homeFeedback : frame.compactControls && styles.compactFeedback} />}
      <View pointerEvents="none" style={styles.attributionArea}>
        <Text style={styles.attribution}>{geojson.attribution} · ODbL</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { ...StyleSheet.absoluteFill, backgroundColor: palette.ground, overflow: 'hidden' },
  controls: {
    ...floatingShadow,
    position: 'absolute',
    right: spacing.lg,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
  },
  standardControls: { bottom: 28 },
  homeControls: {
    top: '50%',
    marginTop: -sizes.mapControlButton * 2,
    width: sizes.mapControlButton,
    borderRadius: radii.pill,
    overflow: 'hidden',
    zIndex: 5,
  },
  homeFeedback: { left: spacing.lg, right: spacing.lg, bottom: spacing.xl, alignItems: 'center' },
  compactControls: { flexDirection: 'row' },
  compactFeedback: { bottom: 78, right: spacing.lg },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colors.text, fontSize: 24, lineHeight: 28 },
  homeButtonText: { fontSize: 22, lineHeight: 26 },
  pressed: { backgroundColor: colors.selected },
  disabled: { opacity: 0.35 },
  attributionArea: { position: 'absolute', alignSelf: 'center', bottom: spacing.xs },
  attribution: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    color: palette.streetText,
    fontSize: 11,
    lineHeight: 15,
  },
});
