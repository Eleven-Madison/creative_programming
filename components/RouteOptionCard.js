import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import useReducedMotion from '../hooks/useReducedMotion';
import { colors, floatingShadow, motion, radii, sizes, spacing, typography } from '../theme';

export default function RouteOptionCard({ route, selected, onPress }) {
  const reduceMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
    }
    return () => scale.stopAnimation();
  }, [reduceMotion, scale]);

  function animatePress(toValue) {
    if (reduceMotion) return;

    Animated.timing(scale, {
      toValue,
      duration: motion.pressDuration,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  return (
    <Animated.View style={reduceMotion ? undefined : { transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        onPress={onPress}
        onPressIn={() => animatePress(motion.pressedScale)}
        onPressOut={() => animatePress(1)}
        style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
      >
        <View style={styles.metrics}>
          <Text style={typography.sectionTitle}>{route.durationMinutes} min</Text>
          <Text style={typography.body}>{route.distanceMeters} m</Text>
        </View>
        <Text style={typography.button}>{route.label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...floatingShadow,
    minHeight: sizes.routeCardMinHeight,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.surface,
  },
  selected: { borderColor: colors.routeSelectedBorder },
  pressed: { opacity: 0.7 },
  metrics: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
