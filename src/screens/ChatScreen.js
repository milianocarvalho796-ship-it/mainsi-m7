import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { GlassBackground } from '../components/Atmosphere';
import MenceIcon from '../components/MenceIcon';
import { MencePressable as Pressable } from '../components/MencePressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton } from '../components/Atmosphere';
import {
  collection,
  doc,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { ThemedText as Text, ThemedTextInput as TextInput } from '../components/ThemedText';
import { BreathingAvatar } from '../components/VideoAvatar';
import offlineQueue from '../services/storage/offlineQueue';
import { loadChatCache, saveChatCache } from '../services/storage/socialCache';
import { auth } from '../services/firebaseAuth';
import { db, firebaseDataError } from '../services/firebaseData';
import {
  removeLocalChatMedia,
  saveLocalChatMedia,
} from '../services/storage/localChatMediaStorage';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';
import {
  isValidConversationId,
  sanitizeInput,
  validateLocalUri,
  validateTextInput,
} from '../utils/validators';

const MAX_CHAT_RECORDING_MS = 60_000;

function messageTime(timestamp) {
  try {
    const date = timestamp?.toDate?.()
      || (timestamp instanceof Date ? timestamp : null)
      || (typeof timestamp === 'string' ? new Date(timestamp) : null);
    return date && !Number.isNaN(date.getTime())
      ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : 'ENVIANDO';
  } catch {
    return 'ENVIANDO';
  }
}

function AudioAttachment({ uri, theme }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={status.playing ? 'Pausar áudio' : 'Reproduzir áudio'}
      onPress={() => {
        try {
          if (status.playing) {
            player.pause();
          } else {
            player.play();
          }
        } catch (error) {
          Alert.alert('Áudio indisponível', getFriendlyErrorMessage(error, 'Não foi possível reproduzir esta mensagem de áudio.'));
        }
      }}
      style={[styles.audioAttachment, { borderColor: `${theme.colors.accentRed}55` }]}
    >
      <MenceIcon
        name={status.playing ? 'pause' : 'play'}
        color={theme.colors.accentRed}
        size={16}
      />
      <Text style={styles.audioLabel}>ÁUDIO</Text>
    </Pressable>
  );
}

