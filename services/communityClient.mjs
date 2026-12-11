import { communityLimits, normalizeCommunityItem } from './communityData.mjs';

async function request(address, options) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (options.signal?.aborted) abort();
  options.signal?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, 7000);
  try {
    const response = await fetch(address + '/ableway/community', { ...options, signal: controller.signal });
    if (!response.ok) throw new Error('Community server returned HTTP ' + response.status);
    const data = await response.json();
    if (data?.schemaVersion !== 1) throw new Error('Invalid community response');
    return data;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }
}

export async function fetchCommunity(address, bounds, signal) {
  const data = await request(address, { signal });
  if (!Array.isArray(data.markers) || data.markers.length > communityLimits.markers ||
      !Array.isArray(data.reviews) || data.reviews.length > communityLimits.reviews) {
    throw new Error('Invalid community data');
  }
  return {
    markers: data.markers.map(item => normalizeCommunityItem('marker', item, bounds)).filter(Boolean),
    reviews: data.reviews.map(item => normalizeCommunityItem('review', item, bounds)).filter(Boolean),
  };
}

export async function publishCommunityItem(address, kind, value, bounds) {
  const item = normalizeCommunityItem(kind, value, bounds);
  if (!item) throw new Error('Invalid community item');
  const data = await request(address, {
    method: 'POST',
    // Keep this a simple cross-origin request for the local Node-RED web preview.
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify({ kind, item }),
  });
  const saved = normalizeCommunityItem(kind, data.item, bounds);
  if (!saved || saved.id !== item.id) throw new Error('Unexpected shared item');
  return saved;
}
