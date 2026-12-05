const colors = {
  background: '#000000',
  surface: '#17191E',
  accentRed: '#C8AD78',
  crimson: '#8D7955',
  highlight: '#E2D1A5',
  rareGold: '#C8AD78',
  electricGreen: '#C8AD78',
  cyberYellow: '#E2D1A5',
  deepNeonPurple: '#8D7955',
  success: '#C8AD78',
  warning: '#C8AD78',
  text: '#F3F1EB',
  mutedText: '#A2A19C',
};

const tokens = {
  colors: {
    bg: '#000000',
    surface: '#17191E',
    textPrimary: '#F3F1EB',
    textSecondary: '#A2A19C',
  },
  radii: {
    card: 18,
  },
  spacing: [4, 8, 12, 16, 20, 24, 28, 32],
};

const themeOptions = {
  palettes: [
    { id: 'rubroNegro', label: 'Champagne', background: '#000000', surface: '#17191E', primary: '#C8AD78', secondary: '#8D7955', accent: '#E2D1A5' },
    { id: 'alviverde', label: 'Oliva', background: '#000000', surface: '#17191E', primary: '#A99B72', secondary: '#756B51', accent: '#D5C9A6' },
    { id: 'alvinegro', label: 'Prata', background: '#000000', surface: '#17191E', primary: '#B6B8BA', secondary: '#777B80', accent: '#E1E2E3' },
    { id: 'celeste', label: 'Aco', background: '#000000', surface: '#17191E', primary: '#AAB3BD', secondary: '#68727D', accent: '#D6DCE2' },
    { id: 'tricolor', label: 'Pewter', background: '#000000', surface: '#17191E', primary: '#B8AD98', secondary: '#776F62', accent: '#DED5C5' },
    { id: 'burntCopper', label: 'Bronze', background: '#000000', surface: '#17191E', primary: '#B99469', secondary: '#795E43', accent: '#DCC29E' },
    { id: 'amethyst', label: 'Fumaca', background: '#000000', surface: '#17191E', primary: '#AFA9A1', secondary: '#716C65', accent: '#D7D2CA' },
    { id: 'champagneGold', label: 'Champagne Gold', background: '#000000', surface: '#17191E', primary: '#C8AD78', secondary: '#8D7955', accent: '#E2D1A5' },
    { id: 'dustyRose', label: 'Areia', background: '#000000', surface: '#17191E', primary: '#B9A990', secondary: '#796D5B', accent: '#DDD0B6' },
    { id: 'sharingan', label: 'Grafite', background: '#000000', surface: '#17191E', primary: '#AEB1B6', secondary: '#727780', accent: '#D9DCE0' },
    { id: 'tealOcean', label: 'Pewter', background: '#000000', surface: '#17191E', primary: '#AEB9B5', secondary: '#6E7975', accent: '#D4DDD9' },
    { id: 'royalSapphire', label: 'Prata fria', background: '#000000', surface: '#17191E', primary: '#ABB4C4', secondary: '#6F7888', accent: '#D7DDE8' },
    { id: 'abacate', label: 'Bronze claro', background: '#000000', surface: '#17191E', primary: '#B5AD8E', secondary: '#756E56', accent: '#DCD4B7' },
    { id: 'manga', label: 'Ouro fosco', background: '#000000', surface: '#17191E', primary: '#C2A36C', secondary: '#806A47', accent: '#E0C89B' },
    { id: 'rosas', label: 'Linho', background: '#000000', surface: '#17191E', primary: '#B7AFA5', secondary: '#777169', accent: '#D9D3CA' },
    { id: 'hibisco', label: 'Palladium', background: '#000000', surface: '#17191E', primary: '#B7B7B4', secondary: '#777875', accent: '#DEDEDA' },
  ],
  headerStyles: [
    { id: 'classic', label: 'Classic' },
    { id: 'centered', label: 'Centered' },
    { id: 'sticky', label: 'Sticky' },
    { id: 'transparent', label: 'Transparent' },
    { id: 'gradient', label: 'Gradient' },
    { id: 'megaMenu', label: 'Mega Menu' },
    { id: 'search', label: 'Search' },
    { id: 'minimal', label: 'Minimal' },
    { id: 'mobile', label: 'Mobile' },
    { id: 'split', label: 'Split' },
    { id: 'editorial', label: 'Editorial' },
    { id: 'compact', label: 'Compact' },
    { id: 'floating', label: 'Floating' },
    { id: 'glass', label: 'Glass' },
    { id: 'immersive', label: 'Immersive' },
  ],
  sideNavStyles: [
    { id: 'overlay', label: 'Overlay' },
    { id: 'push', label: 'Push' },
    { id: 'reveal', label: 'Reveal' },
    { id: 'iconRail', label: 'Icon rail' },
    { id: 'expanding', label: 'Expanding' },
    { id: 'accordion', label: 'Accordion' },
    { id: 'twoLevel', label: 'Two-level' },
    { id: 'floating', label: 'Floating' },
  ],
  bubbleColors: [
    { id: 'paletteAccent', label: 'Champagne', color: colors.accentRed, textColor: '#000000' },
    { id: 'cyberYellow', label: 'Ouro claro', color: colors.highlight, textColor: '#000000' },
    { id: 'electricGreen', label: 'Prata', color: '#B6B8BA', textColor: '#000000' },
    { id: 'deepNeonPurple', label: 'Chumbo', color: '#41454C', textColor: '#FFFFFF' },
  ],
  wallpapers: [
    { id: 'oled', label: 'OLED Black', background: '#000000', surface: '#17191E' },
    { id: 'softLight', label: 'OLED Black', background: '#000000', surface: '#17191E' },
    { id: 'deepSpace', label: 'Chumbo', background: '#000000', surface: '#1B1D22' },
    { id: 'gridNight', label: 'Grafite', background: '#000000', surface: '#202227' },
  ],
  neonIntensities: [
    { id: 'elegant', label: 'Elegant OLED', glowOpacity: 0.2, glowRadius: 3 },
    { id: 'balanced', label: 'Balanced', glowOpacity: 0.55, glowRadius: 8 },
    { id: 'vivid', label: 'Vivid', glowOpacity: 1, glowRadius: 15 },
  ],
  typography: [
    { id: 'spaceGrotesk', label: 'Space Grotesk' },
    { id: 'orbitron', label: 'Orbitron' },
    { id: 'jetBrainsMono', label: 'JetBrains Mono' },
  ],
};

