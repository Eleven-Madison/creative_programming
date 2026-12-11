import { useEffect, useRef, useState } from 'react';
import { fetchCommunity, publishCommunityItem } from '../services/communityClient.mjs';

const { bbox } = require('../data/milan_building_area_v2.geojson');
const empty = { markers: [], reviews: [] };
const refreshInterval = 6000;

function mergeItems(previous, incoming) {
  const items = new Map(previous.map(item => [item.id, item]));
  for (const item of incoming) items.set(item.id, item);
  return [...items.values()];
}

export default function useCommunityFeed(address) {
  const [snapshot, setSnapshot] = useState(null);
  const [connection, setConnection] = useState(null);
  const currentAddress = useRef(address);
  const writes = useRef(0);
  currentAddress.current = address;

  useEffect(() => {
    if (!address) return;
    const controller = new AbortController();
    let timer;
    async function refresh() {
      const writesAtStart = writes.current;
      try {
        const data = await fetchCommunity(address, bbox, controller.signal);
        if (controller.signal.aborted) return;
        if (writesAtStart === writes.current) setSnapshot({ address, ...data });
        setConnection({ address, status: 'connected' });
      } catch {
        if (!controller.signal.aborted) setConnection({ address, status: 'unavailable' });
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, refreshInterval);
      }
    }
    refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [address]);

  async function publish(kind, value) {
    if (!address) throw new Error('Community server is not configured');
    const item = await publishCommunityItem(address, kind, value, bbox);
    if (currentAddress.current !== address) return;
    writes.current++;
    setSnapshot(previous => {
      const current = previous?.address === address ? previous : empty;
      const key = kind === 'marker' ? 'markers' : 'reviews';
      return { ...current, address, [key]: mergeItems(current[key], [item]) };
    });
  }

  const data = address && snapshot?.address === address ? snapshot : empty;
  const status = !address ? 'local' : connection?.address === address ? connection.status : 'connecting';
  return { ...data, status, enabled: Boolean(address), publish };
}
