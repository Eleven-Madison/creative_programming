import { WATCH_SERVICE, WATCH_COMMAND, WATCH_TEST, createWatchNavigation } from './watchNavigation.mjs';

// Supply a BleManager from react-native-ble-plx in the app's native build.
export function createWatchConnection(manager, onDisconnect = () => {}) {
  let watch;
  let attempt;
  let timer;
  const pending = [];
  let writing = false;

  async function send(value) {
    if (!watch) return;
    if (value === 'TgAA') pending.length = 0; // Ending navigation supersedes queued cues.
    const last = pending.at(-1);
    if (last?.endsWith('A') && value.endsWith('A') && last !== WATCH_TEST) pending.pop();
    pending.push(value);
    if (writing) return;
    writing = true;
    try {
      while (watch && pending.length) {
        const message = pending.shift();
        await watch.writeCharacteristicWithResponseForService(WATCH_SERVICE, WATCH_COMMAND, message);
      }
    } finally {
      writing = false;
    }
  }

  return {
    connect() {
      if (watch) return Promise.resolve(watch);
      if (attempt) return attempt;
      attempt = new Promise((resolve, reject) => {
        let found = false;
        async function finish(error, device) {
          if (found) return;
          found = true;
          clearTimeout(timer);
          try {
            await manager.stopDeviceScan();
            if (error) throw error;
            const connected = await manager.connectToDevice(device.id, { timeout: 10000 });
            try {
              watch = await connected.discoverAllServicesAndCharacteristics();
            } catch (discoveryError) {
              await connected.cancelConnection().catch(() => {});
              throw discoveryError;
            }
            const watchId = watch.id;
            const subscription = manager.onDeviceDisconnected(watchId, () => {
              if (watch?.id === watchId) {
                watch = null;
                pending.length = 0;
                onDisconnect();
              }
              subscription.remove();
            });
            resolve(watch);
          } catch (failure) {
            reject(failure);
          }
        }
        timer = setTimeout(() => finish(new Error('CampusWatch was not found.')), 10000);
        Promise.resolve(manager.startDeviceScan([WATCH_SERVICE], null, (error, device) => {
          if (error || device) finish(error, device);
        })).catch(finish);
      }).finally(() => { attempt = null; });
      return attempt;
    },
    test() { return send(WATCH_TEST); },
    startRoute() {
      const update = createWatchNavigation();
      return {
        update: guidance => send(update(guidance)),
        stop: () => send(update(null, false)),
      };
    },
  };
}
