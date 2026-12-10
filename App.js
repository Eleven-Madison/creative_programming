import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CampusRouteMap from './components/CampusRouteMap';
import { campusPoints } from './data/campus-points';
import { CampusLocationProvider } from './hooks/useCampusLocation';
import useCollection from './hooks/useCollection';
import { ReducedMotionContext, useSystemReducedMotion } from './hooks/useReducedMotion';
import ActiveNavigationScreen from './screens/ActiveNavigationScreen';
import BarrierInfoScreen from './screens/BarrierInfoScreen';
import HomeScreen from './screens/HomeScreen';
import CollectionScreen from './screens/CollectionScreen';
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
  voiceEnabled: true,
  voiceLanguage: 'en-US',
  volume: 30,
  markerSize: 'standard',
  markerContrast: 'standard',
  wristbandConnected: false,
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
  const reduceMotion = useSystemReducedMotion();
  const collection = useCollection();

  function updatePreference(key, value) {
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
                  barriers={campusPoints}
                  markerSize={preferences.markerSize}
                  markerContrast={preferences.markerContrast}
                  collection={collection}
                  onBarrierDetails={(locationId, barrierType) => navigation.navigate('BarrierInfo', { locationId, barrierType })}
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
                  onOpenItem={item => navigation.navigate('BarrierInfo', { locationId: item.pointId })}
                  onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="NavMap"
              component={NavMapScreen}
              options={{ title: 'Route Search', headerShown: false }}
            />
            <Stack.Screen
              name="ActiveNavigation"
              component={ActiveNavigationScreen}
              options={{ title: 'Active Navigation', headerShown: false }}
            />
            <Stack.Screen name="BarrierInfo" options={{ title: 'Barrier Information' }}>
              {({ navigation, route }) => (
                <BarrierInfoScreen navigation={navigation} route={route} collection={collection} />
              )}
            </Stack.Screen>
            <Stack.Screen name="Settings" options={{ title: 'Settings', headerShown: false }}>
              {({ navigation }) => (
                <SettingsScreen
                  preferences={preferences}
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
