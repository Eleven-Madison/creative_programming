import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';

const collapsedIcon = require('../assets/toolsOn.png');
const closeIcon = require('../assets/toolsOff.png');
const markIcon = require('../assets/mark.png');
const bookmarkIcon = require('../assets/bookmark.png');
const watchIcon = require('../assets/watch.png');
const watchBackground = require('../assets/watchOn.png');

const dragThreshold = 5;
const edgeInset = spacing.lg;

function clampPosition(position, bounds, toolbarSize) {
  return {
    x: Math.min(Math.max(0, position.x), Math.max(0, bounds.width - toolbarSize.width)),
    y: Math.min(Math.max(0, position.y), Math.max(0, bounds.height - toolbarSize.height)),
  };
}

export default function FloatingMapToolbar() {
  const [expanded, setExpanded] = useState(false);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const toolbarWidth = sizes.mapToolbarButton + spacing.sm * 2;
  const [toolbarSize, setToolbarSize] = useState({ width: toolbarWidth, height: sizes.mapToolbarCollapsed });
  const [position, setPosition] = useState(null);
  const dragOrigin = useRef(null);
  const dragging = useRef(false);
  const latest = useRef(null);

  const initialPosition = {
    x: Math.min(edgeInset, Math.max(0, bounds.width - toolbarSize.width - edgeInset)),
    y: edgeInset,
  };
  const currentPosition = position ?? initialPosition;

  useEffect(() => {
    if (!bounds.width || !bounds.height || !position) return;
    const next = clampPosition(position, bounds, toolbarSize);
    if (next.x !== position.x || next.y !== position.y) setPosition(next);
  }, [bounds, toolbarSize, position]);

  latest.current = { bounds, toolbarSize, position: currentPosition };

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (_, gesture) => (
      Math.hypot(gesture.dx, gesture.dy) > dragThreshold
    ),
    onPanResponderGrant: () => {
      const current = latest.current;
      dragOrigin.current = current.position;
      dragging.current = false;
    },
    onPanResponderMove: (_, gesture) => {
      const current = latest.current;
      const next = clampPosition({
        x: dragOrigin.current.x + gesture.dx,
        y: dragOrigin.current.y + gesture.dy,
      }, current.bounds, current.toolbarSize);
      dragging.current = true;
      setPosition(next);
    },
    onPanResponderRelease: () => {
      dragOrigin.current = null;
    },
    onPanResponderTerminate: () => {
      dragOrigin.current = null;
    },
    onPanResponderTerminationRequest: () => false,
  }), []);

  function measureToolbar({ nativeEvent: { layout } }) {
    setToolbarSize(previous => (
      previous.width === layout.width && previous.height === layout.height
        ? previous
        : { width: layout.width, height: layout.height }
    ));
  }

  function toggle() {
    if (dragging.current) {
      dragging.current = false;
      return;
    }
    setExpanded(value => !value);
  }

  function toolbarButton(source, label, size = sizes.mapToolbarIcon, overlayIcon) {
    return (
      <View
        key={label}
        accessibilityLabel={label}
        accessible
        style={styles.toolButton}
      >
        {overlayIcon ? (
          <View style={styles.watchIcon}>
            <Image source={source} resizeMode="contain" style={styles.watchBackground} />
            <Image source={overlayIcon} resizeMode="contain" style={styles.watchForeground} />
          </View>
        ) : (
          <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />
        )}
      </View>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent: { layout } }) => {
        setBounds(previous => (
          previous.width === layout.width && previous.height === layout.height
            ? previous
            : { width: layout.width, height: layout.height }
        ));
      }}
    >
      <View
        {...panResponder.panHandlers}
        onLayout={measureToolbar}
        style={[
          styles.positioned,
          { left: currentPosition.x, top: currentPosition.y },
          dragging.current && styles.dragging,
        ]}
      >
        {expanded ? (
          <View style={[styles.expanded, { width: toolbarWidth }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close map tools"
              onPressIn={() => { dragging.current = false; }}
              onPress={toggle}
              style={styles.toolButton}
            >
              <Image source={closeIcon} resizeMode="contain" style={styles.toolIcon} />
            </Pressable>
            {toolbarButton(markIcon, 'Mark a location')}
            {toolbarButton(bookmarkIcon, 'Saved places')}
            {toolbarButton(watchBackground, 'Connect wristband', sizes.mapToolbarIcon, watchIcon)}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open map tools"
            onPressIn={() => { dragging.current = false; }}
            onPress={toggle}
            style={[styles.collapsed, { width: toolbarWidth }]}
          >
            <Image source={collapsedIcon} resizeMode="contain" style={styles.collapsedIcon} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  positioned: {
    position: 'absolute',
    zIndex: 4,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  dragging: { opacity: 0.92 },
  collapsed: {
    height: sizes.mapToolbarCollapsed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapsedIcon: { width: sizes.mapToolbarCollapsed, height: sizes.mapToolbarCollapsed },
  expanded: {
    ...floatingShadow,
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
  },
  toolButton: {
    width: sizes.mapToolbarButton,
    height: sizes.mapToolbarButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  toolIcon: { width: sizes.mapToolbarIcon, height: sizes.mapToolbarIcon },
  watchIcon: {
    width: sizes.mapToolbarIcon,
    height: sizes.mapToolbarIcon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchBackground: {
    position: 'absolute',
    width: sizes.mapToolbarIcon,
    height: sizes.mapToolbarIcon,
  },
  watchForeground: { width: 24, height: 35 },
});
