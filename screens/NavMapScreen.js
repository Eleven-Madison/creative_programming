import { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RouteActionBar from '../components/RouteActionBar';
import RouteEndpoints from '../components/RouteEndpoints';
import RouteOptionCard from '../components/RouteOptionCard';
import { mockRoutes } from '../data/mock';
import { colors, sizes, spacing, typography } from '../theme';

export default function NavMapScreen({ route, navigation }) {
  const {
    origin: initialOrigin = 'Current location',
    destination: initialDestination = '',
    status: initialStatus = 'cycling',
  } = route.params ?? {};
  const { height } = useWindowDimensions();
  const [origin, setOrigin] = useState(initialOrigin);
  const [destination, setDestination] = useState(initialDestination);
  const [submittedTrip, setSubmittedTrip] = useState({
    origin: initialOrigin.trim(), destination: initialDestination.trim(),
  });
  const [status, setStatus] = useState(initialStatus);
  const [selectedId, setSelectedId] = useState(mockRoutes[0].id);
  const [navigating, setNavigating] = useState(false);
  const trimmedOrigin = origin.trim();
  const trimmedDestination = destination.trim();
  const canSearch = Boolean(trimmedOrigin && trimmedDestination);
  const hasCurrentResults = canSearch
    && submittedTrip.origin === trimmedOrigin
    && submittedTrip.destination === trimmedDestination;

  function findRoutes() {
    if (!canSearch) return;

    Keyboard.dismiss();
    setOrigin(trimmedOrigin);
    setDestination(trimmedDestination);
    setSubmittedTrip({ origin: trimmedOrigin, destination: trimmedDestination });
    setSelectedId(mockRoutes[0].id);
    setNavigating(false);
  }

  function changeEndpoint(setEndpoint, value) {
    setEndpoint(value);
    setNavigating(false);
  }

  function changeMode(mode) {
    setStatus(mode);
    setNavigating(false);
  }

  function selectRoute(id) {
    setSelectedId(id);
    setNavigating(false);
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <SafeAreaView
          edges={['top']}
          style={[styles.mapArea, { minHeight: Math.max(sizes.routeMapMinHeight, height * sizes.routeMapHeightRatio) }]}
        >
          <View style={styles.header}>
            <RouteEndpoints
              origin={origin}
              destination={destination}
              status={status}
              canSearch={canSearch}
              onBack={() => navigation.goBack()}
              onOriginChange={(value) => changeEndpoint(setOrigin, value)}
              onDestinationChange={(value) => changeEndpoint(setDestination, value)}
              onStatusChange={changeMode}
              onSearch={findRoutes}
            />
          </View>
        </SafeAreaView>
        {hasCurrentResults && (
          <View style={styles.options}>
            <Text accessibilityRole="header" style={typography.caption}>Sample routes</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Route options" style={styles.cards}>
              {mockRoutes.map((option) => (
                <RouteOptionCard
                  key={option.id}
                  route={option}
                  selected={selectedId === option.id}
                  onPress={() => selectRoute(option.id)}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      {hasCurrentResults && (
        <RouteActionBar navigating={navigating} onPress={() => setNavigating((value) => !value)} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.routeBackground },
  scrollContent: { paddingBottom: spacing.md },
  mapArea: { backgroundColor: colors.mapBackground },
  header: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  options: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cards: { gap: spacing.md },
});
