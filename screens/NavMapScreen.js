import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CampusRouteMap from '../components/CampusRouteMap';
import PlaceSuggestions from '../components/PlaceSuggestions';
import RouteActionBar from '../components/RouteActionBar';
import RouteEndpoints from '../components/RouteEndpoints';
import { campusMapLabels } from '../data/campusMapLabels';
import { createCampusPlaceSuggest } from '../services/campusPlaceSuggest.mjs';
import { createCampusRouter } from '../services/campusRouting.mjs';
import { hasMappedLine, routeModeLabel } from '../services/campusRouteResult.mjs';
import { routeDestinationValue } from '../services/collectionDestination.mjs';
import { colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const geojson = require('../data/milan_building_area_v2.geojson');
const api = process.env.EXPO_PUBLIC_ROUTE_API_URL?.trim().replace(/\/+$/, '');
const calculateLocalRoute = api ? null : createCampusRouter(geojson, campusMapLabels);
const suggest = createCampusPlaceSuggest(geojson, campusMapLabels);
const prefersFewerSteps = new Set(['wheelchair', 'heavy-load']);
const networkTimeout = 10000;

export default function NavMapScreen({ route, navigation }) {
  const { height } = useWindowDimensions();
  const [origin, setOrigin] = useState(route.params?.origin === 'Current location' ? '' : route.params?.origin ?? '');
  const [destination, setDestination] = useState(route.params?.destination ?? '');
  const [destinationCoordinate, setDestinationCoordinate] = useState(route.params?.destinationCoordinate ?? null);
  const [status, setStatus] = useState(route.params?.status ?? 'cycling');
  const mode = prefersFewerSteps.has(status) ? 'avoid-known-steps' : 'walking';
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [mapInteracting, setMapInteracting] = useState(false);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  function clearResult() {
    request.current?.abort();
    request.current = null;
    setResult(null);
    setError('');
    setLoading(false);
  }

  function setEndpoint(field, value) {
    const isOrigin = field === 'origin';
    // Editing or choosing a suggestion replaces the saved entrance binding.
    const coordinateChanged = !isOrigin && destinationCoordinate !== null;
    if (!isOrigin) setDestinationCoordinate(null);
    if ((isOrigin ? origin : destination) === value && !coordinateChanged) return;
    (isOrigin ? setOrigin : setDestination)(value);
    clearResult();
  }

  function edit(field, value) {
    setEditing(field);
    setEndpoint(field, value);
  }

  function dismissEditing() {
    Keyboard.dismiss();
    setEditing(null);
  }

  function changeStatus(value) {
    setEditing(null);
    if (status !== value) {
      setStatus(value);
      clearResult();
    }
  }

  async function findRoutes() {
    dismissEditing();
    const start = origin.trim();
    const end = routeDestinationValue(destination, destinationCoordinate);
    if (!start || !end) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setResult(null);
    setError('');
    let timeout;
    try {
      let data;
      if (calculateLocalRoute) {
        const outcome = calculateLocalRoute(start, end, mode);
        if (outcome.status !== 200) throw new Error(outcome.data.error);
        data = outcome.data;
      } else {
        timeout = setTimeout(() => {
          if (request.current !== controller) return;
          request.current = null;
          controller.abort();
          setLoading(false);
          setError('The route server took too long. Try again.');
        }, networkTimeout);
        const query = new URLSearchParams({ origin: start, destination: end, mode });
        const response = await fetch(`${api}/routes?${query}`, { signal: controller.signal });
        data = await response.json();
        if (!response.ok) throw new Error(data?.error || 'The route server could not find a route.');
      }
      if (!hasMappedLine(data)) throw new Error('The route could not be displayed.');
      if (data.distanceMeters === 0) {
        throw new Error('Both locations lead to the same mapped point. Try a different start or destination.');
      }
      if (request.current === controller) setResult(data);
    } catch (problem) {
      if (request.current === controller) {
        setError(api && problem instanceof TypeError ? 'Cannot reach the route server.' : problem.message);
      }
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }

  const suggestions = editing ? suggest(editing === 'origin' ? origin : destination) : [];
  const mapHeight = Math.max(sizes.routeMapMinHeight, height * sizes.routeMapHeightRatio, controlsHeight + 200);
  const canSearch = Boolean(origin.trim() && destination.trim()) && !loading;
  const modeLabel = routeModeLabel(result?.mode);
  const modeNote = mode === 'avoid-known-steps'
    ? 'Avoids mapped stairs. Entrances and slopes are unverified.'
    : status === 'cycling' ? 'Walking route preview. Cycling routes are unavailable.' : 'Walking route preview.';
  const feedback = loading ? 'Finding route…' : error;
  const startHint = origin.trim()
    ? (destination.trim() ? 'Find a route to start navigation.' : 'Enter a destination to find a route.')
    : 'Enter a starting point to find a route.';
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        scrollEnabled={!mapInteracting}
      >
        <SafeAreaView edges={['top']} style={[styles.mapArea, { minHeight: mapHeight }]}>
          <CampusRouteMap
            points={result?.geometry.coordinates}
            controlsHeight={controlsHeight}
            onBackgroundPress={dismissEditing}
            onInteractionChange={Platform.OS === 'web' ? undefined : setMapInteracting}
          />
          <View
            pointerEvents="box-none"
            style={styles.header}
            onLayout={({ nativeEvent }) => setControlsHeight(nativeEvent.layout.y + nativeEvent.layout.height)}
            onBlur={Platform.OS === 'web' ? event => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setEditing(null);
            } : undefined}
          >
            <RouteEndpoints
              origin={origin}
              destination={destination}
              status={status}
              canSearch={canSearch}
              modeNote={modeNote}
              onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
              onSearch={findRoutes}
              onOriginChange={value => edit('origin', value)}
              onDestinationChange={value => edit('destination', value)}
              onOriginFocus={() => setEditing('origin')}
              onDestinationFocus={() => setEditing('destination')}
              onStatusChange={changeStatus}
            />
            <PlaceSuggestions
              places={suggestions}
              label={editing === 'origin' ? 'Start suggestions' : 'Destination suggestions'}
              style={styles.suggestions}
              onSelect={({ title }) => {
                setEndpoint(editing, title);
                dismissEditing();
              }}
            />
          </View>
        </SafeAreaView>
        {result && (
          <View style={styles.options} accessibilityLiveRegion="polite">
            <View style={styles.routeCard}>
              <Text style={typography.sectionTitle}>{result.distanceMeters} m</Text>
              <Text style={typography.button}>{modeLabel}</Text>
            </View>
          </View>
        )}
      </ScrollView>
      <RouteActionBar
        disabled={!result || loading}
        hint={!result ? feedback || startHint : undefined}
        onPress={() => {
          if (!result) return;
          dismissEditing();
          navigation.navigate('ActiveNavigation', {
            destination: destination.trim(), result, travelPreference: status,
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.routeBackground },
  scrollContent: { flexGrow: 1 },
  mapArea: { flexGrow: 1, backgroundColor: colors.mapBackground, position: 'relative', zIndex: 1 },
  header: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    zIndex: 1,
  },
  suggestions: {
    position: 'absolute',
    top: '100%',
    left: spacing.md,
    right: spacing.md,
    marginTop: -spacing.xs,
  },
  options: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    padding: spacing.lg,
  },
  routeCard: {
    ...floatingShadow,
    minHeight: sizes.routeCardMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.routeSelectedBorder,
  },
});