function ChatMessage({ message, currentUserId, theme, onOpenAttachment }) {
  const outgoing = message.senderId === currentUserId || message.sender === 'me';
  return (
    <View style={[styles.messageRow, outgoing ? styles.outgoingRow : styles.incomingRow]}>
      <View
        style={[
          styles.messageBubble,
          outgoing
            ? [styles.outgoingBubble, { backgroundColor: theme.colors.chatBubble }]
            : [styles.incomingBubble, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }],
        ]}
      >
        {message.attachment?.type === 'image' ? (
          <Pressable
            disabled={Boolean(message.attachment.uri)}
            onPress={() => onOpenAttachment(message.attachment.url)}
          >
            <Image source={{ uri: message.attachment.uri || message.attachment.url }} style={styles.messageImage} />
          </Pressable>
        ) : null}
        {message.attachment?.type === 'audio' ? (
          <AudioAttachment uri={message.attachment.uri || message.attachment.url} theme={theme} />
        ) : null}
        {message.attachment?.type === 'text' ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Open text file ${message.attachment.name}`}
            onPress={() => onOpenAttachment(message.attachment.url)}
            style={styles.fileAttachment}
          >
            <MenceIcon name="file" color={theme.colors.accentRed} size={19} />
            <Text numberOfLines={1} style={styles.fileName}>{message.attachment.name}</Text>
            <MenceIcon name="external" color={theme.colors.mutedText} size={16} />
          </Pressable>
        ) : null}
        {message.text ? (
          <Text style={[styles.messageText, outgoing && { color: theme.colors.chatBubbleText }]}>
            {message.text}
          </Text>
        ) : null}
        <Text style={styles.messageTime}>
          {message.status === 'queued'
            ? `${message.attachment ? 'LOCAL · ' : 'AGUARDANDO · '}`
            : ''}{messageTime(message.createdAt)}
        </Text>
      </View>
    </View>
  );
}

export default function ChatScreen({ navigation, route }) {
  const { theme } = useM7Theme('chatDetail');
  const conversation = route?.params?.conversation || {
    id: 'm7-circle',
    name: 'Mence',
    initials: 'ME',
    online: false,
  };
  const currentUser = auth?.currentUser || null;
  const [messages, setMessages] = useState([]);
  const [queuedMessages, setQueuedMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [connectionState, setConnectionState] = useState(currentUser ? 'connecting' : 'signedOut');
  const [sending, setSending] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const scrollRef = useRef(null);
  const isRecordingRef = useRef(false);

  const messagesRef = useMemo(() => (
    currentUser && db && isValidConversationId(conversation.id)
      ? collection(db, 'rooms', conversation.id, 'messages')
      : null
  ), [conversation.id, currentUser]);

  useEffect(() => () => {
    if (!isRecordingRef.current) return;
    recorder.stop().catch(error => console.warn('Unable to stop chat recording:', error));
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true })
      .catch(error => console.warn('Unable to restore audio playback mode:', error));
  }, [recorder]);

  useEffect(() => {
    if (recorderState.isRecording && recorderState.durationMillis >= MAX_CHAT_RECORDING_MS) {
      toggleAudioRecording();
    }
  }, [recorderState.durationMillis, recorderState.isRecording]);

  useEffect(() => {
    let active = true;
    if (!currentUser) {
      setConnectionState('signedOut');
      setError('Entre na sua conta para conectar ao chat.');
      return undefined;
    }
    if (!messagesRef) {
      setConnectionState('error');
      setError(firebaseDataError || 'O chat está temporariamente indisponível. Tente novamente mais tarde.');
      return undefined;
    }

    setConnectionState('connecting');
    let receivedSnapshot = false;
    loadChatCache(currentUser.uid, conversation.id)
      .then(cachedMessages => {
        if (active && !receivedSnapshot) setMessages(cachedMessages);
      })
      .catch(cacheError => console.error('Unable to restore the chat cache:', cacheError));
    let unsubscribe;
    try {
      unsubscribe = onSnapshot(
        query(messagesRef, orderBy('createdAt', 'asc'), limitToLast(100)),
        snapshot => {
          if (!active) {
            return;
          }
          if (snapshot.metadata.fromCache && snapshot.empty && !receivedSnapshot) {
            return;
          }
          try {
            receivedSnapshot = true;
            const nextMessages = snapshot.docs.map(document => ({
              id: document.id,
              ...document.data(),
              ...(document.metadata.hasPendingWrites ? { status: 'sending' } : {}),
            }));
            setMessages(nextMessages);
            saveChatCache(currentUser.uid, conversation.id, nextMessages)
              .catch(cacheError => console.error('Unable to save the chat cache:', cacheError));
            setConnectionState('connected');
            setError('');
          } catch (snapshotError) {
            setConnectionState('error');
            setError(getFriendlyErrorMessage(
              snapshotError,
              'Não foi possível atualizar as mensagens. Tente novamente.',
            ));
          }
        },
        snapshotError => {
          if (!active) {
            return;
          }
          setConnectionState('error');
          setError(getFriendlyErrorMessage(
            snapshotError,
            'Chat não conectado. Verifique a rede e as permissões do Firebase.',
          ));
        },
      );
    } catch (subscriptionError) {
      setConnectionState('error');
      setError(getFriendlyErrorMessage(
        subscriptionError,
        'Não foi possível ligar ao chat. Verifique a rede e tente novamente.',
      ));
      return undefined;
    }

    return () => {
      active = false;
      try {
        unsubscribe?.();
      } catch (unsubscribeError) {
        console.error('Unable to stop chat listener:', unsubscribeError);
      }
    };
  }, [conversation.id, currentUser, messagesRef]);

  useEffect(() => {
    let active = true;
    async function readLocalQueue() {
      try {
        const queue = await offlineQueue.getAll();
        if (active) {
          setQueuedMessages(queue.filter(item =>
            item?.kind === 'chat-message' &&
            item.conversationId === conversation.id &&
            item.status === 'queued',
          ));
        }
      } catch (queueError) {
        if (active) {
          setError(getFriendlyErrorMessage(
            queueError,
            'Não foi possível ler as mensagens pendentes neste dispositivo.',
          ));
        }
      }
    }
    readLocalQueue();
    return () => {
      active = false;
    };
  }, [conversation.id]);

  async function sendText() {
    const { value: text, error: validationError } = validateTextInput(draft, {
      label: 'A mensagem',
      required: true,
      maxLength: 4000,
      multiline: true,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    if (sending) {
      return;
    }

    if (!currentUser) {
      setError('Entre na sua conta para enviar mensagens.');
      return;
    }
    if (!isValidConversationId(conversation.id)) {
      setError('Esta conversa não tem um identificador válido.');
      return;
    }
    if (!messagesRef) {
      setError(firebaseDataError || 'O chat está temporariamente indisponível. Tente novamente mais tarde.');
      return;
    }

    setSending(true);
    setError('');
    const localMessage = {
      id: `${conversation.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      kind: 'chat-message',
      conversationId: conversation.id,
      sender: 'me',
      senderId: currentUser.uid,
      text,
      status: 'queued',
      createdAt: new Date().toISOString(),
    };
    const messageRef = doc(messagesRef);
    localMessage.id = messageRef.id;
    localMessage.status = 'sending';
    setMessages(current => [...current, localMessage]);
    setDraft('');

    try {
      await setDoc(messageRef, {
        senderId: currentUser.uid,
        senderName: sanitizeInput(currentUser.displayName || currentUser.email || 'Pessoa Mence').slice(0, 80),
        text,
        attachment: null,
        createdAt: serverTimestamp(),
      });
    } catch (sendError) {
      try {
        localMessage.status = 'queued';
        await offlineQueue.enqueue(localMessage);
        setMessages(current => current.filter(message => message.id !== localMessage.id));
        setQueuedMessages(current => [...current, localMessage]);
        setError(`Mensagem guardada no dispositivo, mas ainda não enviada. ${getFriendlyErrorMessage(
          sendError,
          'Verifique a ligação à internet e tente novamente.',
        )}`);
      } catch (queueError) {
        setMessages(current => current.filter(message => message.id !== localMessage.id));
        setDraft(current => current || text);
        setError(getFriendlyErrorMessage(
          queueError,
          'A mensagem não foi enviada nem guardada. Verifique o espaço no dispositivo e tente novamente.',
        ));
      }
    } finally {
      setSending(false);
    }
  }

  async function sendAttachment(uri, name, type, mimeType) {
    if (!currentUser) {
      setError('Entre na sua conta para guardar uma mídia na conversa.');
      return;
    }
    if (!isValidConversationId(conversation.id)) {
      setError('Esta conversa não tem um identificador válido.');
      return;
    }
    if (sending) {
      return;
    }
    const uriError = validateLocalUri(uri);
    const nameResult = validateTextInput(name, {
      label: 'O nome do ficheiro',
      required: true,
      maxLength: 120,
    });
    if (
      uriError ||
      nameResult.error ||
      !['image', 'audio'].includes(type)
    ) {
      setError(uriError || nameResult.error || 'Apenas imagens e áudios podem ser guardados na conversa.');
      return;
    }

    setSending(true);
    setError('');
    let savedMedia;
    try {
      savedMedia = await saveLocalChatMedia(uri, nameResult.value, mimeType, type);
      const localMessage = {
        id: `${conversation.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind: 'chat-message',
        conversationId: conversation.id,
        sender: 'me',
        senderId: currentUser.uid,
        text: '',
        attachment: { type, ...savedMedia },
        status: 'queued',
        createdAt: new Date().toISOString(),
        time: messageTime(new Date()),
      };
      await offlineQueue.enqueue(localMessage);
      setQueuedMessages(current => [...current, localMessage]);
    } catch (attachmentError) {
      if (savedMedia?.uri) removeLocalChatMedia(savedMedia.uri);
      setError(getFriendlyErrorMessage(
        attachmentError,
        'A mídia não foi guardada. Verifique o espaço disponível neste dispositivo.',
      ));
    } finally {
      setSending(false);
    }
  }

  async function selectPhoto() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Permita o acesso à galeria para escolher uma foto.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      await sendAttachment(
        asset.uri,
        asset.fileName || `foto-${Date.now()}.jpg`,
        'image',
        asset.mimeType || 'image/jpeg',
      );
    } catch (pickerError) {
      setError(getFriendlyErrorMessage(pickerError, 'Não foi possível escolher a foto.'));
    }
  }

  async function toggleAudioRecording() {
    setRecordingError('');
    try {
      if (recorderState.isRecording) {
        await recorder.stop();
        isRecordingRef.current = false;
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        if (recorder.uri) {
          await sendAttachment(recorder.uri, `voice-${Date.now()}.m4a`, 'audio', 'audio/mp4');
        } else {
          setRecordingError('A gravação terminou sem gerar um arquivo de áudio.');
        }
        return;
      }

      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setRecordingError('Permita o acesso ao microfone para gravar áudio.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      isRecordingRef.current = true;
    } catch (recordError) {
      setRecordingError(getFriendlyErrorMessage(recordError, 'Não foi possível gravar áudio. Verifique a permissão do microfone e tente novamente.'));
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch (audioModeError) {
        setRecordingError(current => `${current} ${getFriendlyErrorMessage(audioModeError, 'Não foi possível restaurar o modo de áudio.')}`);
      }
    }
  }

  async function openAttachment(url) {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== 'https:') {
        setError('Este anexo não contém um endereço seguro válido.');
        return;
      }
      if (!(await Linking.canOpenURL(parsedUrl.toString()))) {
        setError('Não existe uma aplicação disponível para abrir este anexo.');
        return;
      }
      await Linking.openURL(parsedUrl.toString());
    } catch (openError) {
      setError(getFriendlyErrorMessage(openError, 'Não foi possível abrir o anexo.'));
    }
  }

  const allMessages = [...messages, ...queuedMessages];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: 'transparent' }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <View style={[
          styles.header,
          { borderBottomColor: theme.colors.panelBorder },
          getHeaderPresentation(theme.preferences.headerStyle, theme.colors),
        ]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to chats" onPress={() => navigation?.goBack()} style={styles.backButton}>
            <MenceIcon name="back" color={theme.colors.accentRed} size={22} />
          </Pressable>
          <BreathingAvatar initials={conversation.initials || 'ME'} size={39} wallpaperScope="chatDetail" />
          <View style={styles.headerCopy}>
            <Text style={styles.title}>{conversation.name || 'Mence'}</Text>
            <Text style={[styles.connection, { color: connectionState === 'connected' ? theme.colors.accentRed : theme.colors.highlight }]}>
              {connectionState === 'connected' ? 'CONECTADO' : connectionState === 'connecting' ? 'CONECTANDO…' : connectionState === 'signedOut' ? 'ENTRE NA SUA CONTA' : 'SEM CONEXÃO'}
            </Text>
          </View>
          <Text style={[styles.brandMark, { color: theme.colors.accentRed }]}>MENCE</Text>
        </View>

        <View style={[styles.notice, { borderColor: theme.colors.panelBorder, backgroundColor: theme.tokens.colors.surface }]}>
          <GlassBackground theme={theme} intensity={64} />
          <Text style={styles.noticeText}>MENSAGENS SINCRONIZADAS · FOTOS E ÁUDIOS NESTE DISPOSITIVO</Text>
        </View>

        <FlatList
          ref={scrollRef}
          data={allMessages}
          keyExtractor={message => message.id}
          renderItem={({ item: message }) => (
            <ChatMessage
              message={message}
              currentUserId={currentUser?.uid}
              onOpenAttachment={openAttachment}
              theme={theme}
            />
          )}
          contentContainerStyle={styles.messageList}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          initialNumToRender={16}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={connectionState === 'connected' ? (
            <Text style={styles.emptyState}>Nenhuma mensagem ainda. Inicie a conversa.</Text>
          ) : null}
        />

        {error || recordingError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error || recordingError}
          </Text>
        ) : null}

        {recorderState.isRecording ? (
          <Text style={[styles.recordingStatus, { color: theme.colors.highlight }]}>
            GRAVANDO ÁUDIO · {Math.floor(recorderState.durationMillis / 1000)}s
          </Text>
        ) : null}

        <View style={[styles.composer, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={66} />
          <View style={styles.attachmentActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Guardar foto nesta conversa" disabled={sending} onPress={selectPhoto} style={styles.attachmentButton}>
              <MenceIcon name="image" color={theme.colors.accentRed} size={19} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={recorderState.isRecording ? 'Parar gravação' : 'Gravar áudio nesta conversa'} disabled={sending} onPress={toggleAudioRecording} style={styles.attachmentButton}>
              <MenceIcon
                name={recorderState.isRecording ? 'stop' : 'mic'}
                color={recorderState.isRecording ? theme.colors.highlight : theme.colors.accentRed}
                size={18}
              />
            </Pressable>
          </View>
          <TextInput
            accessibilityLabel="Escrever mensagem"
            editable={!sending && !recorderState.isRecording}
            multiline
            maxLength={4000}
            onChangeText={value => {
              setDraft(sanitizeInput(value, { multiline: true }));
              setError('');
            }}
            onSubmitEditing={sendText}
            placeholder="Mensagem..."
            placeholderTextColor={theme.colors.mutedText}
            style={[styles.input, { color: theme.colors.text }]}
            value={draft}
          />
          <GradientButton
            accessibilityLabel={sending ? 'Enviando' : 'Enviar mensagem'}
            disabled={sending || !draft.trim()}
            theme={theme}
            onPress={sendText}
            style={styles.sendButton}
            contentStyle={styles.sendButtonGradient}
          >
            {sending
              ? <ActivityIndicator size="small" color="#000000" />
              : <MenceIcon name="send" color="#000000" size={18} />}
          </GradientButton>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  keyboard: {
    flex: 1,
  },
  header: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 9,
  },
  backButton: {
    width: 25,
    justifyContent: 'center',
  },
  backGlyph: {
    fontSize: 32,
    lineHeight: 35,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 13,
  },
  connection: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.6,
    marginTop: 3,
  },
  brandMark: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 12,
    letterSpacing: 1,
  },
  notice: {
    marginHorizontal: 12,
    marginTop: 9,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
  },
  noticeText: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  messageList: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 13,
    paddingVertical: 15,
    gap: 9,
  },
  emptyState: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    textAlign: 'center',
    paddingVertical: 30,
  },
  messageRow: {
    width: '100%',
    flexDirection: 'row',
  },
  outgoingRow: {
    justifyContent: 'flex-end',
  },
  incomingRow: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '84%',
    minWidth: 88,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  outgoingBubble: {
    borderColor: '#FFFFFF22',
    borderBottomRightRadius: 4,
  },
  incomingBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    color: '#F3F2F6',
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  messageTime: {
    color: '#95919D',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    textAlign: 'right',
    marginTop: 5,
  },
  messageImage: {
    width: 210,
    height: 190,
    borderRadius: 9,
    marginBottom: 5,
  },
  audioAttachment: {
    minWidth: 150,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    borderWidth: 1,
    borderRadius: 9,
    gap: 8,
    marginBottom: 4,
  },
  audioGlyph: {
    fontSize: 12,
  },
  audioLabel: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
  },
  fileAttachment: {
    minWidth: 145,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  fileGlyph: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
  },
  fileName: {
    flex: 1,
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
  },
  fileOpen: {
    color: m7Theme.colors.mutedText,
    fontSize: 13,
  },
  error: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
    lineHeight: 14,
    paddingHorizontal: 15,
    paddingVertical: 6,
  },
  recordingStatus: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    textAlign: 'center',
    paddingVertical: 5,
  },
  composer: {
    minHeight: 54,
    maxHeight: 132,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
    marginBottom: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderRadius: 20,
    overflow: 'hidden',
    gap: 5,
  },
  attachmentActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attachmentButton: {
    width: 30,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentGlyph: {
    fontSize: 16,
  },
  txtGlyph: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingVertical: 9,
    paddingHorizontal: 4,
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
  },
  sendButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonGradient: {
    width: 34,
    minHeight: 34,
    height: 34,
    borderRadius: 12,
    paddingHorizontal: 0,
  },
  sendGlyph: {
    color: '#FFFFFF',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 20,
  },
});
