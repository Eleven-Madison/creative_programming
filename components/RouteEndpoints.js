import { useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';
import TravelModePicker from './TravelModePicker';

export default function RouteEndpoints({
  origin, destination, status, canSearch, onBack, onOriginChange, onDestinationChange,
  onOriginFocus, onDestinationFocus, onStatusChange, onSearch, modeNote,
  onPickOrigin, onPickDestination, onUseCurrentLocation, locating,
}) {
  const destinationInput = useRef(null);

  return (
    <View style={styles.panel}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.back}>
        <Text style={styles.chevron}>‹</Text>
      </Pressable>
      <View style={styles.content}>
        <View style={styles.endpoints}>
          <Endpoint
            label="Start"
            onPick={onPickOrigin}
            placeholder="Enter a starting point"
            value={origin}
            onChangeText={onOriginChange}
            onFocus={onOriginFocus}
            dotColor={colors.routeStart}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => destinationInput.current?.focus()}
          />
          <Endpoint
            inputRef={destinationInput}
            label="Destination"
            onPick={onPickDestination}
            placeholder="Enter a destination"
            value={destination}
            onChangeText={onDestinationChange}
            onFocus={onDestinationFocus}
            dotColor={colors.routeEnd}
            returnKeyType="search"
            onSubmitEditing={onSearch}
          />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Use current location as start"
          disabled={locating} onPress={onUseCurrentLocation} style={styles.currentLocation}>
          <Text style={typography.button}>{locating ? 'Finding location…' : 'Use my location as start'}</Text>
        </Pressable>
        <TravelModePicker compact value={status} onChange={onStatusChange} />
        {!!modeNote && <Text style={styles.modeNote}>{modeNote}</Text>}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSearch }}
          disabled={!canSearch}
          onPress={onSearch}
          style={({ pressed }) => [styles.search, (!canSearch || pressed) && styles.muted]}
        >
          <Text style={typography.button}>Find routes</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Endpoint({ label, dotColor, inputRef, onPick, ...inputProps }) {
  return (
    <View style={styles.endpoint}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <View style={styles.endpointCopy}>
        <Text style={typography.caption}>{label}</Text>
        <TextInput
          {...inputProps}
          ref={inputRef}
          accessibilityLabel={label}
          placeholderTextColor={colors.placeholder}
          style={styles.input}
        />
      </View>
      <Pressable accessibilityRole="button"
        accessibilityLabel={'Choose ' + (label === 'Start' ? 'start' : 'destination') + ' on map'}
        onPress={onPick} style={styles.pick}>
        <Text style={typography.button}>Map</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...floatingShadow,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    paddingRight: spacing.sm,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
  },
  back: {
    width: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevron: typography.title,
  content: { flex: 1, minWidth: 0, gap: spacing.xs },
  endpoints: {
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.selected,
    borderRadius: radii.photo,
  },
  endpoint: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  endpointCopy: { flex: 1, minWidth: 0 },
  pick: { minWidth: sizes.touchTarget, minHeight: sizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  currentLocation: { minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.sm },
  dot: { width: sizes.endpointDot, height: sizes.endpointDot, borderRadius: radii.pill },
  input: {
    ...typography.body,
    minHeight: sizes.touchTarget,
    paddingVertical: spacing.xs,
  },
  modeNote: { ...typography.caption, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
  search: {
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radii.control,
    backgroundColor: colors.routeAction,
  },
  muted: { opacity: 0.6 },
});
