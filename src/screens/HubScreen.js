import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { ThemedText as Text } from '../components/ThemedText';
import { GlassBackground, SignalSpectrum } from '../components/Atmosphere';
import { MencePressable as Pressable } from '../components/MencePressable';
import MediaSaver from '../components/MediaSaver';
import ThemeControls from '../components/ThemeControls';
import { BreathingAvatar } from '../components/VideoAvatar';
import offlineQueue from '../services/storage/offlineQueue';
import {
  clearProfileMedia,
  loadProfileMedia,
  saveProfileMedia,
} from '../services/storage/profileMediaStorage';
import { getProfileProgression } from '../services/profileProgression';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';

const stats = [
  { label: 'APP MODES', value: '04', accent: m7Theme.colors.accentRed },
  { label: 'CHAT THREADS', value: '04', accent: m7Theme.colors.highlight },
  { label: 'FEED SIGNALS', value: '03', accent: m7Theme.colors.crimson },
  { label: 'REEL CHANNELS', value: '03', accent: m7Theme.colors.accentRed },
];

const shortcuts = [
  { label: 'CHATS', hint: 'Private messages', route: 'Chats', glyph: '◈', color: m7Theme.colors.accentRed },
  { label: 'FEED', hint: 'Signal stream', route: 'Feed', glyph: '⌁', color: m7Theme.colors.highlight },
  { label: 'REELS', hint: 'Vertical media', route: 'Reels', glyph: '▷', color: m7Theme.colors.crimson },
];

const badges = [
  {
    id: 'legendary',
    name: 'Lendário',
    title: 'ELITE RANK',
    detail: 'Um símbolo para quem cria novos caminhos.',
    glyph: '✦',
    color: m7Theme.colors.highlight,
  },
  {
    id: 'signal-keeper',
    name: 'Signal Keeper',
    title: 'COMMUNITY',
    detail: 'Keeps the city connected, one signal at a time.',
    glyph: '⌁',
    color: m7Theme.colors.accentRed,
  },
  {
    id: 'neon-architect',
    name: 'Neon Architect',
    title: 'CREATOR',
    detail: 'Builds new paths through the neon district.',
    glyph: '◈',
    color: m7Theme.colors.crimson,
  },
  {
    id: 'first-wave',
    name: 'First Wave',
    title: 'FOUNDING MEMBER',
    detail: 'Um dos primeiros perfis da comunidade.',
    glyph: '⚡',
    color: m7Theme.colors.accentRed,
  },
];

function SectionHeading({ title, trailing }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {trailing ? <Text style={styles.sectionTrailing}>{trailing}</Text> : null}
    </View>
  );
}

