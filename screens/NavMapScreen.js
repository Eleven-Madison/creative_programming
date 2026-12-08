import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Polyline } from 'react-native-svg';
import { prepareGeoJsonMap } from '../components/geoJsonMapGeometry';
import RouteEndpoints from '../components/RouteEndpoints';
import { colors, spacing, typography } from '../theme';

const geojson = require('../data/milan_building_area_v2.geojson');
const map = prepareGeoJsonMap(geojson);
const api = (process.env.EXPO_PUBLIC_ROUTE_API_URL || 'http://localhost:3002').replace(/\/+$/, '');
const places = [
  { name: '务本路 × 西梧桐路', coords: '108.6483622,34.2556733' },
  { name: '务本路 × 东红枫路', coords: '108.6525388,34.2577804' },
];

function RouteMap({ points = [] }) {
  const { paths, project, focusSize } = map;
  const projected = points.map(project);
  const x = [...projected.map(point => point.x), -focusSize.width / 2, focusSize.width / 2];
  const y = [...projected.map(point => point.y), -focusSize.height / 2, focusSize.height / 2];
  const left = Math.min(...x) - 25;
  const top = Math.min(...y) - 25;
  const width = Math.max(...x) - left + 25;
  const height = Math.max(...y) - top + 25;
  const first = projected[0];
  const last = projected.at(-1);
  return (
    <View style={styles.map} accessibilityLabel="Campus route map">
      <Svg width="100%" height="100%" viewBox={`${left} ${top} ${width} ${height}`}>
        <Path d={paths.areas.join(' ')} fill="#D9E7D7" fillRule="evenodd" />
        <Path d={paths.buildings.join(' ')} fill="#C5D0DA" fillRule="evenodd" />
        <Path d={paths.roads.join(' ')} fill="none" stroke="#9DA7AD" strokeWidth={4} />
        <Path d={paths.footways.join(' ')} fill="none" stroke="#7C9B89" strokeWidth={3} />
        {first && <>
          <Polyline testID="calculated-route-line" points={projected.map(p => `${p.x},${p.y}`).join(' ')}
            fill="none" stroke="#086860" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={first.x} cy={first.y} r={8} fill="#086860" stroke="white" strokeWidth={2} />
          <Circle cx={last.x} cy={last.y} r={8} fill="#AC5139" stroke="white" strokeWidth={2} />
        </>}
      </Svg>
      <Text style={styles.attribution}>{geojson.attribution}　ODbL</Text>
    </View>
  );
}

export default function NavMapScreen({ route, navigation }) {
  const [origin, setOrigin] = useState(route.params?.origin === 'Current location' ? '' : route.params?.origin ?? '');
  const [destination, setDestination] = useState(route.params?.destination ?? '');
  const [status, setStatus] = useState(route.params?.status ?? 'cycling');
  const [avoid, setAvoid] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  function change(set, value) {
    request.current?.abort();
    request.current = null;
    set(value);
    setResult(null);
    setError('');
    setLoading(false);
  }

  async function findRoutes() {
    Keyboard.dismiss();
    const start = places.find(place => place.name === origin.trim());
    const end = places.find(place => place.name === destination.trim());
    if (!start || !end || start === end) {
      setError('Choose two different campus presets below.');
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const mode = avoid ? 'avoid-known-steps' : 'walking';
      const response = await fetch(`${api}/routes?origin=${start.coords}&destination=${end.coords}&mode=${mode}`,
        { signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (request.current === controller) setResult(data);
    } catch (problem) {
      if (!controller.signal.aborted) setError(problem instanceof TypeError ? 'Cannot reach the route server.' : problem.message);
    } finally {
      if (request.current === controller && !controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <RouteEndpoints origin={origin} destination={destination} status={status}
          canSearch={!!origin.trim() && !!destination.trim() && !loading}
          onBack={() => navigation.goBack()} onSearch={findRoutes}
          onOriginChange={value => change(setOrigin, value)}
          onDestinationChange={value => change(setDestination, value)} onStatusChange={setStatus} />
        {places.map(place => (
          <View key={place.name} style={styles.preset}>
            <Text style={typography.body}>{place.name}</Text>
            <Pressable accessibilityRole="button" onPress={() => change(setOrigin, place.name)}>
              <Text style={styles.action}>Set start</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => change(setDestination, place.name)}>
              <Text style={styles.action}>Set destination</Text>
            </Pressable>
          </View>
        ))}
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: avoid }}
          onPress={() => change(setAvoid, !avoid)}>
          <Text style={styles.action}>{avoid ? '✓ ' : '☐ '}Avoid mapped steps</Text>
        </Pressable>
        <Text style={typography.caption}>Route preview uses walking paths. Field conditions are unverified.</Text>
        <RouteMap points={result?.geometry.coordinates} />
        <Text accessibilityLiveRegion="polite" style={typography.body}>
          {loading ? 'Finding route…' : error || (result ? `Calculated route · ${result.distanceMeters} m` : '')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.routeBackground },
  content: { alignSelf: 'center', width: '100%', maxWidth: 720, padding: spacing.md, gap: spacing.sm },
  preset: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  action: { ...typography.button, padding: spacing.sm, color: '#086860' },
  map: { height: 320, backgroundColor: '#F4F6F1', borderRadius: 12, overflow: 'hidden' },
  attribution: { position: 'absolute', right: 6, bottom: 4, padding: 2, backgroundColor: '#F4F6F1', fontSize: 10 },
});
