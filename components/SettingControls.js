import { useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const step = 10;
const actions = [{ name: 'increment' }, { name: 'decrement' }];

export function SettingsCard({ children, title }) {
  return (
    <View style={styles.card}>
      {title && <Text accessibilityRole="header" style={typography.sectionTitle}>{title}</Text>}
      {children}
    </View>
  );
}

export function SettingLevel({ label, value, onChange }) {
  const trackWidth = useRef(0);
  const gesture = useRef(null);

  function updateLevel(nextValue, previousValue = value) {
    const level = Math.min(100, Math.max(0, nextValue));
    if (level !== previousValue) onChange(level);
    return level;
  }

  function startGesture({ nativeEvent: { pageX, pageY, locationX } }) {
    gesture.current = { pageX, pageY, locationX, axis: null, level: value };
  }

  function updateFromGesture({ nativeEvent }, released = false) {
    const start = gesture.current;
    if (!start) return;
    if (released) gesture.current = null;

    const deltaX = nativeEvent.pageX - start.pageX;
    const deltaY = nativeEvent.pageY - start.pageY;
    if (!start.axis && Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= spacing.xs) {
      start.axis = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical';
    }

    if (start.axis === 'horizontal' || (released && !start.axis)) {
      const trackX = start.locationX + deltaX;
      if (trackWidth.current > 0 && Number.isFinite(trackX)) {
        start.level = updateLevel(Math.round((trackX / trackWidth.current) * 100), start.level);
      }
    }
  }

  function handleKeyDown(event) {
    const keyboardValues = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      Home: 0,
      End: 100,
    };
    const nextValue = keyboardValues[event.key];
    if (typeof nextValue === 'number') {
      event.preventDefault();
      updateLevel(nextValue);
    }
  }

  return (
    <View>
      <View style={styles.levelLabel}>
        <Text style={[typography.body, styles.label]}>{label}</Text>
        <Text style={typography.caption}>{value}%</Text>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}%`}
        accessibilityActions={actions}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'increment') updateLevel(value + step);
          if (nativeEvent.actionName === 'decrement') updateLevel(value - step);
        }}
        onLayout={({ nativeEvent }) => { trackWidth.current = nativeEvent.layout.width; }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={startGesture}
        onResponderMove={updateFromGesture}
        onResponderRelease={(event) => updateFromGesture(event, true)}
        onResponderTerminationRequest={() => gesture.current?.axis !== 'horizontal'}
        onResponderTerminate={() => { gesture.current = null; }}
        {...(Platform.OS === 'web' && { tabIndex: 0, onKeyDown: handleKeyDown })}
        style={styles.levelTrackTarget}
      >
        <View style={styles.levelTrack}>
          <View style={[styles.thumb, { left: `${value}%` }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...floatingShadow,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    padding: spacing.lg,
    gap: spacing.md,
  },
  levelLabel: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  label: { flex: 1 },
  levelTrackTarget: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'ew-resize', touchAction: 'pan-y', userSelect: 'none' } }),
  },
  levelTrack: {
    pointerEvents: 'none',
    height: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.settingsTrack,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    width: spacing.md,
    height: spacing.md,
    marginLeft: -spacing.md / 2,
    borderColor: colors.text,
    borderWidth: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
});
