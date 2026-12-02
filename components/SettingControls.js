import { useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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

  function updateLevel(nextValue) {
    onChange(Math.min(100, Math.max(0, nextValue)));
  }

  function updateFromPress({ nativeEvent }) {
    const x = Platform.OS === 'web' ? nativeEvent.offsetX : nativeEvent.locationX;
    if (trackWidth.current > 0 && Number.isFinite(x)) {
      updateLevel(Math.round((x / trackWidth.current) * (100 / step)) * step);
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
      <Pressable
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
        onPress={updateFromPress}
        {...(Platform.OS === 'web' && { onKeyDown: handleKeyDown })}
        style={styles.levelTrackTarget}
      >
        <View pointerEvents="none" style={styles.levelTrack}>
          <View style={[styles.thumb, { left: `${value}%` }]} />
        </View>
      </Pressable>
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
  levelTrackTarget: { minHeight: sizes.touchTarget, justifyContent: 'center' },
  levelTrack: {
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
