import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { MencePressable as Pressable } from './MencePressable';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import m7Theme from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';
import ThemedText from './ThemedText';

const MAX_LOOP_DURATION_MS = 3000;

const VideoAvatar = forwardRef(function VideoAvatar({
  initials = 'ME',
  size = 56,
  accentColor = m7Theme.colors.accentRed,
  isActive = false,
  neonIntensity,
  accessibilityLabel,
  editable = false,
  media,
  onMediaChange,
  wallpaperScope,
}, ref) {
  const { theme } = useM7Theme(wallpaperScope);
  const animation = useSharedValue(0);
  const [localMedia, setLocalMedia] = useState(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerBusy, setPickerBusy] = useState(false);
  const intensity = neonIntensity ?? theme.effects.neonIntensity;
  const currentMedia = media === undefined ? localMedia : media;
  const videoSource = useMemo(
    () => (currentMedia?.type === 'video' ? { uri: currentMedia.uri } : null),
    [currentMedia?.type, currentMedia?.uri],
  );
  const player = useVideoPlayer(videoSource, videoPlayer => {
    videoPlayer.loop = true;
    videoPlayer.muted = true;
    videoPlayer.audioMixingMode = 'mixWithOthers';
  });

  useEffect(() => {
    animation.value = withRepeat(withTiming(1, { duration: 1500 }), -1, true);
    return () => cancelAnimation(animation);
  }, [animation]);

  useEffect(() => {
    try {
      if (currentMedia?.type === 'video') {
        player.muted = true;
        player.loop = true;
        player.play();
      } else {
        player.pause();
      }
    } catch (error) {
      Alert.alert(
        'Vídeo de perfil indisponível',
        getFriendlyErrorMessage(error, 'Não foi possível reproduzir este vídeo neste dispositivo.'),
      );
    }
  }, [currentMedia?.type, currentMedia?.uri, player]);

  function applyMedia(nextMedia) {
    if (onMediaChange) {
      return onMediaChange(nextMedia);
    }
    setLocalMedia(nextMedia);
    return undefined;
  }

  function openPicker() {
    if (editable) {
      setPickerVisible(true);
    }
  }

  useImperativeHandle(ref, () => ({
    openPicker,
    takePhoto: () => selectMedia('camera'),
  }));

  async function selectMedia(source) {
    setPickerVisible(false);
    setPickerBusy(true);

    try {
      let result;
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Camera permission needed',
            'Allow camera access in system settings to capture a profile photo.',
          );
          return;
        }

        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.9,
        });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Media permission needed',
            'Allow photo library access to choose an avatar from this device.',
          );
          return;
        }

        const isVideo = source === 'video';
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: isVideo ? ['videos'] : ['images'],
          allowsEditing: !isVideo,
          ...(isVideo ? { videoMaxDuration: MAX_LOOP_DURATION_MS / 1000 } : { aspect: [1, 1] }),
          quality: 0.9,
        });
      }

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const asset = result.assets[0];
      const type = asset.type === 'video' || source === 'video' ? 'video' : 'image';
      if (type === 'video' && asset.duration > MAX_LOOP_DURATION_MS) {
        Alert.alert(
          'Vídeo longo demais',
          'Escolha um vídeo com até 3 segundos para o avatar em loop.',
        );
        return;
      }

      await applyMedia({
        uri: asset.uri,
        type,
        duration: asset.duration ?? null,
        fileName: asset.fileName ?? null,
        mimeType: asset.mimeType ?? null,
      });
    } catch (error) {
      Alert.alert(
        'Não foi possível atualizar o avatar',
        getFriendlyErrorMessage(error, 'A mídia selecionada não pôde ser aplicada. Verifique as permissões e tente novamente.'),
      );
    } finally {
      setPickerBusy(false);
    }
  }

  async function removeMedia() {
    setPickerVisible(false);
    setPickerBusy(true);
    try {
      await applyMedia(null);
    } catch (error) {
      Alert.alert(
        'Não foi possível atualizar o avatar',
        getFriendlyErrorMessage(error, 'A mídia do perfil não pôde ser removida. Tente novamente.'),
      );
    } finally {
      setPickerBusy(false);
    }
  }

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animation.value, [0, 1], [0.08, 0.42 * intensity]),
    transform: [{ scale: interpolate(animation.value, [0, 1], [0.94, 1.12]) }],
  }));
  const scanStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animation.value, [0, 1], [0.08, 0.42 * intensity]),
    transform: [{ translateY: interpolate(animation.value, [0, 1], [-size * 0.28, size * 0.28]) }],
  }));
  const activeStatusStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animation.value, [0, 1], [0.72, 1]),
    transform: [{ scale: interpolate(animation.value, [0, 1], [0.88, 1.18]) }],
  }));
  const AvatarContent = (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          { borderColor: accentColor },
          glowStyle,
        ]}
      />
      <View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: accentColor,
            padding: Math.max(2, size * 0.07),
            ...Platform.select({
              android: { elevation: theme.effects.glowRadius * 0.2 * intensity },
              default: {
                shadowColor: accentColor,
                shadowOpacity: 0.2 * intensity,
                shadowRadius: theme.effects.glowRadius,
              },
            }),
          },
        ]}
      >
        <View
          style={[
            styles.core,
            {
              backgroundColor: theme.colors.surface,
              borderRadius: size / 2,
            },
          ]}
        >
          {currentMedia?.type === 'image' ? (
            <Image
              accessibilityLabel={accessibilityLabel || `${initials} profile photo`}
              resizeMode="cover"
              source={{ uri: currentMedia.uri }}
              style={StyleSheet.absoluteFill}
            />
          ) : currentMedia?.type === 'video' ? (
            <VideoView
              allowsPictureInPicture={false}
              contentFit="cover"
              nativeControls={false}
              player={player}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.scanLine,
                  { backgroundColor: accentColor },
                  scanStyle,
                ]}
              />
              <ThemedText style={[styles.initials, { fontSize: size * 0.25 }]}>
                {initials}
              </ThemedText>
            </>
          )}
          <View pointerEvents="none" style={[styles.innerRing, { borderColor: `${accentColor}55` }]} />
          {isActive && (
            <Animated.View
              style={[
                styles.activeDot,
                { backgroundColor: accentColor, borderColor: theme.colors.background, shadowColor: accentColor },
                activeStatusStyle,
              ]}
            />
          )}
        </View>
      </View>
      {editable && (
        <View pointerEvents="none" style={[styles.editBadge, { borderColor: theme.colors.background }]}>
          <ThemedText style={styles.editGlyph}>{pickerBusy ? '…' : '✎'}</ThemedText>
        </View>
      )}
      <Modal
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
        transparent
        visible={pickerVisible}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close avatar options"
            onPress={() => setPickerVisible(false)}
            style={styles.modalScrim}
          />
          <View style={[styles.pickerSheet, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
            <ThemedText style={styles.pickerTitle}>PROFILE MEDIA</ThemedText>
            <ThemedText style={styles.pickerDescription}>
              Fotos são recortadas em círculo. Vídeos em loop ficam sem áudio e têm até 3 segundos.
            </ThemedText>
            <PickerAction label="TAKE PHOTO" icon="◎" onPress={() => selectMedia('camera')} />
            <PickerAction label="CHOOSE PHOTO" icon="▧" onPress={() => selectMedia('photo')} />
            <PickerAction label="CHOOSE VIDEO LOOP" icon="▷" onPress={() => selectMedia('video')} />
            {currentMedia ? (
              <PickerAction label="REMOVE PROFILE MEDIA" icon="×" onPress={removeMedia} />
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => setPickerVisible(false)}
              style={styles.cancelAction}
            >
              <ThemedText style={styles.cancelText}>CANCEL</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel || `Avatar for ${initials}`}
      accessibilityRole={editable ? 'button' : 'image'}
      accessibilityHint={editable ? 'Opens profile photo and video options' : undefined}
      disabled={!editable || pickerBusy}
      onPress={openPicker}
      style={{ width: size, height: size }}
    >
      {AvatarContent}
    </Pressable>
  );
});

