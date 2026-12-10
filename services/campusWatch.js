import { NativeModules, Platform } from 'react-native';
import { createWatchConnection } from '../watch-navigation/watchConnection.mjs';

let connection;
let status = 'disconnected';
const listeners = new Set();

function setStatus(value) {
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

export async function connectWatch() {
  if (Platform.OS !== 'ios' || !NativeModules.BlePlx) {
    throw new Error('Open the iPhone development build with Bluetooth support.');
  }
  if (!connection) {
    const { BleManager, State } = require('react-native-ble-plx');
    const manager = new BleManager();
    connection = {
      transport: createWatchConnection(manager, () => setStatus('disconnected')),
      check: async () => {
        if ((await manager.state()) !== State.PoweredOn) {
          throw new Error('Turn on Bluetooth and allow access in iPhone Settings.');
        }
      },
    };
  }
  setStatus('connecting');
  try {
    await connection.check();
    await connection.transport.connect();
    setStatus('connected');
  } catch (error) {
    setStatus('disconnected');
    throw error;
  }
}

export function testWatch() {
  return connection?.transport.test();
}

export function startWatchRoute() {
  return connection?.transport.startRoute();
}
