import { Image, Pressable, StyleSheet } from 'react-native';
import { radii, sizes } from '../theme';

export default function IconButton({ icon, label, iconSize, iconStyle, onPress, selected, style }) {
  const disabled = !onPress;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, style, pressed && styles.pressed]}
    >
      <Image
        accessible={false}
        source={icon}
        resizeMode={iconStyle ? "cover" : "contain"}
        style={[{ width: iconSize, height: iconSize }, iconStyle]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  pressed: { opacity: 0.65 },
});