const wallpaperScopes = [
  { id: 'chats', label: 'CHATS' },
  { id: 'chatDetail', label: 'CHAT DETAIL' },
  { id: 'feed', label: 'FEED' },
  { id: 'reels', label: 'REELS' },
  { id: 'profile', label: 'PROFILE' },
];

const defaultThemePreferences = {
  paletteId: 'champagneGold',
  headerStyle: 'classic',
  sideNavStyle: 'floating',
  bubbleColor: 'paletteAccent',
  customBubbleColor: null,
  wallpaper: 'oled',
  screenWallpapers: Object.fromEntries(wallpaperScopes.map(({ id }) => [id, 'global'])),
  neonIntensity: 'elegant',
  typography: 'spaceGrotesk',
  ghostMode: false,
  antiDelete: false,
};

const fontFamilies = {
  spaceGrotesk: {
    body: 'SpaceGrotesk_400Regular',
    bodyMedium: 'SpaceGrotesk_500Medium',
    bodyBold: 'SpaceGrotesk_700Bold',
    display: 'SpaceGrotesk_700Bold',
  },
  orbitron: {
    body: 'Orbitron_400Regular',
    bodyMedium: 'Orbitron_500Medium',
    bodyBold: 'Orbitron_700Bold',
    display: 'Orbitron_700Bold',
  },
  jetBrainsMono: {
    body: 'JetBrainsMono_400Regular',
    bodyMedium: 'JetBrainsMono_500Medium',
    bodyBold: 'JetBrainsMono_700Bold',
    display: 'JetBrainsMono_700Bold',
  },
};

