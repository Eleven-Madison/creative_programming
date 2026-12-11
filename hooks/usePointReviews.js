import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const storagePrefix = '@ableway/reviews/v1/';
const empty = [];
export const maxCommentLength = 500;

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

export default function usePointReviews(authorName) {
  const [byPoint, setByPoint] = useState(() => new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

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

  async function post(pointId, draft) {
    const text = draft.trim();
    const author = authorName.trim();
    if (loading || !pointId || !author || !text || text.length > maxCommentLength) {
      throw new Error('Invalid review');
    }
    const createdAt = Date.now();
    const review = { id: createdAt + '-' + Math.random().toString(36).slice(2), pointId, author, text, createdAt };
    await AsyncStorage.setItem(reviewKey(review), JSON.stringify(review));
    setByPoint(previous => {
      const next = new Map(previous);
      next.set(pointId, [review, ...(previous.get(pointId) ?? empty)]);
      return next;
    });
  }

  return { forPoint: pointId => byPoint.get(pointId) ?? empty, post, loading, loadError };
}
