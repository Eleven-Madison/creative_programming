import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import IconButton from './IconButton';

const searchIcon = require('../assets/SearchButton.png');
const microphoneIcon = require('../assets/SpeechInput.png');

export default function SearchBar({ onVoicePress, onSearch }) {
  const input = useRef(null);
  const [query, setQuery] = useState('');

  function submitSearch() {
    const destination = query.trim();
    if (destination && onSearch) {
      input.current?.blur();
      onSearch(destination);
    } else {
      input.current?.focus();
    }
  }

  return (
    <View style={styles.bar}>
      <IconButton
        icon={searchIcon}
        iconSize={sizes.searchIcon}
        label="Search destinations"
        onPress={submitSearch}
      />
      <TextInput
        ref={input}
        accessibilityLabel="Destination"
        placeholder="Search for a destination"
        placeholderTextColor={colors.placeholder}
        returnKeyType="search"
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={submitSearch}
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