function normalizeHexColor(value) {
  if (typeof value !== 'string' || !/^#?[0-9a-fA-F]{6}$/.test(value)) {
    throw new Error('Custom bubble color must be a 6-digit HEX value');
  }

  return `#${value.replace('#', '').toUpperCase()}`;
}

function getReadableTextColor(hex) {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map(offset => parseInt(value.slice(offset, offset + 2), 16) / 255);
  const [red, green, blue] = channels.map(channel => (
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ));
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const whiteContrast = 1.05 / (luminance + 0.05);
  const darkContrast = (luminance + 0.05) / 0.005;
  return darkContrast > whiteContrast ? '#111116' : '#FFFFFF';
}

function findOption(options, id) {
  return options.find(option => option.id === id);
}

function getHeaderPresentation(styleId, themeColors) {
  const styles = {
    classic: {},
    centered: { justifyContent: 'center' },
    sticky: { zIndex: 2, elevation: 3 },
    transparent: { backgroundColor: 'transparent', borderBottomWidth: 0 },
    gradient: { backgroundColor: `${themeColors.crimson}22` },
    megaMenu: { paddingBottom: 12, borderBottomWidth: 1 },
    search: { borderWidth: 1, borderColor: themeColors.panelBorder, borderRadius: 12, padding: 10 },
    minimal: { paddingHorizontal: 4, paddingVertical: 2 },
    mobile: { borderBottomWidth: 1, borderBottomColor: themeColors.panelBorder },
    split: { justifyContent: 'space-between' },
    editorial: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: themeColors.panelBorder },
    compact: { paddingVertical: 2 },
    floating: { marginHorizontal: 8, padding: 10, borderWidth: 1, borderColor: themeColors.panelBorder, borderRadius: 14 },
    glass: { backgroundColor: `${themeColors.surface}CC`, borderWidth: 1, borderColor: themeColors.panelBorder, borderRadius: 20, padding: 9 },
    immersive: { paddingTop: 16, paddingBottom: 12, backgroundColor: `${themeColors.crimson}18` },
  };
  return styles[styleId] || styles.classic;
}

function normalizeThemePreferences(preferences = {}) {
  if (preferences === null || typeof preferences !== 'object' || Array.isArray(preferences)) {
    throw new TypeError('Theme preferences must be an object');
  }

  const normalized = { ...defaultThemePreferences, ...preferences };
  if (normalized.paletteId === 'cyberLime') {
    normalized.paletteId = 'sharingan';
  }
  const validKeys = Object.keys(defaultThemePreferences);
  const unsupportedKeys = Object.keys(preferences).filter(key => !validKeys.includes(key));
  if (unsupportedKeys.length > 0) {
    throw new Error(`Unsupported theme preference: ${unsupportedKeys.join(', ')}`);
  }

  const validOptions = [
    ['paletteId', themeOptions.palettes],
    ['headerStyle', themeOptions.headerStyles],
    ['sideNavStyle', themeOptions.sideNavStyles],
    ['bubbleColor', themeOptions.bubbleColors],
    ['wallpaper', themeOptions.wallpapers],
    ['neonIntensity', themeOptions.neonIntensities],
    ['typography', themeOptions.typography],
  ];

  for (const [key, options] of validOptions) {
    if (!findOption(options, normalized[key])) {
      throw new Error(`Unsupported ${key} theme preference: ${normalized[key]}`);
    }
  }

  if (normalized.customBubbleColor !== null) {
    normalized.customBubbleColor = normalizeHexColor(normalized.customBubbleColor);
  }
  if (
    normalized.screenWallpapers === null ||
    typeof normalized.screenWallpapers !== 'object' ||
    Array.isArray(normalized.screenWallpapers)
  ) {
    throw new TypeError('screenWallpapers must be an object');
  }
  const screenWallpapers = { ...defaultThemePreferences.screenWallpapers };
  for (const [screen, wallpaperId] of Object.entries(normalized.screenWallpapers)) {
    if (!wallpaperScopes.some(scope => scope.id === screen)) {
      throw new Error(`Unsupported wallpaper screen: ${screen}`);
    }
    if (wallpaperId !== 'global' && !findOption(themeOptions.wallpapers, wallpaperId)) {
      throw new Error(`Unsupported wallpaper for ${screen}: ${wallpaperId}`);
    }
    screenWallpapers[screen] = wallpaperId;
  }
  for (const key of ['ghostMode', 'antiDelete']) {
    if (typeof normalized[key] !== 'boolean') {
      throw new Error(`${key} must be a boolean`);
    }
  }

  return {
    paletteId: normalized.paletteId,
    headerStyle: normalized.headerStyle,
    sideNavStyle: normalized.sideNavStyle,
    bubbleColor: normalized.bubbleColor,
    customBubbleColor: normalized.customBubbleColor,
    wallpaper: normalized.wallpaper,
    screenWallpapers,
    neonIntensity: normalized.neonIntensity,
    typography: normalized.typography,
    ghostMode: normalized.ghostMode,
    antiDelete: normalized.antiDelete,
  };
}

