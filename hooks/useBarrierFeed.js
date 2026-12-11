import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { campusPoints } from '../data/campus-points';
import { loadBarrierFeed, normalizeBarrierServer } from '../services/barrierFeed.mjs';

const { bbox } = require('../data/milan_building_area_v2.geojson');
const storageKey = '@ableway/barrier-server/v1';

export default function useBarrierFeed() {
  const [points, setPoints] = useState(campusPoints);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('local');
  const [message, setMessage] = useState('Using the built-in campus data.');
  const current = useRef(null);
  const mounted = useRef(true);

  async function connect(value, persist = true) {
    const normalized = normalizeBarrierServer(value);
    current.current?.abort();
    const request = new AbortController();
    current.current = request;
    setStatus(normalized ? 'connecting' : 'local');
    setLoading(true);
    let timeout;
    let timedOut = false;
    try {
      if (persist) await AsyncStorage.setItem(storageKey, normalized);
      if (current.current !== request || !mounted.current) return;
      setAddress(normalized);
      if (!normalized) {
        setPoints(campusPoints);
        setStatus('local');
        setMessage('Using the built-in campus data.');
        return;
      }
      timeout = setTimeout(() => { timedOut = true; request.abort(); }, 6000);
      const next = await loadBarrierFeed(normalized, campusPoints, bbox, { signal: request.signal });
      if (current.current !== request || !mounted.current) return;
      setPoints(next);
      setStatus('connected');
      setMessage('Loaded ' + next.length + ' campus points from the server.');
    } catch {
      if (current.current !== request || !mounted.current) return;
      setPoints(campusPoints);
      setStatus('offline');
      setMessage(timedOut
        ? 'The server did not respond. Using the built-in campus data.'
        : 'Could not load server data. Using the built-in campus data. Check the address and Wi-Fi, then retry.');
    } finally {
      clearTimeout(timeout);
      if (mounted.current && current.current === request) {
        current.current = null;
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    mounted.current = true;
    AsyncStorage.getItem(storageKey)
      .then(value => { if (mounted.current) return connect(value || '', false); })
      .catch(() => {
        if (mounted.current) {
          setLoading(false);
          setMessage('Could not restore the server address. Using the built-in campus data.');
        }
      });
    return () => { mounted.current = false; current.current?.abort(); };
  }, []);

  return { points, address, loading, status, message, connect };
}
