import React from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { useM7Theme } from '../theme/M7ThemeProvider';
import m7Theme from '../theme/m7Theme';

function getFontRole(style, theme) {
  const fontFamily = StyleSheet.flatten(style)?.fontFamily;
  if (
    fontFamily === theme.fonts.display ||
    fontFamily === theme.fonts.bodyBold ||
    fontFamily?.includes('700Bold')
  ) {
    return 'bodyBold';
  }
  if (fontFamily === theme.fonts.bodyMedium || fontFamily?.includes('500Medium')) {
    return 'bodyMedium';
  }
  return 'body';
}

function getThemeAwareStyle(style, theme) {
  const flattened = StyleSheet.flatten(style) || {};
  const color = typeof flattened.color === 'string' ? flattened.color.toUpperCase() : null;
  const baseText = m7Theme.colors.text.toUpperCase();
  const baseMuted = m7Theme.colors.mutedText.toUpperCase();
  const resolvedColor = color === null || color === '#FFFFFF' || color === '#FFF' || color === baseText
    ? theme.colors.text
    : color === baseMuted
      ? theme.colors.mutedText
      : flattened.color;

  return { ...flattened, color: resolvedColor };
}

function ThemedText({ style, ...props }) {
  const { theme } = useM7Theme();
  const fontRole = getFontRole(style, theme);
  const fontFamily = theme.fonts[fontRole];
  const letterSpacing = StyleSheet.flatten(style)?.letterSpacing ?? 0.15;
  return <Text {...props} style={[getThemeAwareStyle(style, theme), { fontFamily, letterSpacing }]} />;
}

function ThemedTextInput({ style, ...props }) {
  const { theme } = useM7Theme();
  const fontRole = getFontRole(style, theme);
  const fontFamily = theme.fonts[fontRole];
  const letterSpacing = StyleSheet.flatten(style)?.letterSpacing ?? 0.1;
  return <TextInput {...props} style={[getThemeAwareStyle(style, theme), { fontFamily, letterSpacing }]} />;
}

export { ThemedText, ThemedTextInput };
export default ThemedText;
