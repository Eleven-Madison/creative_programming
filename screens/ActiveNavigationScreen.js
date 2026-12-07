import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavigationGuidance from '../components/NavigationGuidance';
import RouteActionBar from '../components/RouteActionBar';
import SlideIn from '../components/SlideIn';
import { mockRoutes } from '../data/mock';
import useReducedMotion from '../hooks/useReducedMotion';
import { colors, motion, sizes, spacing } from '../theme';

export default function ActiveNavigationScreen({ route, navigation }) {
  const { routeId, status } = route.params ?? {};
  const activeRoute = mockRoutes.find(({ id }) => id === routeId) ?? mockRoutes[0];
  const reduceMotion = useReducedMotion();
  const [ending, setEnding] = useState(false);
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    function finishExit() {
      if (ending && navigation.isFocused()) navigation.goBack();
    }

    if (reduceMotion) {
      progress.setValue(1);
      finishExit();
      return;
    }

    const animation = Animated.timing(progress, {
      toValue: ending ? 0 : 1,
      duration: ending ? motion.exitDuration : motion.entranceDuration,
      easing: ending ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(({ finished }) => {
      if (finished) finishExit();
    });

    return () => animation.stop();
  }, [ending, navigation, progress, reduceMotion]);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.mapPlaceholder}>
        <SlideIn from="top" progress={progress} style={styles.guidance}>
          <NavigationGuidance
            status={status}
            instruction={activeRoute.instruction}
            nextInstruction={activeRoute.nextInstruction}
          />
        </SlideIn>
      </ScrollView>
      <SlideIn progress={progress}>
        <RouteActionBar navigating disabled={ending} onPress={() => setEnding(true)} />
      </SlideIn>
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
