import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { VideoView, useVideoPlayer } from 'expo-video';
import { ThemedText as Text } from '../components/ThemedText';
import VideoAvatar from '../components/VideoAvatar';
import m7Theme, { getHeaderPresentation } from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';
import { getFriendlyErrorMessage } from '../utils/errorMessages';
import { sanitizeInput, validateLocalUri, validateTextInput } from '../utils/validators';
import { auth } from '../services/firebaseAuth';
import {
  createPostComment,
  publishTextPost,
  setPostLike,
  setPostInteraction,
  setProfileFollow,
  subscribeToFollow,
  subscribeToPostInteraction,
  subscribeToPosts,
} from '../services/profileBadges';

const microPosts = [
  {
    id: 'signal-01',
    initials: 'NV',
    handle: '@nova.exe',
    time: '2m',
    text: 'City lights hit different when the whole grid is yours. Stay electric. ⚡',
    likes: 128,
    replies: 14,
  },
  {
    id: 'signal-02',
    initials: 'K7',
    handle: '@kairo_7',
    time: '18m',
    text: 'Reminder from the underground: protect your peace like it is encrypted.',
    likes: 86,
    replies: 9,
  },
];

const initialStories = [
  { id: 'mika', name: 'Mika Zero', initials: 'MZ', color: m7Theme.colors.crimson },
  { id: 'nova', name: 'Nova Chen', initials: 'NC', color: m7Theme.colors.accentRed },
  { id: 'kairo', name: 'Kai Mori', initials: 'KM', color: m7Theme.colors.highlight },
  { id: 'ghost', name: 'Ghost Unit', initials: 'GU', color: m7Theme.colors.crimson },
];

