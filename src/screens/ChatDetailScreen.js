import React, { useEffect, useRef, useState } from 'react';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MencePressable as Pressable } from '../components/MencePressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton } from '../components/Atmosphere';
import { ThemedText as Text, ThemedTextInput as TextInput } from '../components/ThemedText';
import MenceIcon from '../components/MenceIcon';
import GhostMode, { GhostModeToggle } from '../components/GhostMode';
import ThemeControls from '../components/ThemeControls';
import { BreathingAvatar } from '../components/VideoAvatar';
import EncryptionOverlay from '../components/encryptionOverlay';
import offlineQueue from '../services/storage/offlineQueue';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';
import {
  isValidConversationId,
  sanitizeInput,
  validateTextInput,
} from '../utils/validators';

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function MessageBubble({ message, theme, onLongPress }) {
  const outgoing = message.sender === 'me';
  const outgoingThemeStyle = outgoing
    ? {
        backgroundColor: theme.colors.chatBubble,
      ...Platform.select({
        android: { elevation: theme.effects.glowRadius * 0.18 * theme.effects.neonIntensity },
        default: {
          shadowColor: theme.colors.chatBubble,
          shadowOpacity: 0.18 * theme.effects.neonIntensity,
          shadowRadius: theme.effects.glowRadius,
        },
      }),
      }
    : {
      backgroundColor: theme.tokens.colors.surface,
        borderColor: `rgba(157, 0, 255, ${Math.max(0.15, theme.effects.neonIntensity * 0.4)})`,
      };

  return (
    <View style={[styles.messageRow, outgoing ? styles.outgoingRow : styles.incomingRow]}>
      <Pressable
        accessibilityRole={onLongPress ? 'button' : undefined}
        accessibilityLabel={onLongPress ? 'Toque e segure para remover a mensagem demonstrativa' : undefined}
        delayLongPress={450}
        disabled={!onLongPress}
        onLongPress={onLongPress}
        style={[styles.messageBubble, outgoing ? styles.outgoingBubble : styles.incomingBubble, outgoingThemeStyle]}
      >
        {message.text ? (
          <Text
            style={[
              styles.messageText,
              outgoing && styles.outgoingText,
              outgoing && { color: theme.colors.chatBubbleText },
            ]}
          >
            {message.text}
          </Text>
        ) : null}
        {message.attachment?.type === 'audio' ? (
          <AudioMessageControl uri={message.attachment.uri} theme={theme} />
        ) : null}
        <View style={styles.messageMeta}>
          {message.status === 'retained' && (
            <Text style={styles.retainedLabel}>MANTIDA · </Text>
          )}
          {message.status === 'queued' && (
            <Text style={styles.queuedLabel}>AGUARDANDO · </Text>
          )}
          <Text style={[styles.messageTime, outgoing && styles.outgoingTime]}>{message.time}</Text>
        </View>
      </Pressable>
    </View>
  );
}

function AudioMessageControl({ uri, theme }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={status.playing ? 'Pausar áudio' : 'Reproduzir áudio'}
      onPress={() => {
        try {
          if (status.playing) player.pause();
          else player.play();
        } catch (error) {
          Alert.alert('Áudio indisponível', getFriendlyErrorMessage(error, 'Não foi possível reproduzir este áudio.'));
        }
      }}
      style={[styles.audioMessage, { borderColor: theme.colors.panelBorder }]}
    >
      <MenceIcon name={status.playing ? 'pause' : 'play'} color={theme.colors.accentRed} size={16} />
      <Text style={styles.audioMessageLabel}>ÁUDIO GRAVADO</Text>
    </Pressable>
  );
}

