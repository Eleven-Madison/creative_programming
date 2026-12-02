import { useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import IconButton from './IconButton';

const searchIcon = require('../assets/SearchButton.png');
const microphoneIcon = require('../assets/SpeechInput.png');

export default function SearchBar({ onVoicePress }) {
  const input = useRef(null);

  return (
    <View style={styles.bar}>
      <IconButton
        icon={searchIcon}
        iconSize={sizes.searchIcon}
        label="Search destinations"
        onPress={() => input.current?.focus()}
      />
      <TextInput
        ref={input}
        accessibilityLabel="Destination"
        placeholder="Search for a destination"
        placeholderTextColor={colors.placeholder}
        returnKeyType="search"
        style={styles.input}
      />
      <View style={styles.divider} />
      <IconButton
        icon={microphoneIcon}
        iconSize={sizes.searchIcon}
        label="Voice input"
        onPress={onVoicePress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    ...floatingShadow,
    minHeight: sizes.searchHeight,
    paddingHorizontal: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.control,
  },
  input: {
    ...typography.body,
    flex: 1,
    minWidth: 0,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.xs,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: spacing.lg,
    backgroundColor: colors.divider,
  },
});
