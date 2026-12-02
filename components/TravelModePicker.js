import { StyleSheet, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing } from '../theme';
import IconButton from './IconButton';

const modes = [
  { id: 'cycling', label: 'Cycling', icon: require('../assets/Bicycle.png') },
  { id: 'wheelchair', label: 'Wheelchair', icon: require('../assets/WheelChair.png') },
  { id: 'heavy-load', label: 'Carrying a heavy load', icon: require('../assets/HeavyBaggage.png') },
  { id: 'low-vision', label: 'Visual impairment', icon: require('../assets/Blind.png') },
];

export default function TravelModePicker({ value, onChange }) {
  return (
    <View style={styles.picker}>
      {modes.map(({ id, label, icon }) => (
        <IconButton
          key={id}
          label={label}
          icon={icon}
          iconSize={sizes.modeIcon}
          selected={value === id}
          onPress={() => onChange(id)}
          style={[styles.option, value === id && styles.selected]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: {
    ...floatingShadow,
    flex: 1,
    minHeight: sizes.bottomControl,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  option: { flex: 1 },
  selected: { backgroundColor: colors.selected },
});
