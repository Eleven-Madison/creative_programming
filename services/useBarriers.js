import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import sampleBarriers from '../data/barriers.json';

const apiUrl = process.env.EXPO_PUBLIC_BARRIER_API_URL?.trim().replace(/\/+$/, '');

function useBarrierRequest(path, sample) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt((previous) => previous + 1);

  useFocusEffect(useCallback(() => {
    if (!apiUrl) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    setResult(null);

    async function load() {
      try {
        const response = await fetch(apiUrl + path, { signal: controller.signal });
        if (!response.ok && response.status !== 404) throw new Error('Request failed');
        const data = response.ok ? await response.json() : null;
        if (active) setResult({ path, data });
      } catch {
        if (active) setResult({ path, error: true });
      } finally {
        clearTimeout(timeout);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [path, attempt]));

  if (!apiUrl) return { data: sample, retry };
  return result?.path === path ? { ...result, retry } : { loading: true, retry };
}

export function useBarriers() {
  return useBarrierRequest('/barriers', sampleBarriers);
}

export function useBarrier(id) {
  const sample = sampleBarriers.find((barrier) => barrier.id === id);
  return useBarrierRequest('/barriers/' + encodeURIComponent(id ?? ''), sample);
}