function AudioTrackPlayer({ uri, title, theme }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);

  return (
    <View style={[styles.trackPlayer, { borderColor: theme.colors.panelBorder, backgroundColor: theme.colors.background }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={status.playing ? `Pause ${title}` : `Play ${title}`}
        onPress={() => {
          try {
            if (status.playing) {
              player.pause();
            } else {
              player.play();
            }
          } catch (error) {
            Alert.alert('Áudio indisponível', getFriendlyErrorMessage(error, 'Não foi possível reproduzir este áudio.'));
          }
        }}
        style={[styles.trackPlay, { backgroundColor: theme.colors.accentRed }]}
      >
        <Text style={[styles.trackPlayGlyph, { color: theme.colors.background }]}>
          {status.playing ? 'Ⅱ' : '▶'}
        </Text>
      </Pressable>
      <View style={styles.trackDetails}>
        <Text numberOfLines={1} style={styles.trackTitle}>{title}</Text>
        <Text style={styles.trackSubtitle}>LOCAL AUDIO · DEVICE PLAYBACK</Text>
      </View>
      <Text style={[styles.trackNote, { color: theme.colors.crimson }]}>♫</Text>
    </View>
  );
}

function StoryVideo({ uri }) {
  const player = useVideoPlayer(uri, videoPlayer => {
    videoPlayer.loop = true;
    videoPlayer.muted = false;
    try {
      videoPlayer.play();
    } catch (error) {
      Alert.alert('Vídeo indisponível', getFriendlyErrorMessage(error, 'Não foi possível reproduzir este Story.'));
    }
  });
  return (
    <VideoView
      allowsPictureInPicture={false}
      contentFit="contain"
      nativeControls
      player={player}
      style={styles.storyModalImage}
    />
  );
}

function PostVideo({ uri, style }) {
  const player = useVideoPlayer(uri, videoPlayer => {
    videoPlayer.loop = true;
    videoPlayer.muted = false;
  });
  return (
    <VideoView
      allowsPictureInPicture={false}
      contentFit="cover"
      nativeControls
      player={player}
      style={[styles.userPostImage, style]}
    />
  );
}

function Avatar({ initials, variant = 'green', size = 38 }) {
  const { theme } = useM7Theme('feed');
  return (
    <VideoAvatar
      initials={initials}
      accentColor={variant === 'purple' ? theme.colors.crimson : theme.colors.accentRed}
      neonIntensity={theme.effects.neonIntensity}
      wallpaperScope="feed"
      size={size}
    />
  );
}

function LikeButton({ liked, count, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={liked ? 'Unlike post' : 'Like post'}
      accessibilityState={{ selected: liked }}
      onPress={onPress}
      style={styles.action}
    >
      <Text style={[styles.actionIcon, liked && styles.likedIcon]}>{liked ? '♥' : '♡'}</Text>
      <Text style={[styles.actionCount, liked && styles.likedText]}>
        {count + (liked ? 1 : 0)}
      </Text>
    </Pressable>
  );
}

function MicroPost({ post, liked, onLike, theme }) {
  return (
    <View style={[styles.postCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
      <View style={styles.postHeader}>
        <Avatar initials={post.initials} />
        <View style={styles.identity}>
          <Text style={styles.handle}>{post.handle}</Text>
          <Text style={styles.timestamp}>{post.time} ago · SIGNAL</Text>
        </View>
        <Text style={styles.more}>···</Text>
      </View>
      <Text style={styles.postText}>{post.text}</Text>
      <View style={styles.postFooter}>
        <LikeButton liked={liked} count={post.likes} onPress={onLike} />
        <View style={styles.action}>
          <Text style={styles.actionIcon}>↩</Text>
          <Text style={styles.actionCount}>{post.replies}</Text>
        </View>
        <Text style={styles.signalTag}>#CYBERNOTES</Text>
      </View>
    </View>
  );
}

function FeaturedPost({ liked, onLike, theme }) {
  return (
    <View style={[styles.featuredCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
      <View style={styles.featuredHeader}>
        <Avatar initials="NX" variant="purple" />
        <View style={styles.identity}>
          <Text style={styles.handle}>@neon.archive</Text>
          <Text style={styles.timestamp}>Yesterday · NIGHT TRANSMISSION</Text>
        </View>
        <Text style={styles.more}>···</Text>
      </View>

      <View style={[styles.featuredMedia, { backgroundColor: theme.tokens.colors.bg }]}>
        <View style={styles.mediaOrbit} />
        <View style={styles.mediaRing} />
        <View style={styles.mediaHorizon} />
        <View style={styles.mediaCopy}>
          <Text style={styles.mediaKicker}>M7 CITY STUDIES / 008</Text>
          <Text style={styles.mediaTitle}>AFTER{'\n'}DARK</Text>
          <Text style={styles.mediaCaption}>NEON DISTRICT · 02:41 AM</Text>
        </View>
        <View style={styles.mediaPlay}>
          <Text style={styles.playGlyph}>▶</Text>
        </View>
      </View>

      <Text style={styles.featuredText}>
        Last train, first light. A little transmission from the edge of the city.
      </Text>
      <View style={styles.featuredFooter}>
        <LikeButton liked={liked} count={342} onPress={onLike} />
        <View style={styles.action}>
          <Text style={styles.actionIcon}>↩</Text>
          <Text style={styles.actionCount}>28</Text>
        </View>
        <Text style={styles.mediaTag}>MEDIA · 0:18</Text>
      </View>
    </View>
  );
}

function FollowButton({ targetUid, currentUid, theme }) {
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [followError, setFollowError] = useState('');

  useEffect(() => subscribeToFollow(
    targetUid,
    currentUid,
    value => {
      setFollowing(value);
      setFollowError('');
    },
    error => setFollowError(getFriendlyErrorMessage(error, 'Não foi possível carregar o estado de seguimento.')),
  ), [targetUid, currentUid]);

  if (!targetUid || targetUid === currentUid) return null;

  async function toggleFollow() {
    if (busy) return;
    setBusy(true);
    try {
      await setProfileFollow(targetUid, !following);
    } catch (error) {
      Alert.alert('Não foi possível atualizar', getFriendlyErrorMessage(error, 'Tente seguir novamente mais tarde.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: following, disabled: busy }}
        disabled={busy}
        onPress={toggleFollow}
        style={[styles.followButton, { borderColor: following ? theme.colors.panelBorder : theme.colors.accentRed }]}
      >
        <Text style={[styles.followText, { color: following ? theme.colors.mutedText : theme.colors.accentRed }]}>
          {following ? 'SEGUINDO' : '+ SEGUIR'}
        </Text>
      </Pressable>
      {followError ? (
        <Text accessibilityRole="alert" style={[styles.followError, { color: theme.colors.highlight }]}>
          {followError}
        </Text>
      ) : null}
    </View>
  );
}

function NetworkPost({ post, currentUid, theme, onComment, onShare }) {
  const [liked, setLiked] = useState(false);
  const [interactionError, setInteractionError] = useState('');

  useEffect(() => subscribeToPostInteraction(
    post.id,
    'likes',
    currentUid,
    setLiked,
    error => setInteractionError(getFriendlyErrorMessage(error, 'Não foi possível carregar as interações.')),
  ), [post.id, currentUid]);

  async function toggleLike() {
    try {
      setInteractionError('');
      await setPostLike(post.id, !liked);
    } catch (error) {
      setInteractionError(getFriendlyErrorMessage(error, 'Não foi possível registrar a curtida.'));
    }
  }

  return (
    <View style={[styles.postCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
      <View style={styles.postHeader}>
        <Avatar initials={(post.authorName || 'M7').slice(0, 2).toUpperCase()} />
        <View style={styles.identity}>
          <Text style={styles.handle}>{post.authorName || 'M7 OPERATIVE'}</Text>
          <Text style={styles.timestamp}>M7 NETWORK · LIVE POST</Text>
        </View>
        <FollowButton targetUid={post.ownerUid} currentUid={currentUid} theme={theme} />
      </View>
      <Text style={styles.postText}>{post.text}</Text>
      <View style={styles.postFooter}>
        <LikeButton liked={liked} count={post.likeCount || 0} onPress={toggleLike} />
        <Pressable accessibilityRole="button" onPress={() => onComment(post)} style={styles.action}>
          <Text style={styles.actionIcon}>↩</Text>
          <Text style={styles.actionCount}>{post.commentCount || 0}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => onShare(post)} style={styles.action}>
          <Text style={styles.actionIcon}>↗</Text>
          <Text style={styles.actionCount}>{post.shareCount || 0}</Text>
        </Pressable>
      </View>
      {interactionError ? <Text accessibilityRole="alert" style={styles.draftError}>{interactionError}</Text> : null}
    </View>
  );
}

export default function FeedScreen() {
  const { theme } = useM7Theme('feed');
  const currentUid = auth?.currentUser?.uid || '';
  const [likedPosts, setLikedPosts] = useState({});
  const [activeStream, setActiveStream] = useState('x');
  const [stories, setStories] = useState(initialStories);
  const [activeStory, setActiveStory] = useState(null);
  const [draft, setDraft] = useState('');
  const [draftMedia, setDraftMedia] = useState(null);
  const [draftError, setDraftError] = useState('');
  const [userPosts, setUserPosts] = useState([]);
  const [networkPosts, setNetworkPosts] = useState([]);
  const [networkError, setNetworkError] = useState('');
  const [commentPost, setCommentPost] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [track, setTrack] = useState(null);

  useEffect(() => subscribeToPosts(
    setNetworkPosts,
    error => setNetworkError(getFriendlyErrorMessage(error, 'O feed de rede está temporariamente indisponível.')),
  ), []);

  function toggleLike(id) {
    setLikedPosts(current => ({ ...current, [id]: !current[id] }));
  }

  async function addStory() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setDraftError('Permita o acesso à galeria para escolher uma mídia de Story.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.9,
      });
      if (result.canceled || !result.assets?.[0]) {
        return;
      }
      const asset = result.assets[0];
      const uriError = validateLocalUri(asset.uri);
      if (uriError) {
        setDraftError(uriError);
        return;
      }
      setStories(current => [
        { id: `own-${Date.now()}`, name: 'Seu Story', initials: 'M7', color: theme.colors.accentRed, uri: asset.uri, type: asset.type },
        ...current,
      ]);
      setDraftError('');
    } catch (error) {
      setDraftError(getFriendlyErrorMessage(error, 'Não foi possível adicionar o Story. Verifique as permissões da galeria.'));
    }
  }

  async function choosePostMedia() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setDraftError('Permita o acesso à galeria para anexar uma foto ou vídeo ao post.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.9,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const uriError = validateLocalUri(asset.uri);
        if (uriError) {
          setDraftError(uriError);
          return;
        }
        setDraftMedia({ uri: asset.uri, type: asset.type === 'video' ? 'video' : 'image' });
        setDraftError('');
      }
    } catch (error) {
      setDraftError(getFriendlyErrorMessage(error, 'Não foi possível selecionar a mídia. Verifique as permissões da galeria.'));
    }
  }

  async function chooseAudioTrack() {
    try {
      const result = await File.pickFileAsync({ mimeTypes: ['audio/*'] });
      if (result.canceled) {
        return;
      }
      const uriError = validateLocalUri(result.result?.uri);
      const titleResult = validateTextInput(result.result?.name || 'Audio track', {
        label: 'O nome da faixa',
        required: true,
        maxLength: 120,
      });
      if (uriError || titleResult.error) {
        setDraftError(uriError || titleResult.error);
        return;
      }
      setTrack({
        uri: result.result.uri,
        title: titleResult.value,
      });
      setDraftError('');
    } catch (error) {
      setDraftError(getFriendlyErrorMessage(error, 'Não foi possível selecionar o áudio neste dispositivo.'));
    }
  }

  async function publishPost() {
    const textResult = validateTextInput(draft, {
      label: 'A publicação',
      maxLength: 2000,
      multiline: true,
    });
    if (textResult.error) {
      setDraftError(textResult.error);
      return;
    }
    if (draftMedia && validateLocalUri(draftMedia.uri)) {
      setDraftError('A mídia selecionada não é um ficheiro local válido.');
      return;
    }
    if (track && validateLocalUri(track.uri)) {
      setDraftError('A faixa selecionada não é um ficheiro local válido.');
      return;
    }
    if (!textResult.value && !draftMedia && !track) {
      setDraftError('Escreva uma nota ou adicione uma mídia antes de publicar.');
      return;
    }
    const localPost = {
      id: `m7-${Date.now()}`,
      text: textResult.value,
      media: draftMedia,
      track,
      time: 'now',
    };
    let publishError = '';
    if (!draftMedia && !track) {
      try {
        await publishTextPost(textResult.value);
      } catch (error) {
        setUserPosts(current => [localPost, ...current]);
        publishError = getFriendlyErrorMessage(error, 'Publicação guardada apenas neste dispositivo.');
      }
    } else {
      setUserPosts(current => [localPost, ...current]);
    }
    setDraft('');
    setDraftMedia(null);
    setTrack(null);
    setDraftError(publishError);
  }

  async function submitComment() {
    const text = commentDraft.trim();
    if (!commentPost || !text || text.length > 1000 || commentBusy) {
      setCommentError('Escreva um comentário com até 1.000 caracteres.');
      return;
    }
    setCommentBusy(true);
    setCommentError('');
    try {
      await createPostComment(commentPost.id, text);
      setCommentPost(null);
      setCommentDraft('');
    } catch (error) {
      setCommentError(getFriendlyErrorMessage(error, 'Não foi possível publicar o comentário.'));
    } finally {
      setCommentBusy(false);
    }
  }

  async function sharePost(post) {
    try {
      const result = await Share.share({ message: post.text });
      if (result.action !== Share.dismissedAction) {
        await setPostInteraction(post.id, 'shares', true);
      }
    } catch (error) {
      Alert.alert('Não foi possível partilhar', getFriendlyErrorMessage(error, 'Tente novamente mais tarde.'));
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.tokens.colors.bg }]}>
      <View style={[styles.topBar, getHeaderPresentation(theme.preferences.headerStyle, theme.colors)]}>
        <View>
          <Text style={[styles.eyebrow, { color: theme.colors.accentRed }]}>Mence. / @voce.mence</Text>
          <Text style={styles.screenTitle}>Feed</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      </View>

      <View style={styles.storiesSection}>
        <Text style={[styles.storiesHeading, { color: theme.colors.mutedText }]}>STORIES · M7 CIRCLE</Text>
        <ScrollView
          horizontal
          contentContainerStyle={styles.storiesRow}
          showsHorizontalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a Story from this device"
            onPress={addStory}
            style={styles.storyItem}
          >
            <View style={[styles.storyRing, { borderColor: theme.colors.panelBorder }]}>
              <View style={[styles.storyAvatar, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.addStoryGlyph, { color: theme.colors.accentRed }]}>＋</Text>
              </View>
            </View>
            <Text numberOfLines={1} style={styles.storyName}>Seu Story</Text>
          </Pressable>
          {stories.map(story => (
            <Pressable
              key={story.id}
              accessibilityRole="button"
              accessibilityLabel={`View Story by ${story.name}`}
              onPress={() => setActiveStory(story)}
              style={styles.storyItem}
            >
              <View style={[styles.storyRing, { borderColor: story.color }]}>
                <View style={[styles.storyAvatar, { backgroundColor: theme.colors.surface }]}>
                  {story.uri && story.type !== 'video' ? (
                    <Image source={{ uri: story.uri }} style={styles.storyImage} />
                  ) : (
                    <Text style={[styles.storyInitials, { color: story.color }]}>{story.initials}</Text>
                  )}
                </View>
              </View>
              <Text numberOfLines={1} style={styles.storyName}>{story.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.feedTabs}>
        {[
          { id: 'x', label: 'X STREAM' },
          { id: 'facebook', label: 'FACEBOOK' },
        ].map(stream => (
          <Pressable
            key={stream.id}
            accessibilityRole="button"
            accessibilityState={{ selected: activeStream === stream.id }}
            onPress={() => setActiveStream(stream.id)}
            style={[
              styles.feedTab,
              activeStream === stream.id && {
                borderBottomColor: theme.colors.accentRed,
              },
            ]}
          >
            <Text
              style={[
                activeStream === stream.id ? styles.activeFeedTabText : styles.inactiveFeedTab,
                activeStream === stream.id && { color: theme.colors.accentRed },
              ]}
            >
              {stream.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.composer, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <TextInput
            accessibilityLabel="Write a feed post"
            multiline
            maxLength={2000}
            onChangeText={value => {
              setDraft(sanitizeInput(value, { multiline: true }));
              setDraftError('');
            }}
            placeholder="Share a signal with your circle..."
            placeholderTextColor={theme.colors.mutedText}
            style={[styles.composerInput, { color: theme.colors.text }]}
            value={draft}
          />
          {draftMedia ? (
            <View style={styles.draftPreview}>
              {draftMedia.type === 'video' ? (
                <PostVideo uri={draftMedia.uri} style={styles.draftVideo} />
              ) : (
                <Image source={{ uri: draftMedia.uri }} style={styles.draftImage} />
              )}
              <Pressable accessibilityRole="button" onPress={() => setDraftMedia(null)} style={styles.removeMediaButton}>
                <Text style={styles.removeMediaText}>×</Text>
              </Pressable>
            </View>
          ) : null}
          {track ? (
            <Text style={[styles.selectedTrack, { color: theme.colors.accentRed }]}>
              ♫ {track.title}
            </Text>
          ) : null}
          <View style={styles.composerActions}>
            <View style={styles.attachActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Attach photo or video to post" onPress={choosePostMedia} style={styles.attachButton}>
                <Text style={[styles.attachGlyph, { color: theme.colors.crimson }]}>▧</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Choose audio track" onPress={chooseAudioTrack} style={styles.attachButton}>
                <Text style={[styles.attachGlyph, { color: theme.colors.accentRed }]}>♫</Text>
              </Pressable>
            </View>
            <Pressable accessibilityRole="button" onPress={publishPost} style={[styles.publishButton, { backgroundColor: theme.colors.accentRed }]}>
              <Text style={[styles.publishText, { color: theme.colors.background }]}>POST</Text>
            </Pressable>
          </View>
          {draftError ? <Text accessibilityRole="alert" style={styles.draftError}>{draftError}</Text> : null}
        </View>

        {activeStream === 'x' ? (
          <>
            {networkError ? <Text accessibilityRole="alert" style={styles.draftError}>{networkError}</Text> : null}
            {networkPosts.length > 0 ? (
              <Text style={[styles.sectionLabel, { color: theme.colors.accentRed }]}>M7 NETWORK · LIVE / {networkPosts.length}</Text>
            ) : null}
            {networkPosts.map(post => (
              <NetworkPost
                key={post.id}
                post={post}
                currentUid={currentUid}
                theme={theme}
                onComment={selectedPost => {
                  setCommentPost(selectedPost);
                  setCommentDraft('');
                  setCommentError('');
                }}
                onShare={sharePost}
              />
            ))}
            <Text style={[styles.sectionLabel, { color: theme.colors.accentRed }]}>
              X-STYLE MICRO NOTES <Text style={styles.sectionCount}>/ {microPosts.length}</Text>
            </Text>
            {microPosts.map(post => (
              <MicroPost
                key={post.id}
                post={post}
                theme={theme}
                liked={Boolean(likedPosts[post.id])}
                onLike={() => toggleLike(post.id)}
              />
            ))}
            {userPosts.map(post => (
              <View key={post.id} style={[styles.postCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
                <View style={styles.postHeader}>
                  <Avatar initials="M7" size={38} />
                  <View style={styles.identity}>
                    <Text style={styles.handle}>@voce.mence</Text>
                    <Text style={styles.timestamp}>Agora · M7 SIGNAL</Text>
                  </View>
                </View>
                {post.text ? <Text style={styles.postText}>{post.text}</Text> : null}
                {post.media?.type === 'image' ? (
                  <Image source={{ uri: post.media.uri }} style={styles.userPostImage} />
                ) : post.media?.type === 'video' ? (
                  <PostVideo uri={post.media.uri} />
                ) : null}
                {post.track ? (
                  <AudioTrackPlayer uri={post.track.uri} title={post.track.title} theme={theme} />
                ) : null}
              </View>
            ))}
          </>
        ) : (
          <>
            <Text style={[styles.sectionLabel, { color: theme.colors.accentRed }]}>
              FACEBOOK-STYLE MEDIA STREAM
            </Text>
            <FeaturedPost
              liked={Boolean(likedPosts.featured)}
              onLike={() => toggleLike('featured')}
              theme={theme}
            />
            <View style={[styles.postCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
              <View style={styles.postHeader}>
                <Avatar initials="K7" size={38} />
                <View style={styles.identity}>
                  <Text style={styles.handle}>@kairo_7</Text>
                  <Text style={styles.timestamp}>2 hours ago · COMMUNITY</Text>
                </View>
              </View>
              <Text style={styles.featuredText}>
                Night market finds. New routes, old friends, and a skyline that never sleeps.
              </Text>
              <View style={styles.communityMedia}>
                <Text style={styles.mediaKicker}>COMMUNITY ALBUM / 04</Text>
                <Text style={styles.mediaTitle}>NIGHT{'\n'}MARKET</Text>
              </View>
              <LikeButton
                liked={Boolean(likedPosts.community)}
                count={96}
                onPress={() => toggleLike('community')}
              />
            </View>
          </>
        )}
        <Text style={styles.endOfFeed}>YOU'RE CAUGHT UP · STAY ELECTRIC</Text>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setActiveStory(null)}
        transparent
        visible={Boolean(activeStory)}
      >
        <Pressable style={styles.storyModalBackdrop} onPress={() => setActiveStory(null)}>
          <View style={[styles.storyModalCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
            <Text style={[styles.storyModalLabel, { color: theme.colors.accentRed }]}>
              {activeStory?.name} · M7 STORY
            </Text>
            {activeStory?.uri && activeStory.type !== 'video' ? (
              <Image source={{ uri: activeStory.uri }} style={styles.storyModalImage} />
            ) : activeStory?.uri && activeStory.type === 'video' ? (
              <StoryVideo uri={activeStory.uri} />
            ) : (
              <Text style={styles.storyModalCopy}>STORY SIGNAL</Text>
            )}
            <Text style={styles.storyModalHint}>STORY VIEW · LOCAL PREVIEW</Text>
          </View>
        </Pressable>
      </Modal>
      <Modal
        animationType="slide"
        onRequestClose={() => setCommentPost(null)}
        transparent
        visible={Boolean(commentPost)}
      >
        <View style={styles.commentModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar comentário"
            onPress={() => setCommentPost(null)}
            style={styles.commentModalScrim}
          />
          <View style={[styles.commentModalCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
            <Text style={[styles.commentModalTitle, { color: theme.colors.accentRed }]}>RESPONDER À PUBLICAÇÃO</Text>
            <TextInput
              accessibilityLabel="Comentário"
              autoFocus
              maxLength={1000}
              multiline
              onChangeText={value => {
                setCommentDraft(sanitizeInput(value, { multiline: true }));
                setCommentError('');
              }}
              placeholder="Escreva um comentário..."
              placeholderTextColor={theme.colors.mutedText}
              style={[styles.commentInput, { color: theme.colors.text, borderColor: theme.colors.panelBorder }]}
              value={commentDraft}
            />
            {commentError ? <Text accessibilityRole="alert" style={styles.draftError}>{commentError}</Text> : null}
            <View style={styles.commentActions}>
              <Pressable accessibilityRole="button" onPress={() => setCommentPost(null)} style={styles.commentCancel}>
                <Text style={[styles.commentCancelText, { color: theme.colors.mutedText }]}>CANCELAR</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: commentBusy || !commentDraft.trim() }}
                disabled={commentBusy || !commentDraft.trim()}
                onPress={submitComment}
                style={[styles.commentSubmit, { backgroundColor: theme.colors.accentRed }]}
              >
                <Text style={[styles.commentSubmitText, { color: theme.colors.background }]}>
                  {commentBusy ? 'ENVIANDO…' : 'ENVIAR'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: m7Theme.tokens.colors.bg,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storiesSection: {
    paddingTop: 1,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#27242E',
  },
  storiesHeading: {
    paddingHorizontal: 20,
    paddingBottom: 7,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 1,
  },
  storiesRow: {
    paddingHorizontal: 16,
    gap: 12,
  },
  storyItem: {
    width: 58,
    alignItems: 'center',
    gap: 4,
  },
  storyRing: {
    width: 48,
    height: 48,
    padding: 2,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatar: {
    width: 40,
    height: 40,
    borderRadius: 13,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyImage: {
    width: '100%',
    height: '100%',
  },
  storyInitials: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 11,
  },
  addStoryGlyph: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 20,
  },
  storyName: {
    maxWidth: 58,
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    textAlign: 'center',
  },
  composer: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  composerInput: {
    minHeight: 40,
    maxHeight: 100,
    padding: 0,
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
    textAlignVertical: 'top',
  },
  composerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attachActions: {
    flexDirection: 'row',
    gap: 12,
  },
  attachButton: {
    minWidth: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachGlyph: {
    fontSize: 17,
  },
  publishButton: {
    minWidth: 67,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  draftPreview: {
    width: 70,
    height: 70,
    borderRadius: 9,
    overflow: 'hidden',
  },
  draftImage: {
    width: '100%',
    height: '100%',
  },
  draftVideo: {
    width: 70,
    height: 70,
    borderRadius: 9,
  },
  removeMediaButton: {
    position: 'absolute',
    right: 3,
    top: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#050406CC',
  },
  removeMediaText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 18,
  },
  draftError: {
    color: '#FF8B8B',
    fontFamily: m7Theme.fonts.body,
    fontSize: 8,
  },
  selectedTrack: {
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
  },
  userPostImage: {
    height: 190,
    borderRadius: 10,
    marginTop: 10,
    backgroundColor: '#17151E',
  },
  trackPlayer: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 11,
    gap: 9,
  },
  trackPlay: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackPlayGlyph: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 12,
  },
  trackDetails: {
    flex: 1,
    gap: 3,
  },
  trackTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
  },
  trackSubtitle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.5,
  },
  trackNote: {
    fontSize: 18,
  },
  storyModalBackdrop: {
    flex: 1,
    backgroundColor: '#000000CC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  storyModalCard: {
    width: '100%',
    maxWidth: 360,
    minHeight: 400,
    padding: 16,
    borderRadius: m7Theme.tokens.radii.card,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  storyModalLabel: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  storyModalImage: {
    flex: 1,
    marginVertical: 16,
    borderRadius: 13,
  },
  storyModalCopy: {
    flex: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 22,
  },
  storyModalHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.8,
  },
  eyebrow: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 2,
  },
  screenTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 23,
    marginTop: 4,
  },
  liveBadge: {
    borderWidth: 1,
    borderColor: '#4A1A22',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: m7Theme.colors.accentRed,
  },
  liveText: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  feedTabs: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#27242E',
    paddingHorizontal: 20,
    gap: 26,
  },
  feedTab: {
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeFeedTabText: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  inactiveFeedTab: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 10,
    letterSpacing: 1,
    paddingBottom: 12,
  },
  communityMedia: {
    height: 150,
    marginVertical: m7Theme.tokens.spacing[3],
    padding: m7Theme.tokens.spacing[3],
    borderRadius: 10,
    backgroundColor: '#17090C',
    justifyContent: 'center',
  },
  feedContent: {
    paddingHorizontal: 16,
    paddingTop: m7Theme.tokens.spacing[4],
    paddingBottom: 28,
    gap: m7Theme.tokens.spacing[3],
  },
  sectionLabel: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1.5,
    marginTop: 4,
  },
  sectionCount: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    letterSpacing: 0,
  },
  postCard: {
    backgroundColor: m7Theme.tokens.colors.surface,
    borderWidth: 1,
    borderColor: '#24232C',
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  identity: {
    marginLeft: 10,
    flex: 1,
  },
  handle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 13,
  },
  timestamp: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    marginTop: 2,
  },
  more: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 20,
    lineHeight: 20,
  },
  postText: {
    color: '#E8E8EC',
    fontFamily: m7Theme.fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: m7Theme.tokens.spacing[3],
  },
  postFooter: {
    marginTop: m7Theme.tokens.spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  followButton: {
    minHeight: 28,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 7,
  },
  followText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 6,
    letterSpacing: 0.4,
  },
  followError: {
    maxWidth: 140,
    fontSize: 6,
  },
  commentModalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  commentModalScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000CC',
  },
  commentModalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: m7Theme.tokens.radii.card,
    borderTopRightRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[4],
    paddingBottom: m7Theme.tokens.spacing[4],
    gap: m7Theme.tokens.spacing[3],
  },
  commentModalTitle: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  commentInput: {
    minHeight: 90,
    maxHeight: 180,
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    backgroundColor: m7Theme.tokens.colors.surface,
    padding: m7Theme.tokens.spacing[3],
    textAlignVertical: 'top',
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
  },
  commentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: m7Theme.tokens.spacing[3],
  },
  commentCancel: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  commentCancelText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
  },
  commentSubmit: {
    minWidth: 76,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    paddingHorizontal: 12,
  },
  commentSubmitText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
  },
  actionIcon: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 17,
  },
  likedIcon: {
    color: m7Theme.colors.accentRed,
  },
  actionCount: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
  },
  likedText: {
    color: m7Theme.colors.accentRed,
  },
  signalTag: {
    marginLeft: 'auto',
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  featuredCard: {
    backgroundColor: m7Theme.tokens.colors.surface,
    borderWidth: 1,
    borderColor: '#24232C',
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
  },
  featuredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: m7Theme.tokens.spacing[3],
  },
  featuredMedia: {
    height: 220,
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: '#17090C',
    justifyContent: 'center',
  },
  mediaOrbit: {
    position: 'absolute',
    width: 208,
    height: 208,
    borderRadius: 104,
    right: -14,
    top: -34,
    backgroundColor: '#850D22FF',
    borderWidth: 1,
    borderColor: '#850D2277',
  },
  mediaRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    right: 15,
    top: -5,
    borderWidth: 1,
    borderColor: '#FF294477',
  },
  mediaHorizon: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 34,
    height: 1,
    backgroundColor: '#FF294488',
  },
  mediaCopy: {
    paddingHorizontal: 20,
    zIndex: 1,
  },
  mediaKicker: {
    color: m7Theme.colors.accentRed,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  mediaTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 32,
    lineHeight: 34,
    marginTop: 10,
  },
  mediaCaption: {
    color: '#D8BBD3',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
    letterSpacing: 1,
    marginTop: 8,
  },
  mediaPlay: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: m7Theme.colors.accentRed,
    backgroundColor: '#050406CC',
  },
  playGlyph: {
    color: m7Theme.colors.accentRed,
    fontSize: 11,
    marginLeft: 2,
  },
  featuredText: {
    color: '#E8E8EC',
    fontFamily: m7Theme.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: m7Theme.tokens.spacing[3],
  },
  featuredFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    marginTop: m7Theme.tokens.spacing[3],
  },
  mediaTag: {
    marginLeft: 'auto',
    color: m7Theme.colors.crimson,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  endOfFeed: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
    letterSpacing: 1.2,
    textAlign: 'center',
    paddingVertical: 18,
  },
});
