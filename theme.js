export const colors = {
  mapBackground: '#E9EDF3',
  surface: '#FFFFFF',
  text: '#080808',
  placeholder: '#5D6570',
  divider: '#B9BDC3',
  selected: '#F0F0F0',
  accent: '#DCFC88',
  shadow: '#354052',
};

export const typography = {
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 22, color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, color: colors.placeholder },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const radii = { control: 10, pill: 999 };

export const sizes = {
  touchTarget: 44,
  searchHeight: 52,
  searchIcon: 24,
  modeIcon: 28,
  profileIcon: 26,
  bottomControl: 64,
  controlsMaxWidth: 480,
};

export const floatingShadow = {
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 3,
};
