import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { campusMapLabels } from '../data/campusMapLabels';
import { createCampusPlaceSuggest } from '../services/campusPlaceSuggest.mjs';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import IconButton from './IconButton';
import PlaceSuggestions from './PlaceSuggestions';

const searchIcon = require('../assets/SearchButton.png');
const microphoneIcon = require('../assets/SpeechInput.png');
const campusMap = require('../data/milan_building_area_v2.geojson');
const suggestCampusPlaces = createCampusPlaceSuggest(campusMap, campusMapLabels);

export default function SearchBar({ onVoicePress, onSearch }) {
  const input = useRef(null);
  const blurTimeout = useRef(null);
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const places = showSuggestions ? suggestCampusPlaces(query) : [];
  const web = Platform.OS === 'web';

  useEffect(() => () => clearTimeout(blurTimeout.current), []);

  function submitSearch(value = query) {
    const destination = value.trim();
    if (destination && onSearch) {
      clearTimeout(blurTimeout.current);
      input.current?.blur();
      setShowSuggestions(false);
      onSearch(destination);
    } else {
      input.current?.focus();
    }
  }

  function focusSearch() {
    clearTimeout(blurTimeout.current);
    setShowSuggestions(true);
  }

  function blurSearch(event) {
    if (web && event.currentTarget.contains(event.relatedTarget)) return;
    clearTimeout(blurTimeout.current);
    blurTimeout.current = setTimeout(() => setShowSuggestions(false), 150);
  }

  return (
    <View style={styles.search} onBlur={web ? blurSearch : undefined}>
      <View style={styles.bar}>
        <IconButton
          icon={searchIcon}
          iconSize={sizes.searchIcon}
          label="Search destinations"
          onPress={() => submitSearch()}
        />
        <TextInput
          ref={input}
          accessibilityLabel="Destination"
          placeholder="Search for a destination"
          placeholderTextColor={colors.placeholder}
          returnKeyType="search"
          value={query}
          onFocus={focusSearch}
          onBlur={web ? undefined : blurSearch}
          onChangeText={(value) => {
            setQuery(value);
            setShowSuggestions(true);
          }}
          onSubmitEditing={() => submitSearch()}
          style={styles.input}
        />
        {onVoicePress && (
          <>
            <View style={styles.divider} />
            <IconButton
              icon={microphoneIcon}
              iconSize={sizes.searchIcon}
              label="Voice input"
              onPress={onVoicePress}
            />
          </>
        )}
      </View>
      <PlaceSuggestions
        places={places}
        label="Destination suggestions"
        style={web ? styles.webSuggestions : styles.nativeSuggestions}
        onSelect={({ title }) => {
          setQuery(title);
          submitSearch(title);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: { zIndex: 1 },
  webSuggestions: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: spacing.xs },
  nativeSuggestions: { marginTop: spacing.xs },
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
