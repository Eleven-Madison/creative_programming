import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, BackHandler, FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CollectionItem from '../components/CollectionItem';
import { filterCollection } from '../services/collectionFilter.mjs';
import {
  CollectionBackIcon, CollectionFilter, CollectionIconButton,
  CollectionMenu, CollectionMoreIcon, CollectionSelectIcon,
} from '../components/CollectionControls';
import { collectionTheme, colors, floatingShadow, radii, sizes, spacing, typography } from '../theme';

const searchIcon = require('../assets/SearchButton.png');
const editIcon = require('../assets/Edit.png');
const timeFilters = [
  { key: 'all', label: 'All Time' },
  { key: 'week', label: 'Last 7 days', days: 7 },
  { key: 'month', label: 'Last 30 days', days: 30 },
];
const typeFilters = [
  { key: 'all', label: 'All Type' },
  { key: 'barrier', label: 'Barriers' },
  { key: 'accessible_entrance', label: 'Accessible entrances' },
  { key: 'closed_entrance', label: 'Closed entrances' },
];

export default function CollectionScreen({
  items, loading = false, error, onRemove, onUndo, canUndo, onOpenItem, onBack,
}) {
  const [time, setTime] = useState(timeFilters[0]);
  const [type, setType] = useState(typeFilters[0]);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [menu, setMenu] = useState(null);
  const queryText = query.trim().toLocaleLowerCase();
  const visibleItems = filterCollection(items, { days: time.days, type: type.key, query });
  const visibleSelected = visibleItems.filter(item => selectedIds.includes(item.id)).map(item => item.id);
  const allSelected = visibleItems.length > 0 && visibleSelected.length === visibleItems.length;

  function closeSearch() {
    Keyboard.dismiss();
    setSearching(false);
    setQuery('');
    setSelectedIds([]);
  }

  const dismissLocalState = useCallback(() => {
    if (menu) {
      setMenu(null);
    } else if (searching) {
      Keyboard.dismiss();
      setSearching(false);
      setQuery('');
      setSelectedIds([]);
    } else if (selecting) {
      setSelecting(false);
      setSelectedIds([]);
    } else {
      return false;
    }
    return true;
  }, [menu, searching, selecting]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', dismissLocalState);
    return () => subscription.remove();
  }, [dismissLocalState]));

  function openMenu(value) {
    Keyboard.dismiss();
    setMenu(value);
  }

  function toggleSelection(id) {
    setSelectedIds(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  }

  function startSelection(item) {
    setMenu(null);
    setSelecting(true);
    setSelectedIds(item ? [item.id] : []);
  }

  function remove(ids) {
    if (!ids.length) return;
    setMenu(null);
    onRemove(ids);
    setSelectedIds([]);
  }

  function chooseFilter(setter, value) {
    setter(value);
    setSelectedIds([]);
    setMenu(null);
  }

  let menuTitle = 'Collection';
  let menuOptions = [{ key: 'select', label: 'Select items', onPress: () => startSelection() }];
  if (menu?.kind === 'time') {
    menuTitle = 'Saved date';
    menuOptions = timeFilters.map(value => ({ ...value, checked: value.key === time.key, onPress: () => chooseFilter(setTime, value) }));
  } else if (menu?.kind === 'type') {
    menuTitle = 'Place type';
    menuOptions = typeFilters.map(value => ({ ...value, checked: value.key === type.key, onPress: () => chooseFilter(setType, value) }));
  } else if (menu?.item) {
    const item = menu.item;
    menuTitle = item.name;
    menuOptions = [
      { key: 'view', label: 'View details', onPress: () => { setMenu(null); onOpenItem(item); } },
      {
        key: 'select',
        label: selecting && selectedIds.includes(item.id) ? 'Deselect item' : 'Select item',
        onPress: () => {
          if (selecting) { toggleSelection(item.id); setMenu(null); }
          else startSelection(item);
        },
      },
      { key: 'remove', label: 'Delete from collection', destructive: true, onPress: () => remove([item.id]) },
    ];
  }

  const hasFilters = Boolean(queryText) || time.key !== 'all' || type.key !== 'all';
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.page}>
        <View style={styles.header}>
          <CollectionIconButton label="Back" onPress={() => { if (!dismissLocalState()) onBack(); }}>
            <CollectionBackIcon />
          </CollectionIconButton>
          <Text accessibilityRole="header" style={collectionTheme.typography.title}>Collection</Text>
        </View>
        <View style={styles.card}>
          <View style={styles.filters}>
            <CollectionFilter label={time.label} expanded={menu?.kind === 'time'} onPress={() => openMenu({ kind: 'time' })} />
            <CollectionFilter label={type.label} expanded={menu?.kind === 'type'} onPress={() => openMenu({ kind: 'type' })} />
            <CollectionIconButton label={searching ? 'Close collection search' : 'Search collection'} source={searchIcon} expanded={searching} onPress={() => {
              if (searching) closeSearch();
              else setSearching(true);
            }} />
            <CollectionIconButton label={selecting ? 'Done selecting' : 'Collection options'} source={selecting ? editIcon : undefined} onPress={() => {
              if (selecting) { setSelecting(false); setSelectedIds([]); }
              else openMenu({ kind: 'collection' });
            }}>
              <CollectionMoreIcon />
            </CollectionIconButton>
          </View>
          {searching && (
            <View style={styles.searchRow}>
              <TextInput
                autoFocus
                accessibilityLabel="Search saved places"
                placeholder="Search saved places"
                placeholderTextColor={collectionTheme.colors.muted}
                value={query}
                onChangeText={value => { setQuery(value); setSelectedIds([]); }}
                returnKeyType="search"
                onSubmitEditing={Keyboard.dismiss}
                style={styles.searchInput}
              />
              <Pressable accessibilityRole="button" onPress={closeSearch} style={styles.cancelSearch}>
                <Text style={typography.button}>Cancel</Text>
              </Pressable>
            </View>
          )}
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <FlatList
            data={loading ? [] : visibleItems}
            keyExtractor={item => item.id}
            extraData={{ selecting, selectedIds }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <CollectionItem
                item={item}
                selecting={selecting}
                selected={selectedIds.includes(item.id)}
                onPress={() => onOpenItem(item)}
                onSelect={() => toggleSelection(item.id)}
                onMore={() => openMenu({ kind: 'item', item })}
              />
            )}
            ListEmptyComponent={(
              <View style={styles.empty}>
                {loading ? <ActivityIndicator accessibilityLabel="Loading collection" color={colors.text} /> : (
                  <>
                    <Text style={typography.sectionTitle}>{hasFilters ? 'No matching places' : 'No saved places'}</Text>
                    <Text style={styles.emptyText}>{hasFilters ? 'Try another search or filter.' : 'Your saved places will appear here.'}</Text>
                  </>
                )}
              </View>
            )}
          />
        </View>
        {canUndo && (
          <View accessibilityLiveRegion="polite" style={styles.undoBar}>
            <Text style={typography.caption}>Removed from collection</Text>
            <Pressable accessibilityRole="button" onPress={onUndo} style={styles.undoButton}>
              <Text style={typography.button}>Undo</Text>
            </Pressable>
          </View>
        )}
        {selecting && (
          <View style={styles.bottomBar}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="Select all visible places"
              accessibilityState={{ checked: allSelected, disabled: !visibleItems.length }}
              disabled={!visibleItems.length}
              onPress={() => setSelectedIds(allSelected ? [] : visibleItems.map(item => item.id))}
              style={styles.selectAll}
            >
              <CollectionSelectIcon checked={allSelected} />
              <Text style={collectionTheme.typography.action}>Select All</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={visibleSelected.length ? `Delete ${visibleSelected.length} selected ${visibleSelected.length === 1 ? 'place' : 'places'}` : 'Delete selected places'}
              accessibilityState={{ disabled: !visibleSelected.length }}
              disabled={!visibleSelected.length}
              onPress={() => remove(visibleSelected)}
              style={[styles.deleteButton, !visibleSelected.length && styles.disabled]}
            >
              <Text style={collectionTheme.typography.action}>Delete</Text>
            </Pressable>
          </View>
        )}
      </View>
      <CollectionMenu title={menuTitle} options={menuOptions} visible={Boolean(menu)} onClose={() => setMenu(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: collectionTheme.colors.background },
  page: { flex: 1, width: '100%', maxWidth: sizes.controlsMaxWidth, alignSelf: 'center' },
  header: { minHeight: collectionTheme.sizes.header, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
  card: { ...floatingShadow, flex: 1, backgroundColor: colors.surface, borderRadius: radii.control, marginHorizontal: spacing.md, overflow: 'hidden' },
  filters: { minHeight: collectionTheme.sizes.filterBar, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: collectionTheme.colors.separator },
  list: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.lg, borderBottomWidth: 1, borderBottomColor: collectionTheme.colors.separator },
  searchInput: { ...typography.body, flex: 1, minWidth: 0, minHeight: sizes.touchTarget },
  cancelSearch: { minHeight: sizes.touchTarget, paddingHorizontal: spacing.md, justifyContent: 'center' },
  empty: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  emptyText: { ...typography.caption, textAlign: 'center' },
  error: { ...typography.caption, color: collectionTheme.colors.destructive, padding: spacing.md },
  bottomBar: { minHeight: collectionTheme.sizes.bottomBar, backgroundColor: colors.surface, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, borderTopWidth: 1, borderTopColor: collectionTheme.colors.separator },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: sizes.touchTarget, paddingRight: spacing.md },
  deleteButton: { minHeight: sizes.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.md },
  disabled: { opacity: 0.4 },
  undoBar: { minHeight: 44, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl },
  undoButton: { minHeight: sizes.touchTarget, paddingHorizontal: spacing.sm, justifyContent: 'center' },
});
