import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BarrierContent from '../components/BarrierContent';
import OriginalHome from '../screens/HomeScreen.js';
import OriginalDetails from '../screens/BarrierInfoScreen.js';
import { colors, sizes, spacing, typography } from '../theme';

const apiUrl = process.env.EXPO_PUBLIC_BARRIER_API_URL?.trim().replace(/\/+$/, '');

function useBarrierData(path, isDetail = false) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    setResult(null);

    async function load() {
      try {
        const response = await fetch(apiUrl + path, { signal: controller.signal });
        if (isDetail && response.status === 404) {
          if (active) setResult({ path, missing: true });
          return;
        }
        if (!response.ok) throw new Error('Request failed');
        const data = await response.json();
        if (isDetail ? !data?.id : !Array.isArray(data)) throw new Error('Invalid response');
        if (active) setResult({ path, data });
      } catch {
        if (active) setResult({ path, error: true });
      } finally {
        clearTimeout(timeout);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [path, isDetail, attempt]));

  return {
    ...(result?.path === path ? result : { loading: true }),
    retry: () => setAttempt((previous) => previous + 1),
  };
}

function RequestStatus({ loading, error, retry }) {
  if (!loading && !error) return null;
  return (
    <View style={styles.notice}>
      <Text accessibilityLiveRegion="polite" style={typography.caption}>
        {error ? 'Could not load barrier information.' : 'Loading barrier information…'}
      </Text>
      {error && <Button title="Retry" onPress={retry} />}
    </View>
  );
}

function ConnectedHome(props) {
  const request = useBarrierData('/barriers');
  return (
    <View style={styles.screen}>
      <RequestStatus {...request} />
      <OriginalHome {...props} barriers={request.data ?? []} />
    </View>
  );
}

function ConnectedDetails({ route, navigation }) {
  const id = route.params?.locationId ?? '';
  const request = useBarrierData('/barriers/' + encodeURIComponent(id), true);
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.details}>
        <RequestStatus {...request} />
        {request.missing && (
          <>
            <Text accessibilityRole="header" style={typography.sectionTitle}>Barrier not found</Text>
            <Button title="Back to home" onPress={() => navigation.popTo('Home')} />
          </>
        )}
        {request.data && (
          <>
            <BarrierContent barrier={request.data} />
            <Text accessibilityRole="header" style={typography.sectionTitle}>Reviews</Text>
            <Text style={typography.caption}>No reviews yet.</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Metro selects the platform entry files. Keep the original screens as the default.
export const Home = apiUrl ? ConnectedHome : OriginalHome;
export const Details = apiUrl ? ConnectedDetails : OriginalDetails;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  notice: { padding: spacing.md, alignItems: 'center' },
  details: {
    width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center',
    padding: spacing.xl, gap: spacing.lg,
  },
});
