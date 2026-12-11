import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useReducedMotion from '../hooks/useReducedMotion';
import { colors, floatingShadow, motion, radii, sizes, spacing } from '../theme';

export default function ExpandableMapSheet({
  children, collapsedRatio, collapsedMax = Infinity, handleLabel, header, onClose, ref,
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [height, setHeight] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const peek = Math.min(height * collapsedRatio, collapsedMax);
  const progress = useRef(new Animated.Value(onClose && !reduceMotion ? 0 : 1)).current;
  const drag = useRef(null);
  const dragged = useRef(false);
  const closing = useRef(false);
  const current = useRef(null);
  const sheetHeight = progress.interpolate({
    inputRange: [0, 1, 2], outputRange: [0, peek, height], extrapolate: 'clamp',
  });
  const topPadding = progress.interpolate({
    inputRange: [1, 2], outputRange: [0, insets.top], extrapolate: 'clamp',
  });

  function snap(target) {
    if (closing.current) return;
    if (target === 0) closing.current = true;
    setExpanded(target === 2);
    if (reduceMotion) {
      progress.setValue(target);
      if (target === 0) onClose?.();
      return;
    }
    Animated.spring(progress, {
      ...motion.sheetSpring, toValue: target, overshootClamping: true, useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished && target === 0) onClose?.();
    });
  }

  current.current = { expanded, height, peek, snap, canClose: Boolean(onClose) };
  useImperativeHandle(ref, () => ({ close: () => snap(0) }));
  const measured = height > 0;
  useEffect(() => {
    if (!measured) return;
    if (reduceMotion) progress.setValue(1);
    else Animated.timing(progress, {
      toValue: 1, duration: motion.entranceDuration, useNativeDriver: false,
    }).start();
    return () => progress.stopAnimation();
  }, [measured, progress, reduceMotion]);

  const { panHandlers } = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
      !closing.current && current.current.height > 0 && Math.abs(dy) > Math.max(5, Math.abs(dx)),
    onPanResponderGrant: () => {
      dragged.current = true;
      const { height, peek, expanded } = current.current;
      progress.stopAnimation(value => {
        const pixels = value <= 1 ? value * peek : peek + (value - 1) * (height - peek);
        drag.current = { pixels, expanded, lastMove: 0 };
      });
    },
    onPanResponderMove: (_, { dy }) => {
      if (!drag.current) return;
      const { height, peek, canClose } = current.current;
      const pixels = Math.max(canClose ? 0 : peek, Math.min(height, drag.current.pixels - dy));
      drag.current.lastMove = Date.now();
      progress.setValue(pixels <= peek ? pixels / peek : 1 + (pixels - peek) / (height - peek));
    },
    onPanResponderRelease: (_, { dy, vy }) => {
      const start = drag.current;
      drag.current = null;
      if (!start) return;
      const { height, peek, canClose, snap } = current.current;
      const flicked = Date.now() - start.lastMove < motion.sheetFlickWindow
        && Math.abs(dy) >= sizes.sheetFlickDistance && vy * Math.sign(dy) > motion.sheetFlickVelocity;
      const distance = Math.min(sizes.sheetDismissDistance, (height - peek) / 2);
      if (dy < 0 && (-dy >= distance || flicked)) snap(2);
      else if (dy > 0 && (dy >= distance || flicked)) snap(start.expanded || !canClose ? 1 : 0);
      else snap(start.expanded ? 2 : 1);
    },
    onPanResponderTerminate: () => {
      const start = drag.current;
      drag.current = null;
      if (start) current.current.snap(start.expanded ? 2 : 1);
    },
  }), [progress]);

  const toggle = () => snap(expanded ? 1 : 2);
  return (
    <View pointerEvents="box-none" style={styles.layer}
      onLayout={event => setHeight(event.nativeEvent.layout.height)}
    >
      {measured && (
        <Animated.View
          accessibilityViewIsModal={expanded}
          style={[styles.sheet, expanded && styles.full, {
            height: sheetHeight, paddingTop: topPadding, paddingBottom: insets.bottom,
            paddingLeft: insets.left, paddingRight: insets.right,
          }]}
        >
          <View style={styles.body}>
            <View {...panHandlers} style={styles.handleArea}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={(expanded ? 'Collapse ' : 'Expand ') + handleLabel}
                accessibilityState={{ expanded }}
                onPressIn={() => { dragged.current = false; }}
                onPress={() => { if (!dragged.current) toggle(); }}
                style={styles.handleTarget}
              >
                <View pointerEvents="none" style={styles.handle} />
              </Pressable>
            </View>
            {header}
            {children({ expanded, expand: () => snap(2) })}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  sheet: {
    ...floatingShadow, width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center',
    backgroundColor: colors.surface, overflow: 'hidden',
    borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet,
  },
  full: { maxWidth: '100%', borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  body: { flex: 1, minHeight: 0, width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center' },
  handleArea: {
    flexShrink: 0, alignItems: 'center',
    ...Platform.select({ web: { cursor: 'grab', touchAction: 'none', userSelect: 'none' } }),
  },
  handleTarget: {
    width: '100%', height: sizes.touchTarget,
    alignItems: 'center', justifyContent: 'center',
  },
  handle: {
    width: sizes.sheetHandleWidth, height: sizes.sheetHandleHeight,
    borderRadius: radii.pill, backgroundColor: colors.sheetHandle, marginHorizontal: spacing.md,
  },
});
