const colors = {
  background: '#0A0B0F',
  surface: '#15171E',
  accentRed: '#FF3B5C',
  crimson: '#8E243B',
  highlight: '#FF8093',
  rareGold: '#D6AD55',
  electricGreen: '#4BD6A0',
  cyberYellow: '#FFC15A',
  deepNeonPurple: '#8E243B',
  success: '#4BD6A0',
  warning: '#FFC15A',
  text: '#FFFFFF',
  mutedText: '#A6A3B2',
};

const tokens = {
  colors: {
    bg: '#0A0B0F',
    surface: '#15171ECC',
    textPrimary: '#F4F4F6',
    textSecondary: '#A1A1AA',
  },
  radii: {
    card: 26,
  },
  spacing: [4, 8, 12, 16, 20, 24, 28, 32],
};

const themeOptions = {
  palettes: [
    { id: 'rubroNegro', label: 'Rubro-Negro', background: '#0A0B0F', surface: '#15171E', primary: '#FF3B5C', secondary: '#8E243B', accent: '#FF8093' },
    { id: 'alviverde', label: 'Alviverde', background: '#09120E', surface: '#14231A', primary: '#62B87A', secondary: '#34744A', accent: '#B8E5C3' },
    { id: 'alvinegro', label: 'Alvinegro', background: '#0D1118', surface: '#1A202B', primary: '#AEB9C8', secondary: '#536071', accent: '#E1E7EF' },
    { id: 'celeste', label: 'Celeste', background: '#08131D', surface: '#112333', primary: '#57B9E8', secondary: '#36789E', accent: '#B4E6FA' },
    { id: 'tricolor', label: 'Tricolor', background: '#10101A', surface: '#1D1C2A', primary: '#DF6378', secondary: '#596BA0', accent: '#C6D4F5' },
    { id: 'burntCopper', label: 'Burnt Copper', background: '#100B0A', surface: '#211512', primary: '#D8794E', secondary: '#8E4B37', accent: '#F3B183' },
    { id: 'amethyst', label: 'Amethyst', background: '#0D0914', surface: '#1A1224', primary: '#B38AE8', secondary: '#70519C', accent: '#E4C4FF' },
    { id: 'champagneGold', label: 'Champagne Gold', background: '#100E0A', surface: '#201B12', primary: '#D6B66C', secondary: '#8C7447', accent: '#F5E0A4' },
    { id: 'dustyRose', label: 'Dusty Rose', background: '#120B0E', surface: '#23151A', primary: '#D8899D', secondary: '#895363', accent: '#F2BEC9' },
    { id: 'sharingan', label: 'Scarlet', background: '#0A0B0F', surface: '#15171E', primary: '#FF3B5C', secondary: '#8E243B', accent: '#FF8093' },
    { id: 'tealOcean', label: 'Teal Ocean', background: '#071011', surface: '#102021', primary: '#45C6B3', secondary: '#286E6B', accent: '#9AE9D9' },
    { id: 'royalSapphire', label: 'Royal Sapphire', background: '#080C15', surface: '#111A2A', primary: '#6E9FF2', secondary: '#3F5D99', accent: '#B8D3FF' },
    { id: 'abacate', label: 'Abacate', background: '#0B1009', surface: '#172016', primary: '#8EBB54', secondary: '#526F3D', accent: '#C6E58C' },
    { id: 'manga', label: 'Manga', background: '#120B08', surface: '#24170F', primary: '#F09A35', secondary: '#985426', accent: '#FFD18A' },
    { id: 'rosas', label: 'Rosas', background: '#120A11', surface: '#241322', primary: '#E27CBC', secondary: '#8D4E7A', accent: '#F4B6DC' },
    { id: 'hibisco', label: 'Hibisco', background: '#12090D', surface: '#25121A', primary: '#F05D83', secondary: '#963A5A', accent: '#FFA4B8' },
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
    { id: 'paletteAccent', label: 'Palette accent', color: colors.accentRed, textColor: '#FFFFFF' },
    { id: 'cyberYellow', label: 'Cherry highlight', color: colors.highlight, textColor: '#17140A' },
    { id: 'electricGreen', label: 'Scarlet', color: colors.accentRed, textColor: '#FFFFFF' },
    { id: 'deepNeonPurple', label: 'Crimson', color: colors.crimson, textColor: '#FFFFFF' },
  ],
  wallpapers: [
    { id: 'oled', label: 'OLED · Midnight', background: '#0A0B0F', surface: '#15171E' },
    { id: 'softLight', label: 'Soft Light', background: '#F0F4F8', surface: '#FFFFFF' },
    { id: 'deepSpace', label: 'Deep Space', background: '#080811', surface: '#171721' },
    { id: 'gridNight', label: 'Grid Night', background: '#07080D', surface: '#14151E' },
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
  paletteId: 'rubroNegro',
  headerStyle: 'classic',
  sideNavStyle: 'floating',
  bubbleColor: 'paletteAccent',
  customBubbleColor: null,
  wallpaper: 'oled',
  screenWallpapers: Object.fromEntries(wallpaperScopes.map(({ id }) => [id, 'global'])),
  neonIntensity: 'balanced',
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
  const isLight = wallpaperId === 'softLight';
  const background = isLight ? wallpaper.background : wallpaperId === 'oled' ? '#0A0B0F' : wallpaper.background;
  const surface = isLight ? wallpaper.surface : wallpaperId === 'oled' ? '#15171E' : wallpaper.surface;
  const textColor = isLight ? '#172235' : '#FFFFFF';
  const mutedTextColor = isLight ? '#5F6C80' : `${palette.accent}99`;

  return {
    tokens: {
      ...tokens,
      colors: {
        ...tokens.colors,
        bg: background,
        surface: isLight ? `${surface}F2` : `${surface}CC`,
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
      panelBorder: isLight ? '#D8E0EA' : '#FFFFFF14',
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
