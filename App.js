import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CampusRouteMap from './components/CampusRouteMap';
import { CampusLocationProvider } from './hooks/useCampusLocation';
import useCollection from './hooks/useCollection';
import useLocalMarkers from './hooks/useLocalMarkers';
import useProfile from './hooks/useProfile';
import usePointReviews from './hooks/usePointReviews';
import useBarrierFeed from './hooks/useBarrierFeed';
import useCommunityFeed from './hooks/useCommunityFeed';
import useVoicePreferences from './hooks/useVoicePreferences';
import { ReducedMotionContext, useSystemReducedMotion } from './hooks/useReducedMotion';
import ActiveNavigationScreen from './screens/ActiveNavigationScreen';
import BarrierInfoScreen from './screens/BarrierInfoScreen';
import HomeScreen from './screens/HomeScreen';
import CollectionScreen from './screens/CollectionScreen';
import CollectionDetailScreen from './screens/CollectionDetailScreen';
import NavMapScreen from './screens/NavMapScreen';
import SettingsScreen from './screens/SettingsScreen';
import { colors, motion } from './theme';

const Stack = createNativeStackNavigator();
const campusGeoJson = require('./data/milan_building_area_v2.geojson');
const GeoJsonMap = Platform.OS === 'web' ? require('./components/GeoJsonMap.web').default : null;
const renderCampusMap = GeoJsonMap
  ? (props) => <GeoJsonMap geojson={campusGeoJson} label="Campus map near Milan Building" {...props} />
  : undefined;
const renderHomeMap = renderCampusMap ?? (props => <CampusRouteMap isHome {...props} />);
const openMapPreview = __DEV__ && Platform.OS !== 'web' && process.env.EXPO_PUBLIC_MAP_ONLY === '1';

function MapPreviewScreen() {
  return renderCampusMap ? renderCampusMap({ mapOnly: true }) : <CampusRouteMap mapOnly />;
}

const defaultPreferences = {
  markerSize: 'standard',
  markerContrast: 'standard',
  vibrationStrength: 30,
  vibrationFrequency: 30,
};

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.surface,
    card: colors.surface,
    text: colors.text,
    border: colors.divider,
  },
};

const linking = {
  prefixes: [],
  config: {
    initialRouteName: 'Home',
    screens: {
      Home: { path: '', alias: ['home'] },
      LocalMap: 'map',
      NavMap: 'route',
      BarrierInfo: 'barriers/:locationId',
      Settings: 'settings',
      Collection: 'collection',
      CollectionDetail: 'collection/:pointId',
    },
  },
};

export default function App() {
  return (
    <CampusLocationProvider bounds={campusGeoJson.bbox}>
      <CampusApp />
    </CampusLocationProvider>
  );
}

function CampusApp() {
  const [preferences, setPreferences] = useState(defaultPreferences);
  const { voicePreferences, updateVoicePreference } = useVoicePreferences();
  const reduceMotion = useSystemReducedMotion();
  const barrierFeed = useBarrierFeed();
  const community = useCommunityFeed(barrierFeed.address);
  const collection = useCollection(barrierFeed.points);
  const localMarkers = useLocalMarkers(community);
  const userProfile = useProfile();
  const reviews = usePointReviews(userProfile.profile.name, community, barrierFeed.points);

  function updatePreference(key, value) {
    if (Object.hasOwn(voicePreferences, key)) {
      updateVoicePreference(key, value);
      return;
    }
    setPreferences((previous) => ({ ...previous, [key]: value }));
  }

  return (
    <ReducedMotionContext.Provider value={reduceMotion}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <NavigationContainer theme={navigationTheme} linking={linking}>
          <Stack.Navigator
            initialRouteName={openMapPreview ? "LocalMap" : "Home"}
            screenOptions={{
              headerBackTitle: 'Back',
              headerTintColor: colors.text,
              animation: reduceMotion ? 'none' : 'fade_from_bottom',
              animationDuration: motion.screenDuration,
            }}
          >
            <Stack.Screen
              name="LocalMap"
              component={MapPreviewScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen name="Home" options={{ title: 'Home', headerShown: false }}>
              {({ navigation }) => (
                <HomeScreen
                  renderMap={renderHomeMap}
                  barriers={barrierFeed.points}
                  localMarkers={localMarkers.points}
                  onSaveMarker={localMarkers.saveMarker}
                  shareMarkers={community.enabled}
                  markerSize={preferences.markerSize}
                  markerContrast={preferences.markerContrast}
                  collection={collection}
                  profile={userProfile.profile}
                  reviews={reviews}
                  onProfilePress={() => navigation.navigate('Settings')}
                  onCollectionPress={() => navigation.navigate('Collection')}
                  onRouteRequest={(trip) => navigation.navigate('NavMap', trip)}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Collection" options={{ headerShown: false }}>
              {({ navigation }) => (
                <CollectionScreen
                  items={collection.items}
                  loading={collection.loading}
                  error={collection.error}
                  onRemove={collection.removeItems}
                  onUndo={collection.undoRemoval}
                  canUndo={collection.canUndo}
                  onOpenItem={item => navigation.navigate('CollectionDetail', { pointId: item.pointId })}
                  onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="CollectionDetail" options={{ headerShown: false }}>
              {({ navigation, route }) => (
                <CollectionDetailScreen navigation={navigation} route={route} collection={collection}
                  points={barrierFeed.points} reviews={reviews} />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="NavMap"
              options={{ title: 'Route Search', headerShown: false }}
            >
              {props => <NavMapScreen {...props} points={barrierFeed.points} />}
            </Stack.Screen>
            <Stack.Screen
              name="ActiveNavigation"
              options={{ title: 'Active Navigation', headerShown: false }}
            >
              {props => <ActiveNavigationScreen {...props} voicePreferences={voicePreferences} />}
            </Stack.Screen>
            <Stack.Screen name="BarrierInfo" options={{ title: 'Barrier Information' }}>
              {({ navigation, route }) => (
                <BarrierInfoScreen navigation={navigation} route={route} collection={collection}
                  localMarkers={localMarkers.points} points={barrierFeed.points} reviews={reviews} />
              )}
            </Stack.Screen>
            <Stack.Screen name="Settings" options={{ title: 'Settings', headerShown: false }}>
              {({ navigation }) => (
                <SettingsScreen
                  preferences={{ ...preferences, ...voicePreferences }}
                  userProfile={userProfile}
                  barrierFeed={barrierFeed}
                  communityStatus={community.status}
                  onPreferenceChange={updatePreference}
                  onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
                />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </ReducedMotionContext.Provider>
  );
}
