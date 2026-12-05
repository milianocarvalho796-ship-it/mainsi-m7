import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText as Text } from '../components/ThemedText';
import { GlassBackground, SignalSpectrum } from '../components/Atmosphere';
import { MencePressable as Pressable } from '../components/MencePressable';
import { BreathingAvatar } from '../components/VideoAvatar';
import m7Theme from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';

const reels = [
  {
    id: 'reel-01',
    creator: '@zero.afterhours',
    title: 'THE LAST TRAIN',
    caption: 'Somewhere between the city and the signal.',
    likes: '12.8K',
    accent: m7Theme.colors.accentRed,
    backdrop: '#101018',
    artwork: 'NIGHT\nRUNNER',
    index: '01 / 03',
    trackName: 'Mence Audio — Cyberpunk Ambient',
  },
  {
    id: 'reel-02',
    creator: '@pixel.ghost',
    title: 'GHOST IN THE GRID',
    caption: 'A new frequency just entered the district.',
    likes: '8.4K',
    accent: m7Theme.colors.highlight,
    backdrop: '#171317',
    artwork: 'NEON\nDISTRICT',
    index: '02 / 03',
    trackName: 'Mence Audio — Cyberpunk Ambient',
  },
  {
    id: 'reel-03',
    creator: '@neon.archive',
    title: 'PURPLE HOUR',
    caption: 'For the ones still awake when the world goes quiet.',
    likes: '21.1K',
    accent: m7Theme.colors.crimson,
    backdrop: '#12121A',
    artwork: 'AFTER\nLIGHT',
    index: '03 / 03',
    trackName: 'Mence Audio — Cyberpunk Ambient',
  },
];

