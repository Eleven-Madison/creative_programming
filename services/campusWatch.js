import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { createWatchConnection } from '../watch-navigation/watchConnection.mjs';

let connection;
let status = 'disconnected';
const listeners = new Set();

function setStatus(value) {
  if (status === value) return;
  status = value;
  for (const listener of listeners) listener();
}

export function subscribeToWatch(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function watchStatus() {
  return status;
}

async function requestAndroidBluetoothPermissions() {
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;
  if (Number(Platform.Version) < 31) {
    const location = await PermissionsAndroid.request(PERMISSIONS.ACCESS_FINE_LOCATION);
    if (location !== RESULTS.GRANTED) {
      throw new Error('Allow precise location for Bluetooth scanning on this version of Android.');
    }
    return;
  }
  const permissions = [PERMISSIONS.BLUETOOTH_SCAN, PERMISSIONS.BLUETOOTH_CONNECT];
  const result = await PermissionsAndroid.requestMultiple(permissions);
  if (permissions.some(permission => result[permission] !== RESULTS.GRANTED)) {
    throw new Error('Allow Nearby devices for Ableway in Android Settings to connect CampusWatch.');
  }
}

export async function connectWatch() {
  if (status !== 'disconnected') return;
  if (!['ios', 'android'].includes(Platform.OS) || !NativeModules.BlePlx) {
    throw new Error('Open an installed Ableway build with Bluetooth support.');
  }

  setStatus('connecting');
  try {
    if (Platform.OS === 'android') await requestAndroidBluetoothPermissions();
    if (!connection) {
      const { BleManager, State } = require('react-native-ble-plx');
      const manager = new BleManager();
      connection = {
        transport: createWatchConnection(manager, () => {
          if (status !== 'disconnecting') setStatus('disconnected');
        }),
        check: async () => {
          const state = await manager.state();
          if (state === State.Unsupported) throw new Error('This phone does not support Bluetooth Low Energy.');
          if (state === State.Unauthorized) throw new Error('Allow Bluetooth access for Ableway in Settings.');
          if (state !== State.PoweredOn) throw new Error('Turn on Bluetooth and try again.');
        },
      };
    }
    await connection.check();
    await connection.transport.connect();
    if (status === 'connecting') setStatus('connected');
  } catch (error) {
    setStatus('disconnected');
    throw error;
  }
}

export async function disconnectWatch() {
  if (status !== 'connected') return;
  setStatus('disconnecting');
  try {
    await connection.transport.disconnect();
    setStatus('disconnected');
  } catch (error) {
    setStatus('connected');
    throw error;
  }
}

export function testWatch() {
  return connection?.transport.test();
}

export function startWatchRoute() {
  return connection?.transport.startRoute();
}
