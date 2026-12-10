import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { collectionTheme, colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const arrowIcon = require('../assets/Polygon.png');
const selectedIcon = require('../assets/selected.png');
const unselectedIcon = require('../assets/unSelected.png');

export function CollectionBackIcon() {
  return (
    <Svg accessible={false} width={28} height={32} viewBox="0 0 28 32" fill="none">
      <Path d="M19 4L7 16L19 28" stroke={colors.text} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CollectionMoreIcon() {
  return (
    <Svg accessible={false} width={18} height={24} viewBox="0 0 18 24">
      {[5, 12, 19].map(y => <Circle key={y} cx={9} cy={y} r={1.4} fill={colors.text} />)}
    </Svg>
  );
}

export function CollectionSelectIcon({ checked }) {
  return <Image accessible={false} source={checked ? selectedIcon : unselectedIcon} style={styles.selection} resizeMode="contain" />;
}

export function CollectionIconButton({ label, onPress, source, children, expanded, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, ...(expanded === undefined ? {} : { expanded }) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {source ? <Image accessible={false} source={source} style={styles.icon} resizeMode="contain" /> : children}
    </Pressable>
  );
}

export function CollectionFilter({ label, onPress, expanded }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [styles.filter, pressed && styles.pressed]}
    >
      <Text numberOfLines={1} style={collectionTheme.typography.filter}>{label}</Text>
      <Image accessible={false} source={arrowIcon} style={styles.arrow} resizeMode="contain" />
    </Pressable>
  );
}

export function CollectionMenu({ title, options = [], visible, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.menu}>
          <Text accessibilityRole="header" style={styles.menuTitle}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {options.map(option => (
              <Pressable
                key={option.key}
                accessibilityRole={option.checked === undefined ? 'button' : 'radio'}
                accessibilityLabel={option.label}
                accessibilityState={option.checked === undefined ? {} : { checked: option.checked }}
                onPress={option.onPress}
                style={({ pressed }) => [styles.menuOption, pressed && styles.pressed]}
              >
                <Text style={[styles.menuLabel, option.destructive && styles.destructive]}>{option.label}</Text>
                {option.checked && <CollectionSelectIcon checked />}
              </Pressable>
            ))}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
            <Text style={typography.button}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  iconButton: { width: sizes.touchTarget, height: sizes.touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radii.control },
  icon: { width: 19, height: 19 },
  selection: { width: collectionTheme.sizes.selection, height: collectionTheme.sizes.selection },
  filter: { flex: 1, minHeight: sizes.touchTarget, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs },
  arrow: { width: 8, height: 5 },
  pressed: { backgroundColor: colors.selected },
  disabled: { opacity: 0.4 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: collectionTheme.colors.overlay },
  menu: { ...floatingShadow, width: '100%', maxWidth: 340, maxHeight: '75%', backgroundColor: colors.surface, borderRadius: radii.control, overflow: 'hidden' },
  menuTitle: { ...typography.sectionTitle, padding: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: collectionTheme.colors.separator },
  menuOption: { minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  menuLabel: { ...typography.body, flex: 1 },
  destructive: { color: collectionTheme.colors.destructive },
  cancel: { minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: collectionTheme.colors.separator },
});
