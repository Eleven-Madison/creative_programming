import { useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import useReducedMotion from '../hooks/useReducedMotion';
import { colors, floatingShadow, motion, radii, sizes, spacing, typography } from '../theme';
import BarrierContent from './BarrierContent';

export default function BarrierSheet({ barrier, height, lift, onClose, onDetails, onHeightChange, ref }) {
  const reduceMotion = useReducedMotion();
  const dragStart = useRef(null);
  const closing = useRef(false);
  const translateY = useMemo(() => Animated.subtract(height, lift), [height, lift]);

  useEffect(() => () => lift.stopAnimation(), [lift]);

  useEffect(() => {
    if (!height || closing.current || dragStart.current !== null) return;
    if (reduceMotion) {
      lift.setValue(height);
      return;
    }

    Animated.timing(lift, {
      toValue: height,
      duration: motion.entranceDuration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [height, lift, reduceMotion]);

  const settle = useCallback((toValue, velocity = 0, onSettled) => {
    if (reduceMotion) {
      lift.setValue(toValue);
      onSettled?.();
      return;
    }

    Animated.spring(lift, {
      toValue,
      velocity,
      ...motion.sheetSpring,
      overshootClamping: true,
      // Keep the current position available immediately when the handle is grabbed again.
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) onSettled?.();
    });
  }, [lift, reduceMotion]);

  const close = useCallback((velocity = 0) => {
    if (closing.current) return;
    closing.current = true;
    dragStart.current = null;
    settle(0, velocity, onClose);
  }, [onClose, settle]);

  useImperativeHandle(ref, () => ({ close }), [close]);

  const { panHandlers } = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => height > 0 && !closing.current,
    onPanResponderGrant: () => {
      lift.stopAnimation((position) => {
        dragStart.current = { position, lastMove: 0 };
      });
    },
    onPanResponderMove: (_, { dy }) => {
      const drag = dragStart.current;
      if (!drag) return;
      drag.lastMove = Date.now();
      lift.setValue(Math.max(0, Math.min(height, drag.position - dy)));
    },
    onPanResponderRelease: (_, { dx, dy, vy }) => {
      const drag = dragStart.current;
      if (!drag) return;
      dragStart.current = null;
      const releaseSpeed = Date.now() - drag.lastMove <= motion.sheetFlickWindow && Number.isFinite(vy) ? vy : 0;
      const velocity = Math.max(-1, Math.min(1, -releaseSpeed)) * 1000;
      const flickedDown = dy >= sizes.sheetFlickDistance
        && dy > Math.abs(dx)
        && releaseSpeed > motion.sheetFlickVelocity;
      if (dy >= Math.min(sizes.sheetDismissDistance, height / 2) || flickedDown) {
        close(velocity);
      } else {
        settle(height, velocity);
      }
    },
    onPanResponderTerminate: () => {
      if (dragStart.current === null) return;
      dragStart.current = null;
      settle(height);
    },
  }), [close, height, lift, settle]);

  return (
    <Animated.View
      pointerEvents={height ? 'auto' : 'none'}
      style={[styles.sheet, !height && styles.measuring, { transform: [{ translateY }] }]}
      onLayout={({ nativeEvent }) => onHeightChange(nativeEvent.layout.height)}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={() => close()} style={styles.close}>
          <Text style={typography.button}>Close</Text>
        </Pressable>
        <BarrierContent barrier={barrier} />
        <Pressable
          accessibilityRole="button"
          onPress={onDetails}
          style={({ pressed }) => [styles.details, pressed && styles.pressed]}
        >
          <Text style={typography.button}>More details and reviews</Text>
        </Pressable>
      </ScrollView>
      <View {...panHandlers} style={styles.handleTarget}>
        <View pointerEvents="none" style={styles.handle} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    ...floatingShadow,
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    maxHeight: '82%',
    flexShrink: 1,
    alignSelf: 'center',
    borderRadius: radii.sheet,
    backgroundColor: colors.surface,
  },
  measuring: { opacity: 0 },
  scroll: { flexGrow: 0, flexShrink: 1, marginTop: spacing.sm + sizes.sheetHandleHeight },
  handleTarget: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    alignItems: 'center',
    minWidth: sizes.sheetHandleWidth + spacing.xl,
    minHeight: sizes.touchTarget,
    paddingTop: spacing.sm,
    zIndex: 1,
    ...Platform.select({ web: { cursor: 'grab', touchAction: 'none', userSelect: 'none' } }),
  },
  handle: {
    width: sizes.sheetHandleWidth,
    height: sizes.sheetHandleHeight,
    borderRadius: radii.pill,
    backgroundColor: colors.sheetHandle,
  },
  content: { padding: spacing.xl, paddingTop: spacing.xs, gap: spacing.lg },
  close: {
    alignSelf: 'flex-end',
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  details: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radii.photo,
    backgroundColor: colors.selected,
  },
  pressed: { opacity: 0.7 },
});
