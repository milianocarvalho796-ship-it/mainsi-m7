import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SignalSpectrum } from '../components/Atmosphere';
import GlassCard from '../components/GlassCard';
import GhostMode, { GhostModeToggle } from '../components/GhostMode';
import { BreathingAvatar } from '../components/VideoAvatar';
import { ThemedText as Text, ThemedTextInput as TextInput } from '../components/ThemedText';
import EncryptionOverlay from '../components/encryptionOverlay';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { sanitizeInput } from '../utils/validators';

const conversations = [
  {
    id: 'nova-chen',
    name: 'Nova Chen',
    handle: '@nova.exe',
    initials: 'NC',
    online: true,
    unread: 2,
    time: 'now',
    preview: 'The signal is clean. Meet you at the east gate.',
    messages: [
      { id: 'nova-1', sender: 'them', text: 'You seeing this light over the district?', time: '9:40 PM' },
      { id: 'nova-2', sender: 'me', text: 'Signal is clean on my end. Where are you?', time: '9:41 PM' },
      { id: 'nova-3', sender: 'them', text: 'The east gate. Meet you there.', time: '9:42 PM' },
    ],
  },
  {
    id: 'kai-mori',
    name: 'Kai Mori',
    handle: '@kairo_7',
    initials: 'KM',
    online: true,
    unread: 0,
    time: '4m',
    preview: 'Keys rotated. Channel is yours.',
    messages: [
      { id: 'kai-1', sender: 'them', text: 'Keys rotated. Channel is yours.', time: '9:36 PM' },
      { id: 'kai-2', sender: 'me', text: 'Copy. Keeping this channel private.', time: '9:37 PM' },
    ],
  },
  {
    id: 'mika-zero',
    name: 'Mika Zero',
    handle: '@mika.zero',
    initials: 'MZ',
    online: false,
    unread: 0,
    time: '1h',
    preview: 'Sent you the night-run playlist 🎧',
    messages: [
      { id: 'mika-1', sender: 'them', text: 'Sent you the night-run playlist 🎧', time: '8:22 PM' },
    ],
  },
  {
    id: 'ghost-unit',
    name: 'Ghost Unit',
    handle: '@ghost.unit',
    initials: 'GU',
    online: false,
    unread: 0,
    time: '3h',
    preview: 'No trace left behind. As promised.',
    messages: [
      { id: 'ghost-1', sender: 'them', text: 'No trace left behind. As promised.', time: '6:10 PM' },
    ],
  },
];

function ConversationRow({ conversation, onPress, theme }) {
  return (
    <GlassCard
      accessibilityLabel={`Open chat with ${conversation.name}`}
      onPress={onPress}
      contentStyle={styles.conversationContent}
      style={styles.conversation}
    >
      <View style={styles.avatarWrap}>
        <BreathingAvatar
          accessibilityLabel={`${conversation.name} looping avatar`}
          accentColor={
            conversation.online && !theme.preferences.ghostMode
              ? theme.colors.success
              : theme.colors.crimson
          }
          initials={conversation.initials}
          isActive={conversation.online && !theme.preferences.ghostMode}
          neonIntensity={theme.effects.neonIntensity}
          wallpaperScope="chats"
          size={46}
        />
      </View>

      <View style={styles.conversationInfo}>
        <View style={styles.nameLine}>
          <Text style={styles.name}>{conversation.name}</Text>
          <View style={styles.timeStatus}>
            {conversation.online && !theme.preferences.ghostMode && (
              <View style={[styles.statusDot, { backgroundColor: theme.colors.success }]} />
            )}
            <Text style={styles.time}>
              {theme.preferences.ghostMode ? '—' : conversation.time}
            </Text>
          </View>
        </View>
        <View style={styles.previewLine}>
          <Text numberOfLines={1} style={styles.preview}>
            {conversation.preview}
          </Text>
          {conversation.unread > 0 && <UnreadBadge count={conversation.unread} />}
        </View>
        <View style={styles.metaLine}>
          <Text style={styles.handle}>{conversation.handle}</Text>
          <View style={styles.encryptedLabel}>
            <Text style={styles.lockGlyph}>⌑</Text>
            <Text style={styles.encryptedText}>PRIVATE THREAD</Text>
          </View>
        </View>
      </View>
    </GlassCard>
  );
}

function UnreadBadge({ count }) {
  const scale = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  React.useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 280 });
  }, [scale]);

  return (
    <Animated.View
      accessibilityLabel={`${count} unread messages`}
      style={[styles.unreadBadge, animatedStyle]}
    >
      <Text style={styles.unreadCount}>{count}</Text>
    </Animated.View>
  );
}

