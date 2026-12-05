import React, { useCallback, useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText as Text } from '../components/ThemedText';
import { GlassBackground, SignalSpectrum } from '../components/Atmosphere';
import { MencePressable as Pressable } from '../components/MencePressable';
import MenceIcon from '../components/MenceIcon';
import { BreathingAvatar } from '../components/VideoAvatar';
import { loadProfileMedia } from '../services/storage/profileMediaStorage';
import { getProfileLevel, getProfileProgression } from '../services/profileProgression';
import { auth } from '../services/firebaseAuth';
import {
  loadProfileSocialData,
  respondToFollowRequest,
  setProfilePrivacy,
  subscribeToProfile,
} from '../services/profileBadges';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';

const profilePosts = [
  { id: 'grid-01', title: 'NIGHT STUDY', color: '#202227' },
  { id: 'grid-02', title: 'PUBLICAÇÃO 07', color: '#1B1D22' },
  { id: 'grid-03', title: 'ARQUIVO', color: '#24262B' },
  { id: 'grid-04', title: 'AFTER HOURS', color: '#191B20' },
  { id: 'grid-05', title: 'CITY LIGHTS', color: '#22242A' },
  { id: 'grid-06', title: 'DARK MODE', color: '#17191E' },
];

const highlights = [
  { id: 'city', title: 'CITY', glyph: 'map' },
  { id: 'music', title: 'MUSIC', glyph: 'music' },
  { id: 'archive', title: 'ARCHIVE', glyph: 'archive' },
];

const legalContent = {
  terms: {
    title: 'Termos de uso',
    body: 'Use o Mence de forma responsável e compartilhe apenas conteúdo que você tem direito de publicar. A conta e o conteúdo dependem das configurações e regras do Firebase associado ao projeto.',
  },
  privacy: {
    title: 'Política de Privacidade',
    body: 'O e-mail da conta, mensagens e anexos enviados no chat são processados pelo Firebase configurado neste projeto, conforme as regras e a retenção definidas pelo operador. Preferências, fila offline, avatar e mídias salvas ficam no armazenamento local do app. A versão web inicializa Firebase Analytics. O app não implementa criptografia ponta a ponta; indicadores visuais de segurança não alteram isso. Este resumo não substitui uma revisão jurídica nem informa prazos de retenção. Para pedidos sobre os dados, contacte o operador do serviço.',
  },
};

const ELITE_FOLLOWER_GOAL = 1000;
const ELITE_ENGAGEMENT_GOAL = 10000;

function displayMetric(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString('pt-BR') : '0';
}

function VerificationBadge({ badge, theme }) {
  const founder = badge.id === 'ancestralFounder';
  const color = founder ? theme.colors.accentRed : theme.colors.rareGold;
  return (
    <View
      accessibilityLabel={`${badge.name}, ${founder ? 'permanente' : 'meta ativa'}`}
      style={[styles.verificationBadge, { borderColor: `${color}99`, backgroundColor: `${color}14` }]}
    >
      <MenceIcon name="badge" color={color} size={15} />
      <View style={styles.verificationCopy}>
        <Text style={[styles.verificationName, { color }]}>{badge.name}</Text>
        <Text style={[styles.verificationMeta, { color: theme.colors.mutedText }]}>
          {founder ? 'MEMBRO FUNDADOR · PERMANENTE' : 'DESTAQUE · META ATIVA'}
        </Text>
      </View>
    </View>
  );
}

