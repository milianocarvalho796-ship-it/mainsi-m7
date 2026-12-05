import React, { useEffect, useRef, useState } from 'react';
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
        accessibilityLabel={onLongPress ? 'Long press to simulate local message removal' : undefined}
        delayLongPress={450}
        disabled={!onLongPress}
        onLongPress={onLongPress}
        style={[styles.messageBubble, outgoing ? styles.outgoingBubble : styles.incomingBubble, outgoingThemeStyle]}
      >
        <Text
          style={[
            styles.messageText,
            outgoing && styles.outgoingText,
            outgoing && { color: theme.colors.chatBubbleText },
          ]}
        >
          {message.text}
        </Text>
        <View style={styles.messageMeta}>
          {message.status === 'retained' && (
            <Text style={styles.retainedLabel}>RETAINED · </Text>
          )}
          {message.status === 'queued' && (
            <Text style={styles.queuedLabel}>QUEUED · </Text>
          )}
          <Text style={[styles.messageTime, outgoing && styles.outgoingTime]}>{message.time}</Text>
        </View>
      </Pressable>
    </View>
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
  const scrollViewRef = useRef(null);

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

  async function sendMessage() {
    const { value: text, error: validationError } = validateTextInput(draft, {
      label: 'A mensagem',
      required: true,
      maxLength: 4000,
      multiline: true,
    });
    if (validationError) {
      setQueueError(validationError);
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
                ? 'GHOST MODE · PRESENCE HIDDEN'
                : conversation.online
                  ? 'ONLINE · PRIVATE CHANNEL'
                  : 'PRIVATE CHANNEL · OFFLINE READY'}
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
          <Text style={styles.encryptionText}>LOCAL OUTBOX · SYNC SERVICE NOT CONNECTED</Text>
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
              <Text style={styles.dayDivider}>TODAY · PRIVATE TRANSMISSION</Text>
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
              <TextInput
                accessibilityLabel="Write a secure message"
                editable={!sending}
                multiline
                maxLength={4000}
                onChangeText={value => {
                  setDraft(sanitizeInput(value, { multiline: true }));
                  setQueueError('');
                }}
                onSubmitEditing={sendMessage}
                placeholder="Write a message..."
                placeholderTextColor={m7Theme.colors.mutedText}
                returnKeyType="send"
                style={styles.input}
                value={draft}
              />
              <GradientButton
                accessibilityLabel="Queue message"
                disabled={!draft.trim() || sending}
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
            <Text style={styles.composerHint}>SAVED TO THIS DEVICE · SYNC SERVICE NOT CONNECTED</Text>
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
  localOnlyHint: {
    color: m7Theme.colors.crimson,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.6,
    textAlign: 'center',
    paddingBottom: 5,
  },
});
