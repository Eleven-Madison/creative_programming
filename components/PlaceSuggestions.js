import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

export default function PlaceSuggestions({ places, onSelect, label, style }) {
  if (!places.length) return null;

  return (
    <View accessibilityRole="list" accessibilityLabel={label} style={[styles.list, style]}>
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll}>
        {places.map((place, index) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            accessibilityLabel={place.subtitle ? `${place.title}, ${place.subtitle}` : place.title}
            onPress={() => onSelect(place)}
            onMouseDown={Platform.OS === 'web' ? event => event.preventDefault() : undefined}
            style={({ hovered, pressed }) => [
              styles.option,
              index > 0 && styles.divider,
              (hovered || pressed) && styles.highlighted,
            ]}
          >
            <Text numberOfLines={1} style={typography.button}>{place.title}</Text>
            {!!place.subtitle && <Text numberOfLines={1} style={typography.caption}>{place.subtitle}</Text>}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    ...floatingShadow,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
  },
  scroll: { maxHeight: 200, borderRadius: radii.control },
  option: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.control,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.selected },
  highlighted: { backgroundColor: colors.selected },
});
