import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import useReducedMotion from '../hooks/useReducedMotion';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';

const toggleIcon = require('../assets/toolsOn.png');
const selectedMarkIcon = require('../assets/markSelected.png');
const mapTools = [
  { icon: require('../assets/mark.png'), label: 'Mark a location', action: 'mark' },
  { icon: require('../assets/bookmark.png'), label: 'Saved places', action: 'collection' },
  {
    icon: require('../assets/watch.png'),
    background: require('../assets/watchOn.png'),
    label: 'Wristband',
    action: 'wristband',
  },
];
const wristbandLabels = {
  connected: 'Wristband connected, test vibration',
  connecting: 'Connecting wristband',
  disconnected: 'Connect wristband',
  disconnecting: 'Disconnecting wristband',
};

const dragThreshold = 5;
const edgeInset = spacing.lg;
const toolbarGap = sizes.mapToolbarGap;
const toolbarWidth = sizes.mapToolbarButton + toolbarGap * 2;
const panelTopPadding = sizes.mapToolbarButton + toolbarGap * 2;
const expandedHeight = panelTopPadding + (sizes.mapToolbarButton + toolbarGap) * mapTools.length;
const expandedHeightWithBounce = expandedHeight + toolbarGap;
const toolbarSpring = { stiffness: 280, damping: 22, mass: 1 };

function clampPosition(position, bounds, toolbarSize) {
  return {
    x: Math.min(Math.max(0, position.x), Math.max(0, bounds.width - toolbarSize.width)),
    y: Math.min(Math.max(0, position.y), Math.max(0, bounds.height - toolbarSize.height)),
  };
}

