import React from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { useM7Theme } from '../theme/M7ThemeProvider';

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

function ThemedText({ style, ...props }) {
  const { theme } = useM7Theme();
  const fontFamily = theme.fonts[getFontRole(style, theme)];
  return <Text {...props} style={[style, { fontFamily }]} />;
}

function ThemedTextInput({ style, ...props }) {
  const { theme } = useM7Theme();
  const fontFamily = theme.fonts[getFontRole(style, theme)];
  return <TextInput {...props} style={[style, { fontFamily }]} />;
}

export { ThemedText, ThemedTextInput };
export default ThemedText;