function ReelCard({ reel, height, liked, onLike, onCopyTrack, onAddVideo, onShare, copied, theme }) {
  const player = useVideoPlayer(reel.videoUri || null, videoPlayer => {
    videoPlayer.loop = true;
    videoPlayer.muted = false;
  });

  useEffect(() => {
    if (!reel.videoUri) {
      try {
        player.pause();
      } catch (error) {
        console.error('Unable to pause reel player:', error);
      }
    }
  }, [player, reel.videoUri]);

  function togglePlayback() {
    if (!reel.videoUri) {
      onAddVideo();
      return;
    }

    try {
      if (player.playing) {
        player.pause();
      } else {
        player.play();
      }
    } catch (error) {
      Alert.alert(
        'Vídeo indisponível',
        getFriendlyErrorMessage(error, 'Não foi possível reproduzir este vídeo neste dispositivo.'),
      );
    }
  }

  return (
    <View style={[styles.reel, { height }]}>
      <View style={[styles.artwork, { backgroundColor: reel.backdrop }]}>
        <LinearGradient
          colors={[reel.backdrop, `${reel.accent}18`, '#050508']}
          locations={[0, 0.54, 1]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.halo, { borderColor: `${reel.accent}88` }]} />
        <View style={[styles.haloInner, { borderColor: `${reel.accent}55` }]} />
        <View style={[styles.verticalBeam, { backgroundColor: `${reel.accent}33` }]} />
        <View style={[styles.horizontalBeam, { backgroundColor: `${reel.accent}66` }]} />
        {reel.videoUri ? (
          <VideoView
            contentFit="cover"
            nativeControls={false}
            player={player}
            style={styles.videoContent}
          />
        ) : null}
        <View style={styles.artworkHeader}>
          <Text style={[styles.artworkIndex, { color: reel.accent }]}>{reel.index}</Text>
          <Text style={styles.artworkLabel}>MENCE ORIGINAL</Text>
        </View>
        <Text style={[styles.artworkTitle, { color: reel.accent }]}>{reel.artwork}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={reel.videoUri ? 'Play or pause reel video' : 'Choose a video for this reel'}
          onPress={togglePlayback}
          style={[styles.playButton, { borderColor: reel.accent }]}
        >
          <GlassBackground theme={theme} intensity={68} />
          <Text style={[styles.playGlyph, { color: reel.accent }]}>{player.playing ? 'Ⅱ' : '▶'}</Text>
        </Pressable>
        {!reel.videoUri ? (
          <Text style={styles.previewPrompt}>TOQUE PARA ESCOLHER UM VÍDEO</Text>
        ) : null}
        <LinearGradient
          colors={['#05050800', '#05050844', '#050508E8']}
          locations={[0.42, 0.7, 1]}
          pointerEvents="none"
          style={styles.bottomScrim}
        />
      </View>

      <View style={styles.reelTopBar}>
        <View style={styles.reelsBrand}>
          <Text style={styles.reelsHeading}>REELS</Text>
          <View style={styles.liveSignalBadge}>
            <View style={styles.liveSignalDot} />
            <Text style={styles.liveSignalLabel}>EM DESTAQUE</Text>
            <SignalSpectrum theme={theme} bars={[10, 15, 12, 18, 13]} />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a short video from this device"
          onPress={onAddVideo}
          style={styles.addReelButton}
        >
          <GlassBackground theme={theme} intensity={62} />
          <Text style={styles.addReelText}>＋ CRIAR REEL</Text>
        </Pressable>
      </View>

      <View style={[styles.reelInfo, styles.glassReelInfo, { borderColor: theme.colors.panelBorder }]}>
        <GlassBackground theme={theme} intensity={72} />
        <View style={styles.creatorRow}>
          <BreathingAvatar
            accessibilityLabel={`${reel.creator} looping creator avatar`}
            accentColor={reel.accent}
            initials={reel.creator.slice(1, 3).toUpperCase()}
            neonIntensity={theme.effects.neonIntensity}
            wallpaperScope="reels"
            size={34}
          />
          <View style={[
            styles.creatorTag,
            {
              borderColor: `${reel.accent}88`,
              backgroundColor: theme.tokens.colors.surface,
            },
          ]}>
            <Text style={[styles.creatorText, { color: reel.accent }]}>{reel.creator}</Text>
          </View>
          <Text style={styles.originalBadge}>MENCE ORIGINAL</Text>
        </View>
        <Text style={styles.reelTitle}>{reel.title}</Text>
        <Text style={styles.reelCaption}>{reel.caption}</Text>
        <View style={styles.soundRow}>
          <Text numberOfLines={1} style={styles.soundLine}>♫  {reel.trackName}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Copy track name ${reel.trackName}`}
            onPress={onCopyTrack}
            style={[
              styles.copyTrackButton,
              {
                borderColor: `${reel.accent}88`,
                backgroundColor: theme.tokens.colors.surface,
              },
            ]}
          >
            <GlassBackground theme={theme} intensity={62} />
            <Text style={[styles.copyTrackText, { color: reel.accent }]}>
              {copied ? 'COPIED' : 'COPY TRACK'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.actionRail}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Unlike reel' : 'Like reel'}
          accessibilityState={{ selected: liked }}
          onPress={onLike}
          style={styles.reelAction}
        >
          <View
            style={[
              styles.likeButton,
              { backgroundColor: theme.tokens.colors.surface },
              liked && styles.likeButtonActive,
            ]}
          >
            <GlassBackground theme={theme} intensity={68} />
            <Text style={[styles.likeGlyph, liked && styles.likeGlyphActive]}>♥</Text>
          </View>
          <Text style={styles.railCount}>{reel.likes}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share reel"
          onPress={onShare}
          style={styles.reelAction}
        >
          <View style={[styles.railIcon, { backgroundColor: theme.tokens.colors.surface }]}>
            <GlassBackground theme={theme} intensity={68} />
            <Text style={styles.railGlyph}>↗</Text>
          </View>
          <Text style={styles.railCount}>SHARE</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ReelsScreen() {
  const { theme } = useM7Theme('reels');
  const [pageHeight, setPageHeight] = useState(0);
  const [likedReels, setLikedReels] = useState({});
  const [copiedReel, setCopiedReel] = useState(null);
  const [userReels, setUserReels] = useState([]);

  function handleLayout(event) {
    const height = event.nativeEvent.layout.height;
    setPageHeight(current => (current === height ? current : height));
  }

  function toggleLike(id) {
    setLikedReels(current => ({ ...current, [id]: !current[id] }));
  }

  async function copyTrackName(reel) {
    try {
      await Clipboard.setStringAsync(reel.trackName);
      setCopiedReel(reel.id);
    } catch (error) {
      Alert.alert(
        'Não foi possível copiar',
        getFriendlyErrorMessage(error, 'Não foi possível copiar o nome da faixa.'),
      );
    }
  }

  async function shareReel(reel) {
    try {
      await Share.share({ message: `${reel.title} — ${reel.caption}` });
    } catch (error) {
      Alert.alert(
        'Não foi possível partilhar',
        getFriendlyErrorMessage(error, 'Tente novamente mais tarde.'),
      );
    }
  }

  async function addVideo() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Media permission needed', 'Allow library access to choose a reel video.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        videoMaxDuration: 60,
        allowsEditing: false,
      });
      if (result.canceled || !result.assets?.[0]) {
        return;
      }
      const asset = result.assets[0];
      setUserReels(current => [{
        id: `user-reel-${Date.now()}`,
        creator: '@voce.mence',
        title: 'SEU REEL',
        caption: 'Vídeo guardado neste dispositivo.',
        likes: '0',
        accent: m7Theme.colors.accentRed,
        backdrop: '#101018',
        artwork: 'YOUR\nREEL',
        index: 'MENCE / VOCÊ',
        videoUri: asset.uri,
        trackName: asset.fileName || 'Vídeo local',
      }, ...current]);
    } catch (error) {
      Alert.alert(
        'Vídeo indisponível',
        getFriendlyErrorMessage(error, 'Não foi possível selecionar o vídeo. Verifique as permissões da galeria.'),
      );
    }
  }

  const visibleReels = [reels[0], ...userReels, ...reels.slice(1)];

  return (
    <View
      style={[styles.screen, { backgroundColor: 'transparent' }]}
      onLayout={handleLayout}
    >
      {pageHeight > 0 && (
        <ScrollView
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
        >
          {visibleReels.map(reel => (
            <ReelCard
              key={reel.id}
              reel={reel}
              height={pageHeight}
              theme={theme}
              liked={Boolean(likedReels[reel.id])}
              onLike={() => toggleLike(reel.id)}
              copied={copiedReel === reel.id}
              onCopyTrack={() => copyTrackName(reel)}
              onAddVideo={addVideo}
              onShare={() => shareReel(reel)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollView: {
    flex: 1,
  },
  reel: {
    overflow: 'hidden',
    backgroundColor: m7Theme.tokens.colors.bg,
  },
  artwork: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoContent: {
    ...StyleSheet.absoluteFillObject,
  },
  halo: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 1,
    top: '18%',
    alignSelf: 'center',
  },
  haloInner: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    top: '24%',
    alignSelf: 'center',
  },
  verticalBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    alignSelf: 'center',
  },
  horizontalBeam: {
    position: 'absolute',
    top: '42%',
    left: 0,
    right: 0,
    height: 1,
  },
  artworkHeader: {
    position: 'absolute',
    top: 24,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  artworkIndex: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  artworkLabel: {
    color: '#B8B8C0',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  artworkTitle: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 34,
    lineHeight: 39,
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: '#00000099',
    textShadowRadius: 16,
  },
  previewPrompt: {
    position: 'absolute',
    top: '53%',
    color: '#E8E6EC',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1.1,
    textShadowColor: '#000000CC',
    textShadowRadius: 8,
  },
  playButton: {
    position: 'absolute',
    top: '43%',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    backgroundColor: '#05050899',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playGlyph: {
    fontSize: 15,
    marginLeft: 3,
  },
  bottomScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#05050822',
  },
  reelTopBar: {
    position: 'absolute',
    top: 18,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reelsBrand: {
    alignItems: 'flex-start',
    gap: 7,
  },
  liveSignalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FFFFFF18',
    backgroundColor: '#05050888',
  },
  liveSignalDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: m7Theme.colors.accentRed,
  },
  liveSignalLabel: {
    color: '#E8E6EC',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 6,
    letterSpacing: 0.8,
  },
  reelsHeading: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 16,
    letterSpacing: 1,
  },
  addReelButton: {
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${m7Theme.colors.accentRed}66`,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 8,
    backgroundColor: m7Theme.tokens.colors.surface,
  },
  addReelText: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.6,
  },
  reelInfo: {
    position: 'absolute',
    left: 20,
    right: 82,
    bottom: 30,
  },
  glassReelInfo: {
    left: 14,
    right: 72,
    bottom: 118,
    padding: 14,
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#05050870',
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  creatorTag: {
    borderWidth: 1,
    borderRadius: 5,
    backgroundColor: m7Theme.tokens.colors.surface,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  creatorText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 11,
  },
  originalBadge: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1,
  },
  reelTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 19,
    letterSpacing: 0.7,
  },
  reelCaption: {
    color: '#E0DFE5',
    fontFamily: m7Theme.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  soundLine: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
    letterSpacing: 0.6,
    marginTop: 10,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
    marginTop: 10,
  },
  copyTrackButton: {
    minHeight: 27,
    borderWidth: 1,
    borderRadius: 7,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  copyTrackText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 6,
    letterSpacing: 0.4,
  },
  actionRail: {
    position: 'absolute',
    right: 16,
    bottom: 132,
    alignItems: 'center',
    gap: 20,
  },
  reelAction: {
    alignItems: 'center',
    gap: 6,
  },
  likeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF66',
    backgroundColor: m7Theme.tokens.colors.surface,
  },
  likeButtonActive: {
    borderColor: m7Theme.colors.highlight,
    backgroundColor: '#F3C9D022',
  },
  likeGlyph: {
    color: m7Theme.colors.text,
    fontSize: 22,
  },
  likeGlyphActive: {
    color: m7Theme.colors.highlight,
  },
  railIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF66',
    backgroundColor: m7Theme.tokens.colors.surface,
  },
  railGlyph: {
    color: m7Theme.colors.text,
    fontSize: 20,
  },
  railCount: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.6,
  },
});