function PickerAction({ label, icon, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.pickerAction, pressed && styles.actionPressed]}
    >
      <ThemedText style={styles.pickerIcon}>{icon}</ThemedText>
      <ThemedText style={styles.pickerActionText}>{label}</ThemedText>
      <ThemedText style={styles.actionChevron}>›</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderRadius: 999,
  },
  ring: {
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  core: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF1A',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
  },
  innerRing: {
    ...StyleSheet.absoluteFillObject,
    margin: '18%',
    borderWidth: 1,
    borderRadius: 999,
  },
  initials: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    textAlign: 'center',
  },
  activeDot: {
    position: 'absolute',
    right: 0,
    bottom: 1,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: m7Theme.colors.background,
    shadowOpacity: 0.9,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  editBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: m7Theme.colors.crimson,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editGlyph: {
    color: m7Theme.colors.text,
    fontSize: 10,
    lineHeight: 12,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: '#00000066',
  },
  modalScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  pickerSheet: {
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: m7Theme.tokens.radii.card,
    borderTopRightRadius: m7Theme.tokens.radii.card,
    paddingHorizontal: m7Theme.tokens.spacing[4],
    paddingTop: m7Theme.tokens.spacing[4],
    paddingBottom: m7Theme.tokens.spacing[4],
  },
  pickerTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1,
  },
  pickerDescription: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
    marginBottom: m7Theme.tokens.spacing[3],
  },
  pickerAction: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#383540',
  },
  actionPressed: {
    opacity: 0.65,
  },
  pickerIcon: {
    width: 34,
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 18,
  },
  pickerActionText: {
    flex: 1,
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  actionChevron: {
    color: m7Theme.colors.mutedText,
    fontSize: 21,
  },
  cancelAction: {
    alignItems: 'center',
    paddingVertical: m7Theme.tokens.spacing[3],
    marginTop: 4,
  },
  cancelText: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
});

export default VideoAvatar;
export { VideoAvatar as BreathingAvatar };
