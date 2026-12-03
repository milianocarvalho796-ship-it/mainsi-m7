import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MediaSaver from '../components/MediaSaver';
import { ThemedText as Text } from '../components/ThemedText';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';

export default function DownloadScreen() {
  const { theme } = useM7Theme('profile');

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.tokens.colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, getHeaderPresentation(theme.preferences.headerStyle, theme.colors)]}>
          <Text style={[styles.eyebrow, { color: theme.colors.accentRed }]}>MENCE. / M7 LIBRARY</Text>
          <Text style={styles.title}>Downloads</Text>
          <Text style={styles.subtitle}>Sua mídia, organizada e salva neste dispositivo.</Text>
        </View>

        <View style={[styles.privacyNote, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <Text style={[styles.privacyLabel, { color: theme.colors.accentRed }]}>LOCAL · SEM ANÚNCIOS</Text>
          <Text style={styles.privacyCopy}>
            Arquivos importados ficam no armazenamento privado do app. Baixe apenas conteúdo que você possui ou tem autorização para salvar.
          </Text>
        </View>

        <MediaSaver />

        <Text style={styles.footer}>M7 MEDIA VAULT · DEVICE STORAGE</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: m7Theme.tokens.colors.bg,
  },
  content: {
    paddingHorizontal: m7Theme.tokens.spacing[4],
    paddingTop: m7Theme.tokens.spacing[3],
    paddingBottom: m7Theme.tokens.spacing[4],
    gap: m7Theme.tokens.spacing[3],
  },
  header: {
    gap: 6,
  },
  eyebrow: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1.4,
  },
  title: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 26,
  },
  subtitle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
  },
  privacyNote: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  privacyLabel: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.9,
  },
  privacyCopy: {
    color: '#A8A5AE',
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
    lineHeight: 14,
  },
  footer: {
    color: '#686571',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 1,
    textAlign: 'center',
    paddingTop: 5,
  },
});
