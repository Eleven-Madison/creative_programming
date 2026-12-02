import { StyleSheet, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';
import IconButton from './IconButton';
import { travelModes } from './travelModes';

export default function TravelModePicker({ value, onChange, compact = false }) {
  return (
    <View style={[styles.row, !compact && styles.picker]}>
      {travelModes.map(({ id, label, icon }) => (
        <IconButton
          key={id}
          label={label}
          icon={icon}
          iconSize={compact ? sizes.compactModeIcon : sizes.modeIcon}
          selected={value === id}
          onPress={() => onChange(id)}
          style={[styles.option, value === id && styles.selected]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  picker: {
    ...floatingShadow,
    flex: 1,
    minHeight: sizes.bottomControl,
    padding: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  option: { flex: 1 },
  selected: { backgroundColor: colors.selected },
});
