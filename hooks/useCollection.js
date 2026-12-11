import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useReducer, useRef, useState } from 'react';
import { campusPoints } from '../data/campus-points';
import { mockCollection } from '../data/mockCollection';
import {
  buildCollectionItems, collectionDate, collectionReducer, initialCollectionEntries,
  readCollectionEntries, serializeCollection,
} from '../services/collectionState.mjs';

const storageKey = '@ableway/collection/v2';
const legacyStorageKey = '@ableway/demo-collection/v1';
const knownIds = new Set(campusPoints.map(({ id }) => id));

export default function useCollection(points = campusPoints) {
  const [{ entries, undoEntries }, dispatch] = useReducer(collectionReducer, null, () => ({
    entries: initialCollectionEntries(mockCollection), undoEntries: null,
  }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const readyToSave = useRef(false);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const saved = await AsyncStorage.getItem(storageKey);
        const legacy = saved === null ? await AsyncStorage.getItem(legacyStorageKey) : null;
        if (!active) return;
        dispatch({ type: 'load', entries: readCollectionEntries(saved, legacy, mockCollection, knownIds) });
        readyToSave.current = true;
      } catch {
        if (active) setError('Saved changes could not be loaded. Changes will last for this session.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loading || !readyToSave.current) return;
    let active = true;
    // Keep writes ordered, including rapid save/remove actions and Undo.
    // Leave legacy data intact; successful v2 saves take priority on the next load.
    writes.current = writes.current
      .catch(() => {})
      .then(() => AsyncStorage.setItem(storageKey, serializeCollection(entries)));
    writes.current.then(
      () => { if (active) setError(''); },
      () => { if (active) setError('Changes could not be saved. They will last for this session.'); },
    );
    return () => { active = false; };
  }, [entries, loading]);

  function removeItems(ids) {
    if (!loading) dispatch({ type: 'remove', ids });
  }

  function toggleItem(barrier) {
    if (loading || !knownIds.has(barrier?.id)) return;
    dispatch({ type: 'toggle', pointId: barrier.id, savedAt: collectionDate() });
  }

  return {
    items: loading ? [] : buildCollectionItems(entries, points, mockCollection),
    loading,
    error,
    removeItems,
    undoRemoval: () => dispatch({ type: 'undo' }),
    canUndo: undoEntries !== null,
    isSaved: pointId => entries.some(entry => entry.pointId === pointId),
    toggleItem,
  };
}
