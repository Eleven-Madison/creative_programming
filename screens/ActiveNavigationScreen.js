import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CampusRouteMap from '../components/CampusRouteMap';
import NavigationGuidance from '../components/NavigationGuidance';
import RouteActionBar from '../components/RouteActionBar';
import SlideIn from '../components/SlideIn';
import useCampusLocation from '../hooks/useCampusLocation';
import useRouteSpeech from '../hooks/useRouteSpeech';
import useReducedMotion from '../hooks/useReducedMotion';
import { hasMappedLine, routeModeLabel } from '../services/campusRouteResult.mjs';
import { createRouteNavigation } from '../services/routeNavigation.mjs';
import { colors, motion, radii, sizes, spacing, typography } from '../theme';

export default function ActiveNavigationScreen({ route, navigation, preferences }) {
  const { destination, result, travelPreference } = route.params ?? {};
  const hasRoute = hasMappedLine(result) && result.distanceMeters > 0;
  const { coordinate, locating, message } = useCampusLocation();
  const reduceMotion = useReducedMotion();
  const [ending, setEnding] = useState(false);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const routeCoordinates = hasRoute ? result.geometry.coordinates : null;
  const tracker = useMemo(() => {
    if (!routeCoordinates) return null;
    try {
      return createRouteNavigation(routeCoordinates, result);
    } catch (error) {
      if (error instanceof TypeError || error instanceof RangeError) return null;
      throw error;
    }
  }, [routeCoordinates, result]);
  const [tracking, setTracking] = useState(null);

  const guidance = coordinate && tracking?.tracker === tracker ? tracking?.guidance : null;
  useRouteSpeech(tracker, guidance, preferences, ending);

  useEffect(() => {
    if (!tracker || ending || !coordinate) return;
    setTracking(previous => {
      if (previous?.tracker === tracker && previous.coordinate === coordinate) return previous;
      const last = previous?.tracker === tracker ? previous.guidance : null;
      return { tracker, coordinate, guidance: tracker.update(coordinate, last) };
    });
  }, [coordinate, ending, tracker]);

  useEffect(() => {
    function finishExit() {
      if (!ending || !navigation.isFocused()) return;
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate('Home');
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

  if (!hasRoute) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.empty}>
          <Text accessibilityRole="header" style={typography.title}>No route to follow</Text>
          <Text style={typography.body}>Find a campus route to start navigation.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
            style={styles.back}
          >
            <Text style={typography.button}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.screen}>
      <SafeAreaView edges={['top']} style={styles.map}>
        <CampusRouteMap points={result.geometry.coordinates} controlsHeight={controlsHeight} />
        <View
          pointerEvents="box-none"
          style={styles.guidance}
          onLayout={({ nativeEvent: { layout } }) => setControlsHeight(layout.y + layout.height)}
        >
          <SlideIn from="top" progress={progress}>
            <NavigationGuidance
              destination={destination}
              distanceMeters={result.distanceMeters}
              modeLabel={routeModeLabel(result.mode)}
              travelPreference={travelPreference}
              hasLocation={Boolean(coordinate)}
              locating={locating}
              locationMessage={message}
              guidance={guidance}
            />
          </SlideIn>
        </View>
      </SafeAreaView>
      <SlideIn progress={progress}>
        <RouteActionBar navigating disabled={ending} onPress={() => setEnding(true)} />
      </SlideIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  map: { flex: 1, backgroundColor: colors.mapBackground },
  guidance: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.lg,
  },
  empty: {
    width: '100%',
    maxWidth: sizes.controlsMaxWidth,
    alignSelf: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  back: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.routeAction,
    borderRadius: radii.pill,
  },
});
