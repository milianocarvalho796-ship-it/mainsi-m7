import m7Theme from '../theme/m7Theme';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MencePressable as Pressable } from '../components/MencePressable';
import MenceIcon from '../components/MenceIcon';
import { ThemedText as Text } from '../components/ThemedText';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { themeOptions } from '../theme/m7Theme';

function ChoiceRow({ title, options, selected, onSelect, theme, disabled }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{title}</Text>
      <ScrollView horizontal contentContainerStyle={styles.choices} showsHorizontalScrollIndicator={false}>
        {options.map(option => {
          const active = selected === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled }}
              disabled={disabled}
              onPress={() => onSelect(option.id)}
              style={[
                styles.choice,
                { borderColor: active ? theme.colors.accentRed : theme.colors.panelBorder },
                active && { backgroundColor: `${theme.colors.accentRed}18` },
              ]}
            >
              <Text style={[styles.choiceText, active && { color: theme.colors.text }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function PaletteCard({ palette, selected, disabled, onPress, theme }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Aplicar paleta ${palette.label}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.paletteCard,
        { backgroundColor: theme.tokens.colors.surface, borderColor: selected ? palette.primary : theme.colors.panelBorder },
        selected && { borderWidth: 2 },
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.paletteHeading}>
        <Text style={styles.paletteName}>{palette.label}</Text>
        {selected ? <Text style={[styles.selectedMark, { color: palette.primary }]}>✓</Text> : null}
      </View>
      <View style={styles.swatches}>
        <View style={[styles.swatch, { backgroundColor: palette.background, flex: 6 }]} />
        <View style={[styles.swatch, { backgroundColor: palette.secondary, flex: 3 }]} />
        <View style={[styles.swatch, { backgroundColor: palette.primary, flex: 1 }]} />
      </View>
      <Text style={styles.ratio}>60 · 30 · 10</Text>
    </Pressable>
  );
}

function HeaderPreview({ styleId, theme }) {
  return (
    <View style={[styles.headerPreview, { backgroundColor: theme.tokens.colors.bg, borderColor: theme.colors.panelBorder }]}>
      {styleId === 'centered' ? <MenceIcon name="search" color={theme.colors.mutedText} size={17} /> : null}
      <View style={styles.previewBrand}>
        <Text style={[styles.previewTitle, { color: theme.colors.text }]}>MENCE</Text>
        <Text style={styles.previewSubtitle}>SEU ESPAÇO, SEU ESTILO</Text>
      </View>
      {styleId === 'search' ? (
        <View style={[styles.searchPreview, { borderColor: theme.colors.panelBorder }]}>
          <View style={styles.searchPreviewContent}>
            <MenceIcon name="search" color={theme.colors.mutedText} size={14} />
            <Text style={styles.previewSubtitle}>Buscar</Text>
          </View>
        </View>
      ) : <MenceIcon name="profile" color={theme.colors.accentRed} size={19} />}
      {['gradient', 'glass', 'transparent'].includes(styleId) ? (
        <View style={[styles.previewAccent, { backgroundColor: theme.colors.accentRed }]} />
      ) : null}
    </View>
  );
}

function SideNavPreview({ styleId, theme }) {
  const showingLabels = !['iconRail', 'expanding', 'reveal'].includes(styleId);
  const isFloating = styleId === 'floating';
  return (
    <View style={[styles.navPreview, { backgroundColor: theme.tokens.colors.bg, borderColor: theme.colors.panelBorder }]}>
      <View style={[
        styles.navRail,
        { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder },
        isFloating && styles.floatingRail,
        styleId === 'iconRail' && styles.iconRail,
      ]}>
        {['home', 'chats', 'profile'].map((icon, index) => (
          <View key={icon} style={[styles.navItem, index === 0 && { backgroundColor: `${theme.colors.accentRed}22` }]}>
            <MenceIcon
              name={icon}
              color={index === 0 ? theme.colors.accentRed : theme.colors.mutedText}
              size={17}
            />
            {showingLabels ? <Text style={styles.navLabel}>{['Início', 'Chats', 'Perfil'][index]}</Text> : null}
          </View>
        ))}
        {styleId === 'accordion' || styleId === 'twoLevel' ? (
          <View style={styles.nestedPreview}>
            <MenceIcon name="forward" color={theme.colors.mutedText} size={13} />
            <Text style={[styles.navNested, { color: theme.colors.mutedText }]}>Preferências</Text>
          </View>
        ) : null}
      </View>
      <View style={[styles.navContent, { borderColor: theme.colors.panelBorder }]}>
        <Text style={[styles.navContentTitle, { color: theme.colors.text }]}>CONTEÚDO</Text>
        <Text style={styles.previewSubtitle}>Prévia de navegação</Text>
      </View>
      {styleId === 'overlay' ? <View style={styles.overlayShade} pointerEvents="none" /> : null}
    </View>
  );
}

export default function CustomizationScreen({ navigation }) {
  const {
    theme,
    preferences,
    updatePreferences,
    isReady,
    saveStatus,
    storageError,
  } = useM7Theme();
  const [interactionState, setInteractionState] = useState('idle');
  const [interactionError, setInteractionError] = useState('');
  const [toggleEnabled, setToggleEnabled] = useState(true);
  const pulse = useSharedValue(1);
  const bounce = useSharedValue(1);
  const timer = useRef(null);

  useEffect(() => {
    if (!toggleEnabled) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return undefined;
    }
    pulse.value = withRepeat(withSequence(
      withTiming(1.12, { duration: 650 }),
      withTiming(1, { duration: 650 }),
    ), -1, false);
    return () => {
      cancelAnimation(pulse);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pulse, toggleEnabled]);

  function runDemo(result) {
    if (timer.current) clearTimeout(timer.current);
    setInteractionState('loading');
    setInteractionError('');
    timer.current = setTimeout(() => {
      setInteractionState(result);
      if (result === 'error') setInteractionError('Falha simulada. Tente novamente.');
    }, 750);
  }

  function bounceIcon() {
    if (!toggleEnabled) return;
    bounce.value = withSequence(
      withSpring(1.32, { damping: 8, stiffness: 280 }),
      withSpring(1, { damping: 12, stiffness: 220 }),
    );
  }

  const pulseIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * bounce.value }],
  }));
  const statusText = !isReady
    ? 'CARREGANDO'
    : storageError || saveStatus === 'error'
      ? 'ERRO AO SALVAR'
      : saveStatus === 'saving'
        ? 'SALVANDO'
        : 'SALVO NO DISPOSITIVO';
  const statusColor = storageError || saveStatus === 'error' ? '#E2D1A5' : theme.colors.accentRed;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: 'transparent' }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar ao hub"
            onPress={() => navigation.goBack()}
            style={[styles.backButton, { borderColor: theme.colors.panelBorder }]}
          >
            <Text style={[styles.backText, { color: theme.colors.accentRed }]}>‹  HUB</Text>
          </Pressable>
          <Text style={[styles.status, { color: statusColor }]}>{statusText}</Text>
        </View>
        <Text style={[styles.eyebrow, { color: theme.colors.accentRed }]}>MENCE. / STUDIO</Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>Personalização total</Text>
        <Text style={styles.description}>Suas escolhas são aplicadas ao app e persistidas neste dispositivo.</Text>

        <View style={[styles.section, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <Text style={styles.sectionTitle}>PALETAS GLOBAIS · REGRA 60 / 30 / 10</Text>
          <Text style={styles.description}>60% base · 30% cor secundária · 10% destaque</Text>
          <View style={styles.paletteGrid}>
            {themeOptions.palettes.map(palette => (
              <PaletteCard
                key={palette.id}
                palette={palette}
                selected={preferences.paletteId === palette.id}
                disabled={!isReady}
                theme={theme}
                onPress={() => updatePreferences({
                  paletteId: palette.id,
                  bubbleColor: 'paletteAccent',
                  customBubbleColor: null,
                })}
              />
            ))}
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <Text style={styles.sectionTitle}>ESTILO DE HEADER · 15 OPÇÕES</Text>
          <ChoiceRow
            title="ESCOLHA UM ESTILO"
            options={themeOptions.headerStyles}
            selected={preferences.headerStyle}
            disabled={!isReady}
            theme={theme}
            onSelect={value => updatePreferences({ headerStyle: value })}
          />
          <HeaderPreview styleId={preferences.headerStyle} theme={theme} />
        </View>

        <View style={[styles.section, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <Text style={styles.sectionTitle}>NAVEGAÇÃO LATERAL · 8 OPÇÕES</Text>
          <ChoiceRow
            title="ESCOLHA UM ESTILO"
            options={themeOptions.sideNavStyles}
            selected={preferences.sideNavStyle}
            disabled={!isReady}
            theme={theme}
            onSelect={value => updatePreferences({ sideNavStyle: value })}
          />
          <SideNavPreview styleId={preferences.sideNavStyle} theme={theme} />
          <Text style={styles.previewNote}>Prévia interativa do padrão selecionado para navegação.</Text>
        </View>

        <View style={[styles.section, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <Text style={styles.sectionTitle}>MICRO-INTERAÇÕES · PRÉVIA</Text>
          <View style={styles.interactionRow}>
            <Pressable accessibilityRole="button" onPress={bounceIcon} style={styles.iconButton}>
              <Animated.View style={pulseIconStyle}>
                <MenceIcon name="award" color={theme.colors.accentRed} size={25} />
              </Animated.View>
            </Pressable>
            <View style={styles.interactionCopy}>
              <Text style={styles.interactionTitle}>Ícone com animação suave</Text>
              <Text style={styles.previewNote}>Toque no ícone para testar o quique.</Text>
            </View>
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.interactionTitle}>Animações ativas</Text>
            <Switch
              accessibilityLabel="Alternar prévia de animações"
              value={toggleEnabled}
              onValueChange={setToggleEnabled}
              trackColor={{ false: '#4A4651', true: `${theme.colors.accentRed}88` }}
              thumbColor={toggleEnabled ? theme.colors.accentRed : '#B9B6C0'}
            />
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: toggleEnabled }}
            onPress={() => setToggleEnabled(value => !value)}
            style={[styles.toggle, { borderColor: toggleEnabled ? theme.colors.accentRed : theme.colors.panelBorder }]}
          >
            <View style={[styles.toggleThumb, { backgroundColor: toggleEnabled ? theme.colors.accentRed : theme.colors.mutedText, alignSelf: toggleEnabled ? 'flex-end' : 'flex-start' }]} />
            <Text style={styles.toggleText}>{toggleEnabled ? 'ATIVADO' : 'DESATIVADO'}</Text>
          </Pressable>
          <View style={styles.demoButtons}>
            <Pressable
              accessibilityRole="button"
              disabled={interactionState === 'loading'}
              onPress={() => runDemo('success')}
              style={({ pressed }) => [
                styles.demoButton,
                { backgroundColor: theme.colors.accentRed },
                pressed && styles.pressed,
              ]}
            >
              {interactionState === 'loading' ? (
                <ActivityIndicator color={theme.colors.background} />
              ) : (
                <Text style={[styles.demoButtonText, { color: theme.colors.background }]}>
                  {interactionState === 'success' ? '✓ SUCESSO' : 'TESTAR SUCESSO'}
                </Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={interactionState === 'loading'}
              onPress={() => runDemo('error')}
              style={({ pressed }) => [
                styles.demoButton,
                styles.errorButton,
                pressed && styles.pressed,
              ]}
            >
              {interactionState === 'loading' ? (
                <ActivityIndicator color="#E2D1A5" />
              ) : (
                <Text style={styles.errorButtonText}>{interactionState === 'error' ? '↻ TENTAR DE NOVO' : 'TESTAR ERRO'}</Text>
              )}
            </Pressable>
          </View>
          {interactionError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{interactionError}</Text> : null}
          {interactionState === 'success' ? <Text accessibilityLiveRegion="polite" style={[styles.successMessage, { color: theme.colors.accentRed }]}>Ação concluída com sucesso.</Text> : null}
        </View>
        {storageError ? <Text accessibilityRole="alert" style={styles.errorMessage}>{storageError}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    paddingHorizontal: m7Theme.tokens.spacing[4],
    paddingTop: m7Theme.tokens.spacing[3],
    paddingBottom: 36,
    gap: m7Theme.tokens.spacing[3],
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 },
  backText: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 9, letterSpacing: 0.6 },
  status: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8, letterSpacing: 0.7 },
  eyebrow: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8, letterSpacing: 1.4, marginTop: 6 },
  title: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 24 },
  description: { color: '#A8A5AE', fontFamily: 'SpaceGrotesk_400Regular', fontSize: 10, lineHeight: 15 },
  section: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  sectionTitle: { color: '#FFFFFF', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 9, letterSpacing: 0.8 },
  paletteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: m7Theme.tokens.spacing[3] },
  paletteCard: {
    width: '47%',
    minHeight: 76,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  paletteHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  paletteName: { color: '#E9E7ED', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8 },
  selectedMark: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 11 },
  swatches: { flexDirection: 'row', height: 13, borderRadius: 5, overflow: 'hidden' },
  swatch: { minWidth: 5 },
  ratio: { color: '#8B8B96', fontFamily: 'JetBrainsMono_400Regular', fontSize: 7 },
  group: { gap: 6 },
  label: { color: '#8B8B96', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8, letterSpacing: 0.6 },
  choices: { gap: 6, paddingRight: 4 },
  choice: { minHeight: 30, justifyContent: 'center', borderWidth: 1, borderRadius: 7, paddingHorizontal: 9 },
  choiceText: { color: '#B9B7C1', fontFamily: 'SpaceGrotesk_500Medium', fontSize: 8 },
  headerPreview: {
    minHeight: 58,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  previewBrand: { flex: 1, alignItems: 'flex-start' },
  previewTitle: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 11 },
  previewSubtitle: { color: '#8B8B96', fontFamily: 'SpaceGrotesk_400Regular', fontSize: 7 },
  searchPreviewContent: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  previewGlyph: { color: '#B9B7C1', fontSize: 17, paddingHorizontal: 6 },
  previewAccent: { position: 'absolute', height: 2, left: 0, right: 0, bottom: 0 },
  searchPreview: { borderWidth: 1, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 6 },
  navPreview: {
    minHeight: 112,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    flexDirection: 'row',
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
    overflow: 'hidden',
  },
  navRail: { width: '42%', borderWidth: 1, borderRadius: 7, padding: 5, gap: 4 },
  iconRail: { width: 35, alignItems: 'center' },
  floatingRail: { borderRadius: 12 },
  navItem: { minHeight: 21, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 5, borderRadius: 5 },
  navLabel: { color: '#D5D2DC', fontFamily: 'SpaceGrotesk_400Regular', fontSize: 7 },
  navNested: { fontFamily: 'SpaceGrotesk_400Regular', fontSize: 7, paddingLeft: 8 },
  nestedPreview: { flexDirection: 'row', alignItems: 'center', marginLeft: 8, marginTop: 4 },
  navContent: { flex: 1, borderWidth: 1, borderRadius: 7, padding: 8, justifyContent: 'center' },
  navContentTitle: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8 },
  overlayShade: { ...StyleSheet.absoluteFillObject, backgroundColor: '#00000033' },
  previewNote: { color: '#8B8B96', fontFamily: 'SpaceGrotesk_400Regular', fontSize: 8, lineHeight: 12 },
  interactionRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  iconButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  interactionCopy: { flex: 1 },
  interactionTitle: { color: '#E9E7ED', fontFamily: 'SpaceGrotesk_500Medium', fontSize: 9 },
  switchRow: { minHeight: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggle: { width: 100, minHeight: 29, borderWidth: 1, borderRadius: 16, paddingHorizontal: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleThumb: { width: 17, height: 17, borderRadius: 9 },
  toggleText: { color: '#B9B7C1', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 6, paddingHorizontal: 3 },
  demoButtons: { flexDirection: 'row', gap: 7 },
  demoButton: { flex: 1, minHeight: 38, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  demoButtonText: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8 },
  errorButton: { borderWidth: 1, borderColor: '#E2D1A5' },
  errorButtonText: { color: '#E2D1A5', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 8 },
  errorMessage: { color: '#E2D1A5', fontFamily: 'SpaceGrotesk_400Regular', fontSize: 9 },
  successMessage: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 9 },
  disabled: { opacity: 0.5 },
});
