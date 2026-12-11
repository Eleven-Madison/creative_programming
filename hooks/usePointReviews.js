import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { maxCommentLength } from '../services/communityData.mjs';

const storagePrefix = '@ableway/reviews/v1/';
const empty = [];

function reviewKey({ pointId, id }) {
  return storagePrefix + encodeURIComponent(pointId) + '/' + id;
}

function readReview(key, value) {
  try {
    const review = JSON.parse(value);
    if (typeof review?.pointId === 'string' && typeof review.id === 'string'
      && typeof review.author === 'string' && review.author.trim()
      && typeof review.text === 'string' && review.text.trim() && review.text.length <= maxCommentLength
      && Number.isFinite(review.createdAt) && Number.isFinite(new Date(review.createdAt).getTime())
      && reviewKey(review) === key) return review;
  } catch {
    // Other comments can still load if a record is damaged.
  }
  return null;
}

export default function usePointReviews(authorName, community, campusPoints) {
  const [byPoint, setByPoint] = useState(() => new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const sharedPointIds = useMemo(() => new Set([
    ...campusPoints.map(point => point.id),
    ...community.markers.map(point => point.id),
  ]), [campusPoints, community.markers]);
  const visibleReviews = useMemo(() => {
    const shared = new Map();
    for (const review of community.reviews) {
      if (!shared.has(review.pointId)) {
        shared.set(review.pointId, new Map((byPoint.get(review.pointId) ?? empty).map(entry => [entry.id, entry])));
      }
      shared.get(review.pointId).set(review.id, review);
    }
    const grouped = new Map(byPoint);
    for (const [pointId, entries] of shared) {
      grouped.set(pointId, [...entries.values()].sort((a, b) => b.createdAt - a.createdAt));
    }
    return grouped;
  }, [byPoint, community.reviews]);

  function canShare(pointId) {
    return community.enabled && sharedPointIds.has(pointId);
  }

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(storagePrefix));
        const records = keys.length ? await AsyncStorage.multiGet(keys) : [];
        const reviews = records.map(([key, value]) => readReview(key, value)).filter(Boolean);
        reviews.sort((a, b) => b.createdAt - a.createdAt);
        const grouped = new Map();
        for (const review of reviews) {
          if (!grouped.has(review.pointId)) grouped.set(review.pointId, []);
          grouped.get(review.pointId).push(review);
        }
        if (active) setByPoint(grouped);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    restore();
    return () => { active = false; };
  }, []);

  async function post(pointId, draft, { id, createdAt }) {
    const text = draft.trim();
    const author = authorName.trim();
    if (loading || !pointId || !author || !text || text.length > maxCommentLength) {
      throw new Error('Invalid review');
    }
    const review = { id, pointId, author, text, createdAt };
    if (canShare(pointId)) {
      await community.publish('review', review);
      return;
    }
    await AsyncStorage.setItem(reviewKey(review), JSON.stringify(review));
    setByPoint(previous => {
      const next = new Map(previous);
      next.set(pointId, [review, ...(previous.get(pointId) ?? empty).filter(entry => entry.id !== id)]);
      return next;
    });
  }

  return { forPoint: pointId => visibleReviews.get(pointId) ?? empty, canShare, post, loading, loadError };
}