export default function FloatingMapToolbar({
  onCollectionPress, onMarkPress, onWristbandPress, marking, onCloseMarking, wristbandStatus = 'disconnected',
}) {
  const wristbandBusy = wristbandStatus === 'connecting' || wristbandStatus === 'disconnecting';
  const [expanded, setExpanded] = useState(false);
  const [panelVisible, setPanelVisible] = useState(false);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const reduceMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const { panelHeight, rotation } = useMemo(() => ({
    panelHeight: progress.interpolate({
      inputRange: [0, 1, 1.1],
      outputRange: [0, expandedHeight, expandedHeightWithBounce],
      extrapolate: 'clamp',
    }),
    rotation: progress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '45deg'],
    }),
  }), [progress]);
  const [position, setPosition] = useState(null);
  const dragOrigin = useRef(null);
  const dragging = useRef(false);
  const latest = useRef(null);

  // Reserve space through the closing animation so dragging cannot clip the moving panel.
  const toolbarHeight = panelVisible
    ? (reduceMotion ? expandedHeight : expandedHeightWithBounce)
    : sizes.mapToolbarCollapsed;
  const toolbarSize = { width: toolbarWidth, height: toolbarHeight };
  const preferredPosition = position ?? {
    x: Math.min(edgeInset, Math.max(0, bounds.width - toolbarWidth - edgeInset)),
    y: edgeInset,
  };
  const currentPosition = bounds.width && bounds.height
    ? clampPosition(preferredPosition, bounds, toolbarSize)
    : preferredPosition;
  const { x, y } = currentPosition;

  useEffect(() => {
    if (position && (x !== position.x || y !== position.y)) setPosition({ x, y });
  }, [position, x, y]);

  useEffect(() => {
    if (!panelVisible) return;
    const toValue = expanded ? 1 : 0;
    if (reduceMotion) {
      progress.setValue(toValue);
      if (!expanded) setPanelVisible(false);
      return;
    }

    const transition = Animated.spring(progress, {
      ...toolbarSpring,
      toValue,
      // Height is a layout property and must run on the JS driver.
      useNativeDriver: false,
      isInteraction: false,
    });
    transition.start(({ finished }) => {
      if (finished && !expanded) setPanelVisible(false);
    });
    return () => transition.stop();
  }, [expanded, panelVisible, progress, reduceMotion]);

  latest.current = { bounds, toolbarSize, position: currentPosition };

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (_, gesture) => (
      Math.hypot(gesture.dx, gesture.dy) > dragThreshold
    ),
    onPanResponderGrant: () => {
      const current = latest.current;
      dragOrigin.current = current.position;
      dragging.current = true;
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

  function activateTool(onPress) {
    if (dragging.current) {
      dragging.current = false;
      return;
    }
    onPress?.();
  }

  function toggle() {
    if (dragging.current) {
      dragging.current = false;
      return;
    }
    if (marking) onCloseMarking?.();
    if (!expanded) setPanelVisible(true);
    setExpanded(!expanded);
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
        pointerEvents="box-none"
        style={[styles.positioned, { left: x, top: y }, dragging.current && styles.dragging]}
      >
        {panelVisible && (
          <Animated.View
            pointerEvents={expanded ? 'auto' : 'none'}
            accessibilityElementsHidden={!expanded}
            importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!expanded}
            style={[styles.panel, { height: panelHeight }]}
          >
            <View style={styles.panelContents}>
              {mapTools.map(({ icon, background, label, action }) => {
                const onPress = { collection: onCollectionPress, mark: onMarkPress, wristband: onWristbandPress }[action];
                const Tool = onPress ? Pressable : View;
                const isWristband = action === 'wristband';
                const disabled = isWristband && wristbandBusy;
                const accessibilityState = action === 'mark' ? { selected: Boolean(marking) }
                  : isWristband ? { busy: wristbandBusy, disabled } : undefined;
                return (
                  <Tool
                    key={label}
                    accessibilityLabel={isWristband ? wristbandLabels[wristbandStatus] : label}
                    accessible
                    accessibilityRole={onPress ? 'button' : isWristband ? 'image' : undefined}
                    accessibilityState={accessibilityState}
                    disabled={disabled}
                    onPressIn={onPress ? () => { dragging.current = false; } : undefined}
                    onPress={onPress ? () => activateTool(onPress) : undefined}
                    style={styles.toolButton}
                  >
                    {background && wristbandStatus === 'connected' && (
                      <Image source={background} resizeMode="contain" style={styles.watchBackground} />
                    )}
                    <Image
                      source={action === 'mark' && marking ? selectedMarkIcon : icon}
                      resizeMode="contain"
                      style={background ? styles.watchForeground : styles.toolIcon}
                    />
                  </Tool>
                );
              })}
            </View>
          </Animated.View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={marking ? 'Exit marker placement' : expanded ? 'Close map tools' : 'Open map tools'}
          accessibilityState={{ expanded }}
          onPressIn={() => { dragging.current = false; }}
          onPress={toggle}
          style={styles.toggle}
        >
          <Animated.Image
            source={toggleIcon}
            resizeMode="contain"
            style={[styles.toggleIcon, { transform: [{ rotate: rotation }] }]}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  positioned: {
    position: 'absolute',
    zIndex: 4,
    width: toolbarWidth,
    minHeight: sizes.mapToolbarCollapsed,
  },
  dragging: { opacity: 0.92 },
  toggle: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: sizes.mapToolbarCollapsed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleIcon: { width: sizes.mapToolbarCollapsed, height: sizes.mapToolbarCollapsed },
  panel: {
    ...floatingShadow,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    elevation: 0,
  },
  panelContents: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    gap: toolbarGap,
    paddingTop: panelTopPadding,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  toolButton: {
    width: sizes.mapToolbarButton,
    height: sizes.mapToolbarButton,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  toolIcon: { width: sizes.mapToolbarIcon, height: sizes.mapToolbarIcon },
  watchBackground: {
    position: 'absolute',
    width: sizes.mapToolbarIcon,
    height: sizes.mapToolbarIcon,
  },
  watchForeground: {
    width: sizes.mapToolbarIcon * 24 / 60,
    height: sizes.mapToolbarIcon * 35 / 60,
  },
});
