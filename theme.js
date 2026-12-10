export const colors = {
  mapBackground: '#E9EDF3',
  routeBackground: '#F3F3F3',
  surface: '#FFFFFF',
  text: '#080808',
  placeholder: '#5D6570',
  divider: '#B9BDC3',
  selected: '#F0F0F0',
  photoPlaceholder: '#ECECEC',
  sheetHandle: '#D3D5D8',
  barrierBadge: '#E4EDC9',
  accent: '#DCFC88',
  routeAction: '#D4E6A4',
  routeSelectedBorder: '#799A48',
  routeStart: '#008A32',
  routeEnd: '#D21C23',
  navigationPanel: '#3D3D3D',
  navigationText: '#FFFFFF',
  navigationEndAction: '#EC9E9D',
  settingsBackground: '#F3FAF8',
  settingsTrack: '#111111',
  settingsSelection: '#E5F1C8',
  markerContrast: '#142F68',
  selectedMarkerContrast: '#74175D',
  shadow: '#354052',
};

export const typography = {
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: colors.text },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 22, color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, color: colors.placeholder },
  button: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.text },
  navigationInstruction: { fontSize: 22, lineHeight: 29, fontWeight: '700', color: colors.navigationText },
  navigationNext: { fontSize: 17, lineHeight: 24, color: colors.navigationText },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const radii = { photo: 6, control: 10, navigationPanel: 14, sheet: 20, pill: 999 };

export const sizes = {
  touchTarget: 44,
  searchHeight: 52,
  searchIcon: 24,
  modeIcon: 28,
  profileIcon: 26,
  bottomControl: 64,
  compactModeIcon: 20,
  endpointDot: 8,
  userLocationMarker: 36,
  mapToolbarCollapsed: 56,
  mapToolbarButton: 44,
  mapToolbarIcon: 40,
  mapToolbarGap: 6,
  mapControlButton: 44,
  routeMapMinHeight: 230,
  routeMapHeightRatio: 0.61,
  routeCardMinHeight: 64,
  navigationBadge: 56,
  navigationIcon: 36,
  navigationActionHeight: 48,
  controlsMaxWidth: 480,
  barrierIcon: 22,
  barrierBadge: 38,
  barrierPinWidth: 28,
  barrierPinHeight: 40,
  selectedPinWidth: 35,
  selectedPinHeight: 50,
  largeBarrierPinWidth: 35,
  largeBarrierPinHeight: 50,
  largeSelectedPinWidth: 42,
  largeSelectedPinHeight: 60,
  settingsAvatar: 56,
  markerAreaMinHeight: 120,
  markerCalloutWidth: 132,
  sheetHandleWidth: 44,
  sheetHandleHeight: 5,
  sheetDismissDistance: 72,
  sheetFlickDistance: 24,
  photoAspectRatio: 4 / 3,
  photoGalleryWidth: 208,
};

export const floatingShadow = {
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 3,
};

export const motion = {
  entranceDuration: 240,
  entranceDistance: 18,
  exitDuration: 180,
  sheetSpring: { stiffness: 250, damping: 28, mass: 1 },
  sheetFlickWindow: 100,
  sheetFlickVelocity: 0.65,
  screenDuration: 260,
  pressDuration: 130,
  pressedScale: 0.98,
};

// Collection screen tokens stay separate from the map controls.
export const collectionTheme = {
  colors: {
    background: '#F8F9F6',
    muted: '#929292',
    separator: '#EDEDED',
    thumbnail: '#D9D9D9',
    selection: '#AEFF00',
    overlay: 'rgba(0, 0, 0, 0.16)',
    destructive: '#A63636',
  },
  typography: {
    title: { fontSize: 30, lineHeight: 38, fontWeight: '500', color: colors.text },
    name: { fontSize: 16, lineHeight: 22, fontWeight: '500', color: colors.text },
    detail: { fontSize: 13, lineHeight: 19, color: '#929292' },
    filter: { fontSize: 15, lineHeight: 21, color: colors.text },
    action: { fontSize: 17, lineHeight: 24, color: colors.text },
  },
  sizes: {
    header: 82,
    thumbnail: 70,
    row: 100,
    selection: 14,
    filterBar: 44,
    bottomBar: 64,
  },
};

export const barrierDetailsTheme = {
  typography: {
    title: { fontSize: 24, lineHeight: 30, fontWeight: '500', color: colors.text },
    description: { fontSize: 17, lineHeight: 24, color: colors.text },
  },
  sizes: {
    badge: 36,
    bookmarkWidth: 18,
    bookmarkHeight: 24,
    sheetMaxHeight: '60%',
  },
};

export const collectionDetailTheme = {
  colors: { action: '#D1F16A' },
  typography: {
    title: { fontSize: 28, lineHeight: 35, fontWeight: '500', color: colors.text },
    name: { fontSize: 23, lineHeight: 30, fontWeight: '500', color: colors.text },
    body: { fontSize: 16, lineHeight: 24, color: colors.text },
    action: { fontSize: 20, lineHeight: 26, color: colors.text },
  },
  sizes: { bottomBar: 64 },
};

export const markLocationTheme = {
  action: '#D1F16A',
};