export default function ChatsScreen({ navigation }) {
  const { theme, preferences } = useM7Theme('chats');
  const [query, setQuery] = useState('');
  const normalizedQuery = sanitizeInput(query).toLowerCase();
  const filteredConversations = conversations.filter(conversation =>
    `${conversation.name} ${conversation.handle} ${conversation.preview}`
      .toLowerCase()
      .includes(normalizedQuery),
  );

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: 'transparent' }]}
      edges={['top']}
    >
      <GlassCard
        intensity={78}
        contentStyle={styles.headerContent}
        style={[
          styles.header,
          getHeaderPresentation(theme.preferences.headerStyle, theme.colors),
        ]}
      >
        <View>
          <Text style={styles.eyebrow}>MENCE / CANAL PRIVADO</Text>
          <Text style={styles.title}>Frequência</Text>
        </View>
        <View style={styles.securePill}>
          <Text style={styles.secureGlyph}>⌑</Text>
          <Text style={styles.secureText}>NO DISPOSITIVO</Text>
        </View>
      </GlassCard>

      <GlassCard
        intensity={72}
        contentStyle={styles.securityBannerContent}
        style={styles.securityBanner}
      >
        <View style={styles.securityBadgeRow}>
          <EncryptionOverlay compact wallpaperScope="chats" />
          <GhostModeToggle compact wallpaperScope="chats" />
        </View>
        <View style={styles.securityStatusRow}>
          <View style={[styles.securityDot, { backgroundColor: theme.colors.success }]} />
          <Text style={styles.securityMessage}>
            {preferences.ghostMode
              ? 'GHOST MODE · PRESENCE HIDDEN IN THIS UI'
              : 'PRIVATE CHANNELS · LOCAL OUTBOX AVAILABLE'}
          </Text>
          <SignalSpectrum theme={theme} bars={[18, 30, 22, 38, 26, 34, 20, 32]} />
        </View>
      </GlassCard>

      <GhostMode style={styles.chatArea} wallpaperScope="chats">
        <>
          <GlassCard
            intensity={72}
            contentStyle={styles.searchContent}
            style={styles.searchBox}
          >
            <Text style={styles.searchGlyph}>⌕</Text>
            <TextInput
              accessibilityLabel="Search chats"
              maxLength={80}
              onChangeText={value => setQuery(sanitizeInput(value).slice(0, 80))}
              placeholder="Search contacts or messages"
              placeholderTextColor={m7Theme.colors.mutedText}
              returnKeyType="search"
              style={styles.searchInput}
              value={query}
            />
          </GlassCard>

          <View style={styles.listHeading}>
            <Text style={styles.listTitle}>CONVERSAS ATIVAS</Text>
            <Text style={[styles.onlineCount, { color: preferences.ghostMode ? theme.colors.accentRed : theme.colors.success }]}>
              {preferences.ghostMode
                ? 'GHOST MODE'
                : `${conversations.filter(conversation => conversation.online).length} ONLINE`}
            </Text>
          </View>

          <FlatList
            data={filteredConversations}
            keyExtractor={conversation => conversation.id}
            renderItem={({ item: conversation }) => (
              <ConversationRow
                conversation={conversation}
                theme={theme}
                onPress={() => navigation.navigate('ChatDetail', { conversation })}
              />
            )}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
            removeClippedSubviews
            ListEmptyComponent={(
              <Text style={styles.emptyState}>NO SIGNALS MATCH THAT SEARCH</Text>
            )}
          />

          <View style={styles.queueFooter}>
            <View style={styles.queueDot} />
            <Text style={styles.queueFooterText}>OFFLINE MESSAGE QUEUE READY</Text>
          </View>
        </>
      </GhostMode>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    marginHorizontal: 16,
    marginTop: 4,
    paddingHorizontal: m7Theme.tokens.spacing[4],
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  title: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 25,
    marginTop: 4,
  },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#4A1A22',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  secureGlyph: {
    color: m7Theme.colors.accentRed,
    fontSize: 13,
  },
  secureText: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1,
  },
  securityBanner: {
    marginHorizontal: 18,
    marginTop: 8,
    padding: m7Theme.tokens.spacing[3],
  },
  securityBannerContent: {
    gap: m7Theme.tokens.spacing[3],
  },
  securityBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  securityStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 2,
  },
  securityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: m7Theme.colors.success,
    shadowColor: m7Theme.colors.success,
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  securityMessage: {
    flex: 1,
    color: '#D7D9E0',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
    letterSpacing: 0.7,
  },
  chatArea: {
    flex: 1,
  },
  searchBox: {
    height: 44,
    marginHorizontal: 18,
    marginTop: m7Theme.tokens.spacing[3],
    paddingHorizontal: m7Theme.tokens.spacing[3],
    paddingVertical: 0,
  },
  searchContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchGlyph: {
    color: m7Theme.colors.mutedText,
    fontSize: 20,
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.body,
    fontSize: 13,
  },
  listHeading: {
    marginHorizontal: 20,
    marginTop: m7Theme.tokens.spacing[4],
    marginBottom: m7Theme.tokens.spacing[3],
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  onlineCount: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: m7Theme.tokens.spacing[3],
    gap: 11,
  },
  conversation: {
    minHeight: 104,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: 'rgba(27,29,37,0.82)',
    borderColor: 'rgba(255,255,255,0.14)',
    shadowOpacity: 0.34,
    shadowRadius: 20,
  },
  conversationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarWrap: {
    width: 50,
    height: 50,
    justifyContent: 'center',
  },
  conversationInfo: {
    flex: 1,
    marginLeft: 12,
  },
  nameLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 15,
  },
  time: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
  },
  timeStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    shadowColor: m7Theme.colors.success,
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 3,
  },
  handle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    marginTop: 2,
  },
  previewLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  preview: {
    color: '#F0F1F4',
    fontFamily: m7Theme.fonts.body,
    fontSize: 12,
    flex: 1,
    marginRight: 8,
  },
  metaLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 7,
  },
  unreadBadge: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: m7Theme.colors.accentRed,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadCount: {
    color: m7Theme.colors.background,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
  },
  encryptedLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockGlyph: {
    color: m7Theme.colors.accentRed,
    fontSize: 10,
  },
  encryptedText: {
    color: '#B84D5E',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.7,
  },
  emptyState: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 10,
    letterSpacing: 1,
    textAlign: 'center',
    paddingVertical: 40,
  },
  queueFooter: {
    minHeight: 38,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#282630',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  queueDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: m7Theme.colors.accentRed,
  },
  queueFooterText: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 1,
  },
});
