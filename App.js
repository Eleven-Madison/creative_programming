import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { mockBarriers } from './data/mock';
import ActiveNavigationScreen from './screens/ActiveNavigationScreen';
import BarrierInfoScreen from './screens/BarrierInfoScreen';
import HomeScreen from './screens/HomeScreen';
import NavMapScreen from './screens/NavMapScreen';
import { colors } from './theme';

const Stack = createNativeStackNavigator();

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
      Home: '',
      BarrierInfo: 'barriers/:locationId',
    },
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <NavigationContainer theme={navigationTheme} linking={linking}>
        <Stack.Navigator initialRouteName="Home" screenOptions={{ headerBackTitle: 'Back', headerTintColor: colors.text }}>
          <Stack.Screen name="Home" options={{ title: 'Home', headerShown: false }}>
            {({ navigation }) => (
              <HomeScreen
                barriers={mockBarriers}
                onBarrierDetails={(locationId) => navigation.navigate('BarrierInfo', { locationId })}
                onRouteRequest={(trip) => navigation.navigate('NavMap', trip)}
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
          <Stack.Screen
            name="BarrierInfo"
            component={BarrierInfoScreen}
            options={{ title: 'Barrier Information' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
