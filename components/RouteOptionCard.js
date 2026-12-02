import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

export default function RouteOptionCard({ route, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.metrics}>
        <Text style={typography.sectionTitle}>{route.durationMinutes} min</Text>
        <Text style={typography.body}>{route.distanceMeters} m</Text>
      </View>
      <Text style={typography.button}>{route.label}</Text>
    </Pressable>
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