export default function ChatDetailScreen({ navigation, route }) {
  const { theme, preferences } = useM7Theme('chatDetail');
  const conversation = route?.params?.conversation || {
    id: 'm7-circle',
    name: 'Mence',
    initials: 'ME',
    online: false,
    messages: [],
  };
  const [messages, setMessages] = useState(conversation.messages || []);
  const [draft, setDraft] = useState('');
  const [queueError, setQueueError] = useState('');
  const [sending, setSending] = useState(false);
  const [showThemeControls, setShowThemeControls] = useState(false);
  const [recordedAudioUri, setRecordedAudioUri] = useState(null);
  const scrollViewRef = useRef(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

  useEffect(() => {
    let active = true;

    async function loadQueuedMessages() {
      try {
        const queuedMessages = await offlineQueue.getAll();
        if (!active) {
          return;
        }

        const conversationMessages = queuedMessages.filter(
          item => item?.kind === 'chat-message' && item.conversationId === conversation.id,
        );
        setMessages(currentMessages => {
          const knownIds = new Set(currentMessages.map(message => message.id));
          return [
            ...currentMessages,
            ...conversationMessages.filter(message => !knownIds.has(message.id)),
          ];
        });
      } catch (error) {
        if (active) {
          setQueueError(getFriendlyErrorMessage(
            error,
            'Não foi possível carregar as mensagens guardadas neste dispositivo.',
          ));
        }
      }
    }

    loadQueuedMessages();
    return () => {
      active = false;
    };
  }, [conversation.id]);

  async function toggleAudioRecording() {
    setQueueError('');
    try {
      if (recorderState.isRecording) {
        await audioRecorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        if (!audioRecorder.uri) throw new Error('A gravação não gerou um ficheiro de áudio.');
        setRecordedAudioUri(audioRecorder.uri);
        return;
      }

      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permissão do microfone necessária',
          'Permita o acesso ao microfone para gravar uma mensagem de voz local.',
        );
        return;
      }
      setRecordedAudioUri(null);
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch (error) {
      setQueueError(getFriendlyErrorMessage(error, 'Não foi possível gravar o áudio neste dispositivo.'));
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch (audioModeError) {
        console.warn('Unable to restore audio playback mode:', audioModeError);
      }
    }
  }

  async function sendMessage() {
    const { value: text, error: validationError } = validateTextInput(draft, {
      label: 'A mensagem',
      maxLength: 4000,
      multiline: true,
    });
    if (validationError || (!text && !recordedAudioUri)) {
      setQueueError(validationError || 'Escreva uma mensagem ou grave um áudio.');
      return;
    }
    if (recorderState.isRecording) {
      setQueueError('Pare a gravação antes de enviar a mensagem.');
      return;
    }
    if (!isValidConversationId(conversation.id)) {
      setQueueError('Esta conversa não tem um identificador válido.');
      return;
    }
    if (sending) {
      return;
    }

    const createdAt = new Date();
    const message = {
      id: `${conversation.id}-${createdAt.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      kind: 'chat-message',
      conversationId: conversation.id,
      sender: 'me',
      text,
      ...(recordedAudioUri
        ? { attachment: { type: 'audio', uri: recordedAudioUri } }
        : {}),
      time: formatTime(createdAt),
      createdAt: createdAt.toISOString(),
      status: 'queued',
    };

    setSending(true);
    setQueueError('');
    try {
      await offlineQueue.enqueue(message);
      setMessages(currentMessages => [...currentMessages, message]);
      setDraft('');
      setRecordedAudioUri(null);
    } catch (error) {
      setQueueError(getFriendlyErrorMessage(
        error,
        'A mensagem não foi guardada. Verifique o espaço disponível e tente novamente.',
      ));
    } finally {
      setSending(false);
    }
  }

  function confirmLocalRemoval(message) {
    if (message.sender === 'me') {
      return;
    }

    Alert.alert(
      'Simulate message removal?',
      'Esta conversa de demonstração altera apenas os dados locais.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: preferences.antiDelete ? 'Remove (retain locally)' : 'Remove',
          style: 'destructive',
          onPress: () => {
            setMessages(currentMessages => {
              if (!preferences.antiDelete) {
                return currentMessages.filter(item => item.id !== message.id);
              }
              return currentMessages.map(item => (
                item.id === message.id ? { ...item, status: 'retained' } : item
              ));
            });
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: 'transparent' }]}
      edges={['top']}
    >
      <KeyboardAvoidingView
        style={[styles.screen, { backgroundColor: 'transparent' }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <View style={[styles.header, getHeaderPresentation(theme.preferences.headerStyle, theme.colors)]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to chats"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <MenceIcon name="back" color={theme.colors.accentRed} size={22} />
          </Pressable>
          <BreathingAvatar
            accessibilityLabel={`${conversation.name} looping avatar`}
            accentColor={
              conversation.online && !preferences.ghostMode
                ? theme.colors.accentRed
                : theme.colors.crimson
            }
            initials={conversation.initials}
            isActive={conversation.online && !preferences.ghostMode}
            neonIntensity={theme.effects.neonIntensity}
            wallpaperScope="chatDetail"
            size={40}
          />
          <View style={styles.headerIdentity}>
            <Text style={styles.name}>{conversation.name}</Text>
            <Text style={styles.handle}>
              {preferences.ghostMode
                ? 'MODO FANTASMA · PRESENÇA OCULTA'
                : conversation.online
                ? 'ONLINE · CONVERSA PRIVADA'
                : 'CONVERSA GUARDADA NESTE DISPOSITIVO'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle appearance controls"
            accessibilityState={{ expanded: showThemeControls }}
            onPress={() => setShowThemeControls(current => !current)}
            style={[styles.themeToggle, showThemeControls && styles.themeToggleActive]}
          >
            <Text style={styles.themeToggleText}>Aa</Text>
          </Pressable>
          <View style={styles.lockBadge}>
            <MenceIcon name="lock" color={theme.colors.accentRed} size={14} />
          </View>
        </View>

        <View style={styles.encryptionNotice}>
          <View style={styles.encryptionBadgeRow}>
            <EncryptionOverlay compact wallpaperScope="chatDetail" />
            <GhostModeToggle compact wallpaperScope="chatDetail" />
          </View>
          <Text style={styles.encryptionText}>MENSAGENS E ÁUDIOS GUARDADOS NESTE DISPOSITIVO</Text>
        </View>

        {showThemeControls ? <ThemeControls wallpaperScope="chatDetail" /> : null}

        <GhostMode style={styles.privateView} wallpaperScope="chatDetail">
          <>
            <ScrollView
              ref={scrollViewRef}
              style={{ backgroundColor: 'transparent' }}
              contentContainerStyle={styles.messagesContent}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.dayDivider}>HOJE</Text>
              {messages.map(message => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  theme={theme}
                  onLongPress={
                    message.sender !== 'me'
                      ? () => confirmLocalRemoval(message)
                      : undefined
                  }
                />
              ))}
            </ScrollView>

            {queueError ? (
              <Text accessibilityRole="alert" style={styles.errorMessage}>
                {queueError}
              </Text>
            ) : null}

            <View
              style={[
                styles.composer,
                {
                  backgroundColor: theme.tokens.colors.surface,
                  borderColor: `rgba(0, 255, 102, ${Math.max(0.15, theme.effects.neonIntensity * 0.45)})`,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={recorderState.isRecording ? 'Parar gravação' : 'Gravar áudio'}
                accessibilityState={{ selected: recorderState.isRecording }}
                disabled={sending}
                onPress={toggleAudioRecording}
                style={[
                  styles.audioRecordButton,
                  { backgroundColor: recorderState.isRecording ? theme.colors.highlight : theme.colors.surface },
                ]}
              >
                <MenceIcon
                  name={recorderState.isRecording ? 'stop' : 'mic'}
                  color={recorderState.isRecording ? theme.colors.background : theme.colors.accentRed}
                  size={17}
                />
              </Pressable>
              <TextInput
                accessibilityLabel="Escrever mensagem"
                editable={!sending && !recorderState.isRecording}
                multiline
                maxLength={4000}
                onChangeText={value => {
                  setDraft(sanitizeInput(value, { multiline: true }));
                  setQueueError('');
                }}
                onSubmitEditing={sendMessage}
                placeholder="Escreva uma mensagem..."
                placeholderTextColor={m7Theme.colors.mutedText}
                returnKeyType="send"
                style={styles.input}
                value={draft}
              />
              <GradientButton
                accessibilityLabel="Guardar mensagem"
                disabled={(!draft.trim() && !recordedAudioUri) || sending || recorderState.isRecording}
                theme={theme}
                onPress={sendMessage}
                style={styles.sendButton}
                contentStyle={styles.sendButtonGradient}
              >
                {sending
                  ? <ActivityIndicator size="small" color="#000000" />
                  : <MenceIcon name="send" color="#000000" size={18} />}
              </GradientButton>
            </View>
            {recorderState.isRecording ? (
              <Text style={styles.composerHint}>
                GRAVANDO ÁUDIO · {Math.floor(recorderState.durationMillis / 1000)} s · TOQUE PARA PARAR
              </Text>
            ) : recordedAudioUri ? (
              <View style={styles.recordedAudioRow}>
                <Text style={styles.composerHint}>ÁUDIO PRONTO PARA ENVIO LOCAL</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remover áudio gravado"
                  onPress={() => setRecordedAudioUri(null)}
                  style={styles.removeAudioButton}
                >
                  <MenceIcon name="close" color={theme.colors.mutedText} size={15} />
                </Pressable>
              </View>
            ) : (
              <Text style={styles.composerHint}>MENSAGENS E ÁUDIOS FICAM NESTE DISPOSITIVO</Text>
            )}
            {preferences.antiDelete ? (
              <Text style={styles.localOnlyHint}>ANTI-DELETE · LOCAL DEMO THREAD ONLY</Text>
            ) : null}
          </>
        </GhostMode>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    minHeight: 62,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#292731',
  },
  backButton: {
    width: 38,
    height: 42,
    justifyContent: 'center',
  },
  backGlyph: {
    color: m7Theme.colors.accentRed,
    fontSize: 34,
    lineHeight: 36,
  },
  headerIdentity: {
    flex: 1,
    marginLeft: 9,
    marginRight: 6,
  },
  name: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 14,
  },
  handle: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.8,
    marginTop: 3,
  },
  lockBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3D382F',
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeToggle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3A3543',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 7,
  },
  themeToggleActive: {
    borderColor: m7Theme.colors.accentRed,
    backgroundColor: `${m7Theme.colors.accentRed}18`,
  },
  themeToggleText: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 12,
  },
  lockGlyph: {
    color: m7Theme.colors.accentRed,
    fontSize: 17,
  },
  encryptionNotice: {
    padding: m7Theme.tokens.spacing[3],
    backgroundColor: m7Theme.tokens.colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1C1C23',
    gap: m7Theme.tokens.spacing[3],
  },
  encryptionBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  encryptionText: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  messagesContent: {
    flexGrow: 1,
    paddingHorizontal: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[4],
    paddingBottom: m7Theme.tokens.spacing[4],
    justifyContent: 'flex-end',
    gap: m7Theme.tokens.spacing[3],
  },
  privateView: {
    flex: 1,
  },
  dayDivider: {
    alignSelf: 'center',
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 1,
    marginBottom: 10,
  },
  messageRow: {
    width: '100%',
    flexDirection: 'row',
  },
  incomingRow: {
    justifyContent: 'flex-start',
  },
  outgoingRow: {
    justifyContent: 'flex-end',
  },
  messageBubble: {
    maxWidth: '82%',
    borderRadius: m7Theme.tokens.radii.card,
    paddingHorizontal: m7Theme.tokens.spacing[3],
    paddingTop: m7Theme.tokens.spacing[3],
    paddingBottom: m7Theme.tokens.spacing[3],
  },
  incomingBubble: {
    backgroundColor: '#17151E',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#302D39',
  },
  outgoingBubble: {
    backgroundColor: m7Theme.colors.highlight,
    borderBottomRightRadius: 4,
  },
  messageText: {
    color: '#F1F0F4',
    fontFamily: m7Theme.fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  audioMessage: {
    minHeight: 34,
    minWidth: 140,
    borderWidth: 1,
    borderRadius: 9,
    marginTop: 7,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  audioMessageLabel: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
  },
  outgoingText: {
    color: '#17140A',
  },
  messageMeta: {
    marginTop: 5,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  queuedLabel: {
    color: '#6E5B0B',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.3,
  },
  retainedLabel: {
    color: m7Theme.colors.crimson,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.3,
  },
  messageTime: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
  },
  outgoingTime: {
    color: '#655A24',
  },
  errorMessage: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 11,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  composer: {
    marginHorizontal: m7Theme.tokens.spacing[3],
    marginTop: m7Theme.tokens.spacing[3],
    paddingLeft: m7Theme.tokens.spacing[3],
    paddingRight: m7Theme.tokens.spacing[3],
    minHeight: 48,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#32303A',
    borderRadius: m7Theme.tokens.radii.card,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    maxHeight: 100,
    paddingTop: 11,
    paddingBottom: 11,
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.body,
    fontSize: 13,
  },
  audioRecordButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonGradient: {
    width: 36,
    height: 36,
    minHeight: 36,
    borderRadius: 18,
    paddingHorizontal: 0,
  },
  sendGlyph: {
    color: '#FFFFFF',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 22,
    lineHeight: 26,
  },
  composerHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 1,
    textAlign: 'center',
    paddingTop: 7,
    paddingBottom: 6,
  },
  recordedAudioRow: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeAudioButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localOnlyHint: {
    color: m7Theme.colors.crimson,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.6,
    textAlign: 'center',
    paddingBottom: 5,
  },
});
