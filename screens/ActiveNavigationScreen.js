import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavigationGuidance from '../components/NavigationGuidance';
import RouteActionBar from '../components/RouteActionBar';
import { mockRoutes } from '../data/mock';
import { colors, sizes, spacing } from '../theme';

export default function ActiveNavigationScreen({ route, navigation }) {
  const { routeId, status } = route.params ?? {};
  const activeRoute = mockRoutes.find(({ id }) => id === routeId) ?? mockRoutes[0];

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.mapPlaceholder}>
        <View style={styles.guidance}>
          <NavigationGuidance
            status={status}
            instruction={activeRoute.instruction}
            nextInstruction={activeRoute.nextInstruction}
          />
        </View>
      </ScrollView>
      <RouteActionBar navigating onPress={() => navigation.goBack()} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  mapPlaceholder: {
    flexGrow: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.lg,
    backgroundColor: colors.mapBackground,
  },
  guidance: { width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center' },
});