function createM7Theme(preferences = defaultThemePreferences, screenScope) {
  const normalizedPreferences = normalizeThemePreferences(preferences);
  const palette = findOption(themeOptions.palettes, normalizedPreferences.paletteId);
  const bubble = findOption(themeOptions.bubbleColors, normalizedPreferences.bubbleColor);
  const bubbleColor = normalizedPreferences.customBubbleColor ||
    (normalizedPreferences.bubbleColor === 'paletteAccent' ? palette.primary : bubble.color);
  const screenWallpaper = screenScope
    ? normalizedPreferences.screenWallpapers[screenScope]
    : 'global';
  const wallpaperId = screenWallpaper && screenWallpaper !== 'global'
    ? screenWallpaper
    : normalizedPreferences.wallpaper;
  const wallpaper = findOption(themeOptions.wallpapers, wallpaperId);
  const intensity = findOption(themeOptions.neonIntensities, normalizedPreferences.neonIntensity);
  const isLight = false;
  const background = wallpaper.background;
  const surface = wallpaper.surface;
  const textColor = isLight ? '#202633' : '#F1F3F6';
  const mutedTextColor = isLight ? '#707989' : '#A6AFBD';

  return {
    tokens: {
      ...tokens,
      colors: {
        ...tokens.colors,
        bg: background,
        surface,
        textPrimary: textColor,
        textSecondary: mutedTextColor,
      },
    },
    colors: {
      ...colors,
      background,
      surface,
      accentRed: palette.primary,
      crimson: palette.secondary,
      highlight: palette.accent,
      rareGold: colors.rareGold,
      electricGreen: colors.electricGreen,
      success: colors.success,
      warning: colors.warning,
      deepNeonPurple: palette.secondary,
      cyberYellow: palette.accent,
      text: textColor,
      mutedText: mutedTextColor,
      panelBorder: '#37342E',
      chatBubble: bubbleColor,
      chatBubbleText: normalizedPreferences.customBubbleColor
        ? getReadableTextColor(bubbleColor)
        : normalizedPreferences.bubbleColor === 'paletteAccent'
          ? getReadableTextColor(bubbleColor)
          : bubble.textColor,
    },
    fonts: {
      ...fontFamilies[normalizedPreferences.typography],
      families: {
        spaceGrotesk: 'Space Grotesk',
        orbitron: 'Orbitron',
        jetBrainsMono: 'JetBrains Mono',
      },
    },
    effects: {
      neonIntensity: intensity.glowOpacity,
      glowRadius: intensity.glowRadius,
    },
    isLight,
    preferences: normalizedPreferences,
  };
}

const m7Theme = createM7Theme();

export {
  colors,
  createM7Theme,
  defaultThemePreferences,
  fontFamilies,
  getHeaderPresentation,
  normalizeThemePreferences,
  normalizeHexColor,
  themeOptions,
  wallpaperScopes,
};
export default m7Theme;
