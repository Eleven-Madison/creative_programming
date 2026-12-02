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
  markerAreaMinHeight: 120,
  markerCalloutWidth: 132,
  sheetHandleWidth: 44,
  sheetHandleHeight: 5,
  photoAspectRatio: 4 / 3,
};

export const floatingShadow = {
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 3,
};