function StatCard({ label, value, accent, theme }) {
  return (
    <View style={[styles.statCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
      <GlassBackground theme={theme} intensity={64} />
      <View style={[styles.statAccent, { backgroundColor: accent }]} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({ icon, label, onPress, active, theme }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === 'STOP' ? 'Stop voice recording' : `${label.toLowerCase()} profile shortcut`}
      accessibilityState={{ selected: Boolean(active) }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        { backgroundColor: theme.tokens.colors.bg, borderColor: active ? theme.colors.highlight : theme.colors.panelBorder },
        pressed && styles.shortcutPressed,
      ]}
    >
      <GlassBackground theme={theme} intensity={62} />
      <Text style={[styles.quickActionIcon, { color: active ? theme.colors.highlight : theme.colors.accentRed }]}>
        {icon}
      </Text>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </Pressable>
  );
}

export default function HubScreen({ navigation }) {
  const { theme } = useM7Theme('profile');
  const progression = getProfileProgression();
  const currentRank = progression.ranks.find(rank => rank.current);
  const avatarRef = useRef(null);
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [refreshKey, setRefreshKey] = useState(0);
  const [profileMedia, setProfileMedia] = useState(null);
  const [profileMediaError, setProfileMediaError] = useState('');
  const [voiceNoteUri, setVoiceNoteUri] = useState(null);
  const [voiceError, setVoiceError] = useState('');
  const [activeBadge, setActiveBadge] = useState('legendary');
  const [queueMonitor, setQueueMonitor] = useState({
    status: 'checking',
    count: null,
    checkedAt: null,
    error: '',
  });

  useEffect(() => {
    let active = true;

    async function restoreProfileMedia() {
      try {
        const savedMedia = await loadProfileMedia();
        if (active) {
          setProfileMedia(savedMedia);
          setProfileMediaError('');
        }
      } catch (error) {
        if (active) {
          setProfileMediaError(getFriendlyErrorMessage(
            error,
            'Não foi possível carregar a mídia do perfil neste dispositivo.',
          ));
        }
      }
    }

    restoreProfileMedia();
    return () => {
      active = false;
    };
  }, []);

  const handleProfileMediaChange = useCallback(async media => {
    try {
      if (media) {
        const savedMedia = await saveProfileMedia(media);
        setProfileMedia(savedMedia);
      } else {
        await clearProfileMedia();
        setProfileMedia(null);
      }
      setProfileMediaError('');
    } catch (error) {
      setProfileMediaError(getFriendlyErrorMessage(
        error,
        'Não foi possível guardar a mídia do perfil neste dispositivo.',
      ));
      throw error;
    }
  }, []);

  async function handleMicrophoneShortcut() {
    setVoiceError('');
    try {
      if (recorderState.isRecording) {
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        setVoiceNoteUri(recorder.uri);
        return;
      }

      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permissão do microfone necessária',
          'Permita o acesso ao microfone nas definições do dispositivo para gravar um áudio local.',
        );
        return;
      }

      setVoiceNoteUri(null);
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (error) {
      const message = getFriendlyErrorMessage(
        error,
        'Não foi possível gravar o áudio. Verifique a permissão do microfone e tente novamente.',
      );
      setVoiceError(message);
      Alert.alert('Microfone indisponível', message);
    }
  }

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function refreshQueueStatus() {
        setQueueMonitor(current => ({ ...current, status: 'checking' }));

        try {
          const items = await offlineQueue.getAll();
          if (active) {
            setQueueMonitor({
              status: 'ready',
              count: items.length,
              checkedAt: new Date().toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              }),
              error: '',
            });
          }
        } catch (error) {
          if (active) {
            setQueueMonitor({
              status: 'error',
              count: null,
              checkedAt: new Date().toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              }),
              error: getFriendlyErrorMessage(
                error,
                'Não foi possível ler a fila de mensagens neste dispositivo.',
              ),
            });
          }
        }
      }

      refreshQueueStatus();
      return () => {
        active = false;
      };
    }, [refreshKey]),
  );

  const queueStatus = {
    checking: 'SCANNING LOCAL STORAGE',
    ready: queueMonitor.count > 0 ? 'MESSAGES AWAITING SYNC' : 'QUEUE CLEAR',
    error: 'STORAGE UNAVAILABLE',
  }[queueMonitor.status];

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: 'transparent' }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, getHeaderPresentation(theme.preferences.headerStyle, theme.colors)]}>
          <View>
            <Text style={[styles.eyebrow, { color: theme.colors.accentRed }]}>MENCE / SEU ESPAÇO</Text>
            <Text style={styles.title}>Núcleo M7</Text>
          </View>
          <View style={styles.coreBadge}>
            <View style={styles.coreDot} />
            <Text style={styles.coreBadgeText}>LOCAL CORE</Text>
          </View>
        </View>

        <View style={[styles.operationsStrip, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={82} />
          <View style={styles.operationsCopy}>
            <Text style={styles.operationsLabel}>SYSTEM OVERVIEW</Text>
            <Text style={[styles.operationsStatus, { color: queueMonitor.status === 'error' ? '#FF8B8B' : theme.colors.success }]}>
              {queueMonitor.status === 'error' ? 'LOCAL STORAGE · ATTENTION' : 'LOCAL CORE · OPERATIONAL'}
            </Text>
          </View>
          <View style={styles.operationsSignal}>
            <SignalSpectrum theme={theme} bars={[12, 22, 16, 29, 19, 25, 14]} />
            <Text style={styles.operationsLevel}>LVL {String(progression.level).padStart(2, '0')}</Text>
          </View>
        </View>

        <View style={[styles.profileCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.crimson }]}>
          <GlassBackground theme={theme} intensity={68} />
          <View style={styles.profileTopLine}>
            <Text style={styles.profileEyebrow}>OPERATIVE IDENTITY</Text>
            <Text style={styles.profileSerial}>MENCE · PERFIL</Text>
          </View>
          <View style={styles.profileBody}>
            <BreathingAvatar
              ref={avatarRef}
              accessibilityLabel="Avatar do perfil Mence"
              accentColor={theme.colors.accentRed}
              editable
              initials="ME"
              media={profileMedia}
              neonIntensity={theme.effects.neonIntensity}
              wallpaperScope="profile"
              onMediaChange={handleProfileMediaChange}
              size={64}
            />
            <View style={styles.profileIdentity}>
              <Text style={styles.profileName}>SEU PERFIL</Text>
              <View style={styles.profileHandleRow}>
                <Text style={styles.profileHandle}>@voce.mence</Text>
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedCheck}>✓</Text>
                  <Text style={styles.verifiedLabel}>VERIFIED</Text>
                </View>
              </View>
              <View style={styles.rankBadge}>
                <Text style={styles.rankText}>
                  {currentRank?.name.toUpperCase() || 'INCOMUM'} · LEVEL {String(progression.level).padStart(2, '0')}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.quickActions}>
            <QuickAction
              icon="◎"
              label="CAMERA"
              onPress={() => avatarRef.current?.takePhoto()}
              theme={theme}
            />
            <QuickAction
              icon={recorderState.isRecording ? '■' : '♫'}
              label={recorderState.isRecording ? 'STOP' : 'MIC'}
              active={recorderState.isRecording}
              onPress={handleMicrophoneShortcut}
              theme={theme}
            />
            <QuickAction
              icon="▧"
              label="MEDIA"
              onPress={() => avatarRef.current?.openPicker()}
              theme={theme}
            />
          </View>
          {recorderState.isRecording ? (
            <Text style={styles.voiceStatus}>
              RECORDING · {Math.floor(recorderState.durationMillis / 1000)}s · TAP STOP TO SAVE LOCALLY
            </Text>
          ) : voiceNoteUri ? (
            <Text style={styles.voiceStatus}>VOICE CLIP CAPTURED · STORED IN LOCAL CACHE</Text>
          ) : null}
          {profileMediaError || voiceError ? (
            <Text accessibilityRole="alert" style={styles.profileMediaError}>
              {profileMediaError || voiceError}
            </Text>
          ) : null}
          <View style={styles.profileFooter}>
            <Text style={styles.profileFooterText}>PROFILE STORED ON THIS DEVICE</Text>
            <SignalSpectrum theme={theme} bars={[12, 20, 15, 26, 16, 23, 12]} />
            <View style={styles.idMark}>
              <View style={styles.idBarShort} />
              <View style={styles.idBarLong} />
              <View style={styles.idBarMedium} />
              <View style={styles.idBarShort} />
              <View style={styles.idBarLong} />
              <View style={styles.idBarMedium} />
              <View style={styles.idBarShort} />
            </View>
          </View>
        </View>

        <SectionHeading title="SELOS E CONQUISTAS" trailing="COMUNIDADE" />
        <ScrollView
          horizontal
          contentContainerStyle={styles.badgeList}
          showsHorizontalScrollIndicator={false}
        >
          {badges.map(badge => {
            const selected = activeBadge === badge.id;
            return (
              <Pressable
                key={badge.id}
                accessibilityRole="button"
                accessibilityLabel={`${badge.name}, ${badge.title}`}
                accessibilityState={{ selected }}
                onPress={() => setActiveBadge(badge.id)}
                style={[
                  styles.badgeCard,
                  { backgroundColor: theme.tokens.colors.surface, borderColor: selected ? badge.color : theme.colors.panelBorder },
                  selected && Platform.select({
                    android: { elevation: theme.effects.glowRadius * 0.25 * theme.effects.neonIntensity },
                    default: {
                      shadowColor: badge.color,
                      shadowOpacity: 0.25 * theme.effects.neonIntensity,
                      shadowRadius: theme.effects.glowRadius,
                    },
                  }),
                ]}
              >
                <GlassBackground theme={theme} intensity={62} />
                <Text style={[styles.badgeGlyph, { color: badge.color }]}>{badge.glyph}</Text>
                <Text style={styles.badgeRank}>{badge.title}</Text>
                <View style={styles.badgeNameRow}>
                  <Text style={styles.badgeName}>{badge.name}</Text>
                  <Text style={[styles.badgeVerified, { color: theme.colors.accentRed }]}>✓</Text>
                </View>
                <Text style={styles.badgeTapHint}>{selected ? 'SELECTED' : 'VIEW TROPHY'}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={[styles.badgeDetail, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={64} />
          <Text style={styles.badgeDetailLabel}>FEATURED TROPHY</Text>
          <Text style={styles.badgeDetailText}>
            {badges.find(badge => badge.id === activeBadge)?.detail}
          </Text>
        </View>

        <SectionHeading title="SYSTEM SNAPSHOT" trailing="LOCAL PREVIEW" />
        <View style={styles.statsGrid}>
          {stats.map(stat => <StatCard key={stat.label} {...stat} theme={theme} />)}
        </View>

        <SectionHeading title="QUICK ACCESS" trailing="SWITCH MODES" />
        <View style={styles.shortcutList}>
          {shortcuts.map(shortcut => (
            <Pressable
              key={shortcut.route}
              accessibilityRole="button"
              accessibilityLabel={`Open ${shortcut.label}`}
              onPress={() => {
                try {
                  navigation.navigate(shortcut.route);
                } catch (error) {
                  Alert.alert(
                    'Ecrã indisponível',
                    getFriendlyErrorMessage(error, 'Não foi possível abrir este ecrã.'),
                  );
                }
              }}
              style={({ pressed }) => [
                styles.shortcut,
                { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder },
                pressed && styles.shortcutPressed,
              ]}
            >
              <GlassBackground theme={theme} intensity={62} />
              <View style={[styles.shortcutGlyphBox, { borderColor: `${shortcut.color}66` }]}>
                <Text style={[styles.shortcutGlyph, { color: shortcut.color }]}>
                  {shortcut.glyph}
                </Text>
              </View>
              <View style={styles.shortcutText}>
                <Text style={styles.shortcutLabel}>{shortcut.label}</Text>
                <Text style={styles.shortcutHint}>{shortcut.hint}</Text>
              </View>
              <Text style={styles.shortcutArrow}>›</Text>
            </Pressable>
          ))}
        </View>

        <SectionHeading title="PERSONALIZATION" trailing="LIVE PREVIEW" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir personalização total"
          onPress={() => navigation.navigate('Customization')}
          style={({ pressed }) => [
            styles.shortcut,
            { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.accentRed },
            pressed && styles.shortcutPressed,
          ]}
        >
          <GlassBackground theme={theme} intensity={62} />
          <View style={[styles.shortcutGlyphBox, { borderColor: `${theme.colors.accentRed}66` }]}>
            <Text style={[styles.shortcutGlyph, { color: theme.colors.accentRed }]}>✦</Text>
          </View>
          <View style={styles.shortcutText}>
            <Text style={styles.shortcutLabel}>CUSTOMIZATION STUDIO</Text>
            <Text style={styles.shortcutHint}>11 paletas · 15 headers · 8 navegações</Text>
          </View>
          <Text style={styles.shortcutArrow}>›</Text>
        </Pressable>
        <ThemeControls />

        <SectionHeading title="BAIXAR" trailing="LOCAL MEDIA SAVER" />
        <MediaSaver />

        <SectionHeading title="OFFLINE QUEUE" trailing="DEVICE STORAGE" />
        <View style={[styles.queueCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={68} />
          <View style={styles.queueTopRow}>
            <View style={styles.queueIcon}>
              <Text style={styles.queueIconText}>⇄</Text>
            </View>
            <View style={styles.queueIdentity}>
              <Text style={styles.queueTitle}>MESSAGE OUTBOX</Text>
              <Text style={styles.queueStatus}>{queueStatus}</Text>
            </View>
            <Text style={styles.queueCount}>
              {queueMonitor.count === null ? '--' : String(queueMonitor.count).padStart(2, '0')}
            </Text>
          </View>
          <View style={styles.queueDivider} />
          <View style={styles.queueBottomRow}>
            <View style={styles.queueDetails}>
              <View style={[styles.queueStatusDot, queueMonitor.status === 'ready' && styles.queueStatusReady, queueMonitor.status === 'error' && styles.queueStatusError]} />
              <Text style={styles.queueDetailText}>
                {queueMonitor.status === 'error'
                  ? `Não foi possível ler a fila local. ${queueMonitor.error}`
                  : 'Queue data is stored locally. Sync service is not connected.'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh offline queue status"
              onPress={() => setRefreshKey(current => current + 1)}
              style={styles.refreshButton}
            >
              <Text style={styles.refreshText}>RECHECK</Text>
            </Pressable>
          </View>
          <Text style={styles.checkedAt}>
            LAST CHECK · {queueMonitor.checkedAt || 'PENDING'}
          </Text>
        </View>

        <Text style={styles.footer}>MENCE · FEITO PARA VOCÊ</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    paddingHorizontal: m7Theme.tokens.spacing[4],
    paddingTop: m7Theme.tokens.spacing[3],
    paddingBottom: m7Theme.tokens.spacing[4],
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  eyebrow: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  title: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 24,
    marginTop: 4,
  },
  coreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#3A1018',
    borderRadius: 16,
  },
  coreDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: m7Theme.colors.accentRed,
  },
  coreBadgeText: {
    color: '#A8A6AF',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  operationsStrip: {
    minHeight: 62,
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
    paddingHorizontal: 13,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  operationsCopy: {
    gap: 5,
  },
  operationsLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 1.2,
  },
  operationsStatus: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  operationsSignal: {
    alignItems: 'flex-end',
    gap: 2,
  },
  operationsLevel: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.8,
  },
  profileCard: {
    borderRadius: m7Theme.tokens.radii.card,
    borderWidth: 1,
    borderColor: '#4A1A22',
    padding: m7Theme.tokens.spacing[3],
    backgroundColor: m7Theme.tokens.colors.surface,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.42,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
  },
  profileTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileEyebrow: {
    color: m7Theme.colors.crimson,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  profileSerial: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  profileBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  profileIdentity: {
    marginLeft: 14,
    flex: 1,
  },
  profileHandleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 3,
  },
  profileName: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 15,
    letterSpacing: 0.6,
  },
  profileHandle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: `${m7Theme.colors.crimson}18`,
  },
  verifiedCheck: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
  },
  verifiedLabel: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.4,
  },
  quickActions: {
    flexDirection: 'row',
    gap: m7Theme.tokens.spacing[3],
    marginTop: m7Theme.tokens.spacing[3],
  },
  quickAction: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  quickActionIcon: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 16,
    lineHeight: 18,
  },
  quickActionLabel: {
    color: '#A8A6B0',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.8,
  },
  voiceStatus: {
    color: m7Theme.colors.highlight,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.5,
    marginTop: 8,
  },
  profileMediaError: {
    color: '#FF8B8B',
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 7,
  },
  badgeList: {
    gap: m7Theme.tokens.spacing[3],
    paddingRight: 4,
  },
  badgeCard: {
    width: 154,
    minHeight: 126,
    padding: m7Theme.tokens.spacing[3],
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  badgeGlyph: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 22,
  },
  badgeRank: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.8,
    marginTop: 8,
  },
  badgeNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  badgeName: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 11,
    flex: 1,
  },
  badgeVerified: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 12,
  },
  badgeTapHint: {
    color: '#7C7886',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.7,
    marginTop: 10,
  },
  badgeDetail: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    padding: m7Theme.tokens.spacing[3],
  },
  badgeDetailLabel: {
    color: m7Theme.colors.crimson,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 1,
  },
  badgeDetailText: {
    color: '#C4C2CB',
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    marginTop: 4,
  },
  rankBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#22242F',
  },
  rankText: {
    color: '#D5B3D5',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.6,
  },
  profileFooter: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#33373F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileFooterText: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.6,
  },
  idMark: {
    height: 16,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 2,
  },
  idBarShort: {
    width: 2,
    backgroundColor: m7Theme.colors.accentRed,
  },
  idBarLong: {
    width: 4,
    backgroundColor: '#D9D5E0',
  },
  idBarMedium: {
    width: 2,
    backgroundColor: m7Theme.colors.crimson,
  },
  sectionHeading: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1.3,
  },
  sectionTrailing: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.7,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: m7Theme.tokens.spacing[3],
  },
  statCard: {
    width: '47%',
    minHeight: 84,
    padding: m7Theme.tokens.spacing[3],
    borderWidth: 1,
    borderColor: '#292631',
    borderRadius: m7Theme.tokens.radii.card,
    backgroundColor: m7Theme.tokens.colors.surface,
    overflow: 'hidden',
  },
  statAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 2,
  },
  statValue: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 23,
  },
  statLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.7,
    marginTop: 5,
  },
  shortcutList: {
    gap: m7Theme.tokens.spacing[3],
  },
  shortcut: {
    minHeight: 60,
    paddingHorizontal: m7Theme.tokens.spacing[3],
    paddingVertical: m7Theme.tokens.spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#292631',
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    backgroundColor: m7Theme.tokens.colors.surface,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  shortcutPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  shortcutGlyphBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#17151E',
  },
  shortcutGlyph: {
    fontSize: 19,
  },
  shortcutText: {
    marginLeft: 11,
    flex: 1,
  },
  shortcutLabel: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  shortcutHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    marginTop: 3,
  },
  shortcutArrow: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 24,
    marginHorizontal: 5,
  },
  queueCard: {
    borderWidth: 1,
    borderColor: '#292631',
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    padding: m7Theme.tokens.spacing[3],
    backgroundColor: m7Theme.tokens.colors.surface,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 9 },
    elevation: 4,
  },
  queueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  queueIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#12121A',
    borderWidth: 1,
    borderColor: '#4A1A22',
  },
  queueIconText: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 20,
  },
  queueIdentity: {
    marginLeft: 10,
    flex: 1,
  },
  queueTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  queueStatus: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.5,
    marginTop: 4,
  },
  queueCount: {
    color: m7Theme.colors.highlight,
    fontFamily: m7Theme.fonts.display,
    fontSize: 23,
  },
  queueDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#302D37',
    marginVertical: 11,
  },
  queueBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  queueDetails: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  queueStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: m7Theme.colors.highlight,
    marginRight: 7,
  },
  queueStatusReady: {
    backgroundColor: m7Theme.colors.accentRed,
  },
  queueStatusError: {
    backgroundColor: '#FF6262',
  },
  queueDetailText: {
    flex: 1,
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
    lineHeight: 14,
  },
  refreshButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#3D3946',
    borderRadius: 5,
  },
  refreshText: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.6,
  },
  checkedAt: {
    color: '#696673',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.5,
    marginTop: 10,
  },
  footer: {
    color: '#57535F',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 1,
    textAlign: 'center',
    paddingTop: 6,
  },
});