function ProgressionCard({ progression, theme }) {
  return (
    <View style={[styles.progressionCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
      <GlassBackground theme={theme} intensity={68} />
      <View style={styles.progressionHeading}>
        <Text style={styles.sectionTitle}>NÍVEIS & CONQUISTAS</Text>
        <Text style={[styles.progressionLevel, { color: theme.colors.accentRed }]}>
          NÍVEL {String(progression.level).padStart(2, '0')}
        </Text>
      </View>
      <Text style={styles.progressionNote}>
        Níveis e bordas acompanham as publicações e interações da conta.
      </Text>
      <View style={styles.rankList}>
        {progression.ranks.map(rank => (
          <View key={rank.id} style={[styles.rankRow, { borderColor: rank.current ? rank.color : theme.colors.panelBorder }]}>
            <Text style={[styles.rankName, { color: rank.unlocked ? rank.color : theme.colors.mutedText }]}>
              {rank.name}
            </Text>
            <Text style={[styles.rankStatus, { color: rank.unlocked ? theme.colors.accentRed : theme.colors.mutedText }]}>
              {rank.current ? 'ATUAL' : rank.unlocked ? 'LIBERADO' : `BLOQUEADO · NÍVEL ${rank.requiredLevel}`}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.borderLabel}>BORDAS DE PERFIL</Text>
      <View style={styles.borderList}>
        {progression.borders.map(border => (
          <View
            key={border.id}
            accessibilityLabel={`${border.name}, ${border.unlocked ? 'liberada' : `bloqueada até o nível ${border.requiredLevel}`}`}
            style={[
              styles.borderOption,
              { borderColor: border.unlocked ? border.color : theme.colors.panelBorder },
              !border.unlocked && styles.lockedBorder,
            ]}
          >
            <View style={[styles.borderSwatch, { borderColor: border.color }]} />
            <Text style={[styles.borderName, { color: border.unlocked ? theme.colors.text : theme.colors.mutedText }]}>
              {border.name}
            </Text>
            <Text style={[styles.borderStatus, { color: border.unlocked ? theme.colors.accentRed : theme.colors.mutedText }]}>
                {border.unlocked ? '✓' : 'BLOQUEADA'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { theme } = useM7Theme('profile');
  const uid = auth?.currentUser?.uid || '';
  const [profileMedia, setProfileMedia] = useState(null);
  const [activeHighlight, setActiveHighlight] = useState(null);
  const [legalPage, setLegalPage] = useState(null);
  const [mediaError, setMediaError] = useState('');
  const [badgeProfile, setBadgeProfile] = useState(null);
  const [badgeLoading, setBadgeLoading] = useState(true);
  const [badgeError, setBadgeError] = useState('');
  const [socialData, setSocialData] = useState({
    followerCount: 0,
    followingCount: 0,
    requestCount: 0,
    postCount: 0,
    engagementCount: 0,
    requests: [],
  });
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const followerCount = socialData.followerCount;
  const engagementCount = socialData.engagementCount;
  const progression = getProfileProgression(getProfileLevel({
    postCount: socialData.postCount,
    engagementCount,
  }));
  const currentRank = progression.ranks.find(rank => rank.current);
  const currentBorder = progression.borders.filter(border => border.unlocked).slice(-1)[0];
  const profileBadges = badgeProfile?.badges;
  const hasFounderBadge = Array.isArray(profileBadges)
    ? profileBadges.includes('ancestralFounder')
    : Boolean(profileBadges?.ancestralFounder);
  const earnedBadges = [
    hasFounderBadge && {
      id: 'ancestralFounder',
      name: 'Membro fundador',
    },
    followerCount >= ELITE_FOLLOWER_GOAL && engagementCount >= ELITE_ENGAGEMENT_GOAL && {
      id: 'luminousElite',
      name: 'Destaque da comunidade',
    },
  ].filter(Boolean);
  const followerProgress = Math.min(followerCount / ELITE_FOLLOWER_GOAL, 1);
  const engagementProgress = Math.min(engagementCount / ELITE_ENGAGEMENT_GOAL, 1);

  useEffect(() => {
    let active = true;
    loadProfileMedia()
      .then(media => {
        if (active) {
          setProfileMedia(media);
        }
      })
      .catch(error => {
        if (active) {
          setMediaError(getFriendlyErrorMessage(
            error,
            'Não foi possível carregar a mídia do perfil neste dispositivo.',
          ));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!uid) {
      setBadgeLoading(false);
      return undefined;
    }
    return subscribeToProfile(
      uid,
      profile => {
        setBadgeProfile(profile);
        setBadgeLoading(false);
        setBadgeError('');
      },
      error => {
        setBadgeLoading(false);
        setBadgeError(getFriendlyErrorMessage(error, 'Não foi possível carregar a verificação do perfil.'));
      },
    );
  }, [uid]);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (!uid) return () => { active = false; };
    loadProfileSocialData(uid)
      .then(data => {
        if (active) setSocialData(data);
      })
      .catch(error => {
        if (active) setBadgeError(getFriendlyErrorMessage(error, 'Não foi possível carregar os dados sociais.'));
      });
    return () => {
      active = false;
    };
  }, [uid]));

  async function refreshSocialData() {
    const data = await loadProfileSocialData(uid);
    setSocialData(data);
  }

  async function changePrivacy(value) {
    if (!uid || privacyBusy) return;
    setPrivacyBusy(true);
    try {
      await setProfilePrivacy(uid, value);
    } catch (error) {
      setBadgeError(getFriendlyErrorMessage(error, 'Não foi possível atualizar a privacidade da conta.'));
    } finally {
      setPrivacyBusy(false);
    }
  }

  async function handleFollowRequest(requesterUid, accept) {
    try {
      await respondToFollowRequest(requesterUid, accept);
      await refreshSocialData();
    } catch (error) {
      setBadgeError(getFriendlyErrorMessage(error, 'Não foi possível responder ao pedido de seguimento.'));
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: 'transparent' }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, getHeaderPresentation(theme.preferences.headerStyle, theme.colors)]}>
          <View>
            <Text style={[styles.eyebrow, { color: theme.colors.accentRed }]}>MENCE / PERFIL</Text>
            <Text style={styles.title}>Perfil</Text>
          </View>
          <Text style={[styles.m7Mark, { color: theme.colors.accentRed }]}>MENCE</Text>
        </View>

        <View style={[styles.profileCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={68} />
          <View style={styles.identityFlag}>
            <View style={[styles.identityFlagDot, { backgroundColor: theme.colors.success }]} />
            <Text style={styles.identityFlagLabel}>IDENTIDADE DIGITAL</Text>
            <Text style={[styles.identityFlagState, { color: theme.colors.success }]}>ATIVA</Text>
          </View>
          <View style={styles.identityRow}>
            <BreathingAvatar
              accessibilityLabel="Avatar do perfil Mence"
              accentColor={currentBorder?.color || theme.colors.accentRed}
              initials="ME"
              media={profileMedia}
              neonIntensity={theme.effects.neonIntensity}
              wallpaperScope="profile"
              size={76}
            />
            <View style={styles.identity}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>VOCÊ</Text>
              </View>
              <Text style={styles.handle}>@voce.mence</Text>
              {earnedBadges.length > 0 ? (
                <View style={styles.verificationList}>
                  {earnedBadges.map(badge => <VerificationBadge key={badge.id} badge={badge} theme={theme} />)}
                </View>
              ) : null}
              <Text style={[styles.rank, { color: currentRank?.color || theme.colors.highlight }]}>
                {currentRank?.name.toUpperCase() || 'INCOMUM'} · NÍVEL {String(progression.level).padStart(2, '0')}
              </Text>
            </View>
          </View>
          <Text style={styles.bio}>Seu espaço, seu jeito. Compartilhe o que importa para você.</Text>
          <View style={styles.profileTelemetry}>
            <View>
              <Text style={styles.telemetryLabel}>SOBRE O PERFIL</Text>
              <Text style={[styles.telemetryValue, { color: theme.colors.highlight }]}>CONTA PESSOAL</Text>
            </View>
            <SignalSpectrum theme={theme} bars={[14, 22, 17, 29, 19, 26, 15, 23]} />
          </View>
          <View style={styles.stats}>
            <ProfileStat value={displayMetric(followerCount)} label="SEGUIDORES" theme={theme} />
            <ProfileStat value={displayMetric(socialData.followingCount)} label="SEGUINDO" theme={theme} />
            <ProfileStat value={displayMetric(socialData.requestCount)} label="PEDIDOS" theme={theme} />
          </View>
          <View style={styles.privacyRow}>
            <View style={styles.privacyCopy}>
              <Text style={styles.privacyTitle}>Conta privada</Text>
              <Text style={styles.privacyHint}>
                Novas publicações ficam visíveis apenas para seguidores aprovados. Publicações antigas não são alteradas automaticamente.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Tornar a conta privada"
              disabled={privacyBusy || !uid}
              value={badgeProfile?.privateAccount === true}
              onValueChange={changePrivacy}
              trackColor={{ false: '#4A4651', true: `${theme.colors.accentRed}88` }}
              thumbColor={badgeProfile?.privateAccount ? theme.colors.accentRed : '#B9B6C0'}
            />
          </View>
          {socialData.requests.length > 0 ? (
            <View style={styles.requestsSection}>
              <Text style={styles.borderLabel}>PEDIDOS DE SEGUIMENTO</Text>
              {socialData.requests.map(request => (
                <View key={request.id} style={styles.requestRow}>
                  <Text numberOfLines={1} style={styles.requesterName}>
                    {request.requesterName || 'Novo perfil'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Aceitar pedido de ${request.requesterName || 'perfil'}`}
                    onPress={() => handleFollowRequest(request.requesterUid, true)}
                    style={[styles.requestAction, { backgroundColor: theme.colors.accentRed }]}
                  >
                    <Text style={[styles.requestActionText, { color: theme.colors.background }]}>ACEITAR</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Recusar pedido de ${request.requesterName || 'perfil'}`}
                    onPress={() => handleFollowRequest(request.requesterUid, false)}
                    style={[styles.requestAction, { borderColor: theme.colors.panelBorder }]}
                  >
                    <Text style={[styles.requestActionText, { color: theme.colors.mutedText }]}>RECUSAR</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
          <View style={[styles.eliteProgress, { borderColor: `${theme.colors.rareGold}55` }]}>
            <View style={styles.eliteHeading}>
              <Text style={[styles.eliteTitle, { color: theme.colors.rareGold }]}>DOURADO LUMINESCENTE</Text>
              <Text style={[styles.eliteHint, { color: theme.colors.mutedText }]}>
                {badgeLoading ? 'ATUALIZANDO' : earnedBadges.some(badge => badge.id === 'luminousElite') ? 'CONQUISTADO' : 'META'}
              </Text>
            </View>
            <View style={styles.eliteMetric}>
              <Text style={[styles.eliteMetricLabel, { color: theme.colors.mutedText }]}>SEGUIDORES</Text>
              <Text style={styles.eliteMetricValue}>{displayMetric(followerCount)} / {displayMetric(ELITE_FOLLOWER_GOAL)}</Text>
            </View>
            <View style={[styles.eliteTrack, { backgroundColor: `${theme.colors.crimson}66` }]}>
              <View style={[styles.eliteFill, { width: `${followerProgress * 100}%`, backgroundColor: theme.colors.rareGold }]} />
            </View>
            <View style={styles.eliteMetric}>
              <Text style={[styles.eliteMetricLabel, { color: theme.colors.mutedText }]}>INTERAÇÕES</Text>
              <Text style={styles.eliteMetricValue}>{displayMetric(engagementCount)} / {displayMetric(ELITE_ENGAGEMENT_GOAL)}</Text>
            </View>
            <View style={[styles.eliteTrack, { backgroundColor: `${theme.colors.crimson}66` }]}>
              <View style={[styles.eliteFill, { width: `${engagementProgress * 100}%`, backgroundColor: theme.colors.rareGold }]} />
            </View>
          </View>
        </View>
        {mediaError ? <Text accessibilityRole="alert" style={styles.error}>{mediaError}</Text> : null}
        {badgeError ? <Text accessibilityRole="alert" style={styles.error}>{badgeError}</Text> : null}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>DESTAQUES</Text>
          <Text style={styles.sectionHint}>SUA COLEÇÃO</Text>
        </View>
        <View style={styles.highlightRow}>
          {highlights.map(highlight => (
            <Pressable
              key={highlight.id}
              accessibilityRole="button"
              accessibilityLabel={`View ${highlight.title} highlight`}
              onPress={() => setActiveHighlight(highlight)}
              style={styles.highlightItem}
            >
              <View style={[styles.highlightRing, { borderColor: theme.colors.crimson }]}>
                <View style={[styles.highlightInner, { backgroundColor: theme.colors.surface }]}>
                  <MenceIcon name={highlight.glyph} color={theme.colors.accentRed} size={19} />
                </View>
              </View>
              <Text style={styles.highlightTitle}>{highlight.title}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>PUBLICAÇÕES</Text>
          <Text style={styles.sectionHint}>GRID / 06</Text>
        </View>
        <View style={styles.postGrid}>
          {profilePosts.map((post, index) => (
            <Pressable
              key={post.id}
              accessibilityRole="button"
              accessibilityLabel={`Post: ${post.title}`}
              onPress={() => setActiveHighlight({ title: post.title, glyph: 'blocks' })}
              style={[styles.gridTile, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}
            >
              <GlassBackground theme={theme} intensity={60} />
              <View style={[styles.gridOrb, { borderColor: `${theme.colors.accentRed}55`, backgroundColor: `${theme.colors.crimson}18` }]} />
              <Text style={[styles.gridIndex, { color: theme.colors.accentRed }]}>
                {String(index + 1).padStart(2, '0')}
              </Text>
              <Text style={styles.gridTitle}>{post.title}</Text>
            </Pressable>
          ))}
        </View>

        <ProgressionCard progression={progression} theme={theme} />

        <View style={[styles.linksCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={68} />
          <Pressable accessibilityRole="link" onPress={() => setLegalPage('terms')} style={styles.linkRow}>
            <Text style={styles.linkText}>Termos de uso</Text>
            <MenceIcon name="forward" color={theme.colors.mutedText} size={17} />
          </Pressable>
          <View style={[styles.linkDivider, { backgroundColor: theme.colors.panelBorder }]} />
          <Pressable accessibilityRole="link" onPress={() => setLegalPage('privacy')} style={styles.linkRow}>
            <Text style={styles.linkText}>Política de Privacidade</Text>
            <MenceIcon name="forward" color={theme.colors.mutedText} size={17} />
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          setActiveHighlight(null);
          setLegalPage(null);
        }}
        transparent
        visible={Boolean(activeHighlight || legalPage)}
      >
        <Pressable
          pressScale={false}
          style={styles.modalBackdrop}
          onPress={() => {
            setActiveHighlight(null);
            setLegalPage(null);
          }}
        >
          <View style={[styles.modalCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
            <GlassBackground theme={theme} intensity={74} />
            <Text style={[styles.modalEyebrow, { color: theme.colors.accentRed }]}>
              {legalPage ? 'MENCE / POLÍTICA' : 'MENCE / DESTAQUE'}
            </Text>
            <Text style={styles.modalTitle}>
              {legalPage ? legalContent[legalPage].title : activeHighlight?.title}
            </Text>
            {legalPage ? (
              <ScrollView style={styles.policyScroll}>
                <Text style={styles.modalBody}>{legalContent[legalPage].body}</Text>
              </ScrollView>
            ) : (
              <Text style={styles.modalBody}>
                Coleção visual do perfil. Adicione histórias e publicações para preencher este destaque.
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setActiveHighlight(null);
                setLegalPage(null);
              }}
              style={[styles.modalClose, { backgroundColor: theme.colors.accentRed }]}
            >
              <Text style={[styles.modalCloseText, { color: theme.colors.background }]}>FECHAR</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function ProfileStat({ value, label, theme }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: theme.colors.text }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    paddingHorizontal: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[3],
    paddingBottom: 32,
    gap: m7Theme.tokens.spacing[3],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1.3,
  },
  title: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 23,
    marginTop: 3,
  },
  m7Mark: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 17,
    letterSpacing: 1.2,
  },
  profileCard: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    padding: m7Theme.tokens.spacing[3],
    shadowColor: '#000000',
    shadowOpacity: 0.34,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  progressionCard: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 9 },
    elevation: 3,
  },
  progressionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressionLevel: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.6,
  },
  progressionNote: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 8,
    lineHeight: 12,
  },
  rankList: {
    gap: 6,
  },
  rankRow: {
    minHeight: 34,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rankName: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
  },
  rankStatus: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.4,
  },
  borderLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  borderList: {
    gap: 6,
  },
  borderOption: {
    minHeight: 36,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lockedBorder: {
    opacity: 0.6,
  },
  borderSwatch: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderRadius: 7,
  },
  borderName: {
    flex: 1,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
  },
  borderStatus: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  identityFlag: {
    minHeight: 28,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#FFFFFF18',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 8,
  },
  identityFlagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    shadowColor: m7Theme.colors.success,
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 3,
  },
  identityFlagLabel: {
    flex: 1,
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 1,
  },
  identityFlagState: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.8,
  },
  identity: {
    flex: 1,
    gap: 5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 13,
  },
  verificationList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 1,
  },
  verificationBadge: {
    minHeight: 28,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  verificationGlyph: {
    fontSize: 12,
  },
  verificationCopy: {
    flexShrink: 1,
  },
  verificationName: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
  },
  verificationMeta: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 5,
    marginTop: 1,
  },
  eliteProgress: {
    marginTop: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 5,
  },
  eliteHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  eliteTitle: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.6,
  },
  eliteHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 6,
  },
  eliteMetric: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eliteMetricLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 6,
  },
  eliteMetricValue: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
  },
  eliteTrack: {
    height: 4,
    overflow: 'hidden',
    borderRadius: 2,
  },
  eliteFill: {
    height: '100%',
    borderRadius: 2,
  },
  handle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
  },
  rank: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.6,
  },
  bio: {
    color: '#C8C5CE',
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    marginTop: m7Theme.tokens.spacing[3],
  },
  profileTelemetry: {
    minHeight: 44,
    marginTop: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#FFFFFF12',
    borderRadius: 16,
    backgroundColor: '#FFFFFF08',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.9,
  },
  telemetryValue: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.4,
    marginTop: 3,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#34313C',
  },
  privacyRow: {
    marginTop: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#34313C',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  privacyCopy: {
    flex: 1,
  },
  privacyTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
  },
  privacyHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 8,
    lineHeight: 12,
    marginTop: 3,
  },
  requestsSection: {
    marginTop: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#34313C',
    gap: 7,
  },
  requestRow: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  requesterName: {
    color: m7Theme.colors.text,
    flex: 1,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
  },
  requestAction: {
    minHeight: 27,
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  requestActionText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
  },
  stat: {
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 13,
  },
  statLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.7,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  sectionHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.6,
  },
  highlightRow: {
    flexDirection: 'row',
    gap: 17,
  },
  highlightItem: {
    width: 64,
    alignItems: 'center',
    gap: 6,
  },
  highlightRing: {
    width: 58,
    height: 58,
    borderWidth: 2,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  highlightInner: {
    flex: 1,
    width: '100%',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightGlyph: {
    fontSize: 19,
  },
  highlightTitle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.5,
  },
  postGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  gridTile: {
    width: '32%',
    aspectRatio: 1,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: m7Theme.tokens.spacing[3],
  },
  gridOrb: {
    position: 'absolute',
    width: '84%',
    aspectRatio: 1,
    borderWidth: 1,
    borderRadius: 999,
    right: -15,
    top: -12,
  },
  gridIndex: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
  },
  gridTitle: {
    color: '#E8E6EC',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.4,
  },
  linksCard: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    paddingHorizontal: m7Theme.tokens.spacing[3],
  },
  linkRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkText: {
    color: '#D8D6DE',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 10,
  },
  linkArrow: {
    color: m7Theme.colors.mutedText,
    fontSize: 22,
  },
  linkDivider: {
    height: StyleSheet.hairlineWidth,
  },
  error: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.body,
    fontSize: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: '#000000BB',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 390,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  modalEyebrow: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 1,
  },
  modalTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 17,
  },
  modalBody: {
    color: '#B9B6C0',
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    lineHeight: 16,
  },
  policyScroll: {
    maxHeight: 300,
  },
  modalClose: {
    alignSelf: 'flex-end',
    minWidth: 75,
    minHeight: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  modalCloseText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.6,
  },
});
