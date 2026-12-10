import { useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import useReducedMotion from '../hooks/useReducedMotion';
import { barrierDetailsTheme, colors, floatingShadow, motion, radii, sizes, spacing, typography } from '../theme';
import BarrierContent from './BarrierContent';

export default function BarrierSheet({
  barrier, height, lift, onClose, onDetails, onHeightChange, ref,
  saved, onToggleSaved, savingDisabled, collectionError,
}) {
  const reduceMotion = useReducedMotion();
  const dragStart = useRef(null);
  const handleDragged = useRef(false);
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
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => (
      height > 0 && !closing.current && Math.hypot(dx, dy) > 5
    ),
    onPanResponderGrant: () => {
      handleDragged.current = true;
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
      pointerEvents={height ? 'box-none' : 'none'}
      style={[styles.sheet, !height && styles.measuring, { transform: [{ translateY }] }]}
      onLayout={({ nativeEvent }) => onHeightChange(nativeEvent.layout.height)}
    >
      <View {...panHandlers} style={styles.handleArea}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close location details"
          accessibilityHint="Drag down or activate to close."
          onPressIn={() => { handleDragged.current = false; }}
          onPress={() => {
            if (handleDragged.current) {
              handleDragged.current = false;
              return;
            }
            close();
          }}
          style={styles.handleTarget}
        >
          <View pointerEvents="none" style={styles.handle} />
        </Pressable>
      </View>
      <View style={styles.surface}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <BarrierContent
            barrier={barrier}
            compact
            saved={saved}
            onToggleSaved={onToggleSaved}
            savingDisabled={savingDisabled}
            collectionError={collectionError}
          />
          <Pressable
            accessibilityRole="button"
            onPress={onDetails}
            style={({ pressed }) => [styles.details, pressed && styles.pressed]}
          >
            <Text style={typography.button}>More details and reviews</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    maxHeight: barrierDetailsTheme.sizes.sheetMaxHeight,
    flexShrink: 1,
    alignSelf: 'center',
  },
  measuring: { opacity: 0 },
  surface: {
    ...floatingShadow,
    flexShrink: 1,
    minHeight: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    overflow: 'hidden',
  },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  handleArea: { flexShrink: 0, alignItems: 'center' },
  handleTarget: {
    width: sizes.sheetHandleWidth + spacing.xl * 2,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'grab', touchAction: 'none', userSelect: 'none' } }),
  },
  handle: {
    width: sizes.sheetHandleWidth,
    height: sizes.sheetHandleHeight,
    borderRadius: radii.pill,
    backgroundColor: colors.sheetHandle,
  },
  content: { padding: spacing.xl, gap: spacing.xl },
  details: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radii.photo,
    backgroundColor: colors.selected,
  },
  pressed: { opacity: 0.7 },
});
