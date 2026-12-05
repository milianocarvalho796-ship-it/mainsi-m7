import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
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
import {
  GlassBackground,
  GlassPanel,
  GradientButton,
  SignalSpectrum,
} from '../components/Atmosphere';
import { MencePressable as Pressable } from '../components/MencePressable';
import MenceIcon from '../components/MenceIcon';
import { ThemedText as Text } from '../components/ThemedText';
import { BreathingAvatar } from '../components/VideoAvatar';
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
import { loadFeedCache, saveFeedCache } from '../services/storage/socialCache';

const microPosts = [
  {
    id: 'community-post-01',
    initials: 'NV',
    handle: '@nova.exe',
    time: '2m',
    text: 'As luzes da cidade ficam ainda mais bonitas à noite. ✨',
    likes: 128,
    replies: 14,
  },
  {
    id: 'community-post-02',
    initials: 'K7',
    handle: '@kairo_7',
    time: '18m',
    text: 'Lembrete: cuide da sua tranquilidade e dos seus limites.',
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
const MAX_FEED_IMAGE_BYTES = 512 * 1024;

function formatPostTime(createdAt) {
  if (!createdAt) return 'AGORA';
  const date = createdAt && typeof createdAt.toDate === 'function'
    ? createdAt.toDate()
    : new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'AGORA';

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return 'AGORA';
  if (minutes < 60) return `${minutes} MIN`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} H`;
  return `${Math.floor(hours / 24)} D`;
}

function AudioTrackPlayer({ uri, title, theme }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);

  return (
    <View style={[styles.trackPlayer, { borderColor: theme.colors.panelBorder, backgroundColor: theme.tokens.colors.surface }]}>
      <GlassBackground theme={theme} intensity={58} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={status.playing ? `Pausar ${title}` : `Reproduzir ${title}`}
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
        <MenceIcon
          name={status.playing ? 'pause' : 'play'}
          color={theme.colors.background}
          size={14}
        />
      </Pressable>
      <View style={styles.trackDetails}>
        <Text numberOfLines={1} style={styles.trackTitle}>{title}</Text>
        <Text style={styles.trackSubtitle}>ÁUDIO LOCAL · REPRODUÇÃO NO DISPOSITIVO</Text>
      </View>
      <MenceIcon name="music" color={theme.colors.accentRed} size={18} />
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

function getBorderColor(theme, borderId) {
  const colors = {
    core: theme.colors.accentRed,
    electric: theme.colors.highlight,
    visionary: theme.colors.crimson,
  };
  return colors[borderId] || null;
}

function Avatar({ initials, variant = 'green', size = 38, borderId }) {
  const { theme } = useM7Theme('feed');
  return (
    <BreathingAvatar
      initials={initials}
      accentColor={getBorderColor(theme, borderId) || (variant === 'purple' ? theme.colors.crimson : theme.colors.accentRed)}
      neonIntensity={theme.effects.neonIntensity}
      wallpaperScope="feed"
      size={size}
    />
  );
}

function LikeButton({ liked, count, onPress, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={liked ? 'Remover curtida' : 'Curtir publicação'}
      accessibilityState={{ selected: liked, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.action}
    >
      <MenceIcon
        name="heart"
        color={liked ? m7Theme.colors.highlight : m7Theme.colors.mutedText}
        fill={liked ? m7Theme.colors.highlight : 'transparent'}
        size={18}
      />
      <Text style={[styles.actionCount, liked && styles.likedText]}>
        {count + (liked ? 1 : 0)}
      </Text>
    </Pressable>
  );
}

function FeedCard({ children, style }) {
  return (
    <Pressable accessible={false} style={styles.feedCardPressable}>
      <View style={style}>{children}</View>
    </Pressable>
  );
}

function MicroPost({ post, liked, onLike, theme }) {
  return (
    <FeedCard style={[styles.postCard, {
      backgroundColor: theme.tokens.colors.surface,
      borderColor: getBorderColor(theme, post.authorBorderId) || theme.colors.panelBorder,
    }]}>
      <GlassBackground theme={theme} intensity={68} />
      <View style={styles.postHeader}>
        <Avatar initials={post.initials} />
        <View style={styles.identity}>
          <Text style={styles.handle}>{post.handle}</Text>
          <Text style={styles.timestamp}>há {post.time} · COMUNIDADE</Text>
        </View>
        <MenceIcon name="more" color={theme.colors.mutedText} size={20} />
      </View>
      <Text style={styles.postText}>{post.text}</Text>
      <View style={styles.postFooter}>
        <LikeButton liked={liked} count={post.likes} onPress={onLike} />
        <View style={styles.action}>
          <MenceIcon name="comment" color={theme.colors.mutedText} size={17} />
          <Text style={styles.actionCount}>{post.replies}</Text>
        </View>
        <Text style={styles.signalTag}>#COMUNIDADE</Text>
      </View>
    </FeedCard>
  );
}

function FeaturedPost({ liked, onLike, theme }) {
  return (
    <FeedCard style={[styles.featuredCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
      <GlassBackground theme={theme} intensity={68} />
      <View style={styles.featuredHeader}>
        <Avatar initials="NX" variant="purple" />
        <View style={styles.identity}>
          <Text style={styles.handle}>@neon.archive</Text>
          <Text style={styles.timestamp}>Ontem · VIDA NA CIDADE</Text>
        </View>
        <MenceIcon name="more" color={theme.colors.mutedText} size={20} />
      </View>

      <View style={[styles.featuredMedia, { backgroundColor: theme.tokens.colors.bg }]}>
        <View style={styles.mediaOrbit} />
        <View style={styles.mediaRing} />
        <View style={styles.mediaHorizon} />
        <View style={styles.mediaCopy}>
          <Text style={styles.mediaKicker}>ESTUDOS DA CIDADE / 008</Text>
          <Text style={styles.mediaTitle}>AFTER{'\n'}DARK</Text>
          <Text style={styles.mediaCaption}>NEON DISTRICT · 02:41 AM</Text>
        </View>
        <View style={styles.mediaPlay}>
          <MenceIcon name="play" color={theme.colors.accentRed} size={16} />
        </View>
      </View>

      <Text style={styles.featuredText}>
        Último comboio, primeiras luzes. Um registo da cidade ao anoitecer.
      </Text>
      <View style={styles.featuredFooter}>
        <LikeButton liked={liked} count={342} onPress={onLike} />
        <View style={styles.action}>
          <MenceIcon name="comment" color={theme.colors.mutedText} size={17} />
          <Text style={styles.actionCount}>28</Text>
        </View>
        <Text style={styles.mediaTag}>MEDIA · 0:18</Text>
      </View>
    </FeedCard>
  );
}

function FollowButton({ targetUid, currentUid, theme }) {
  const [following, setFollowing] = useState(false);
  const [requested, setRequested] = useState(false);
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

  useEffect(() => subscribeToFollowRequest(
    targetUid,
    currentUid,
    setRequested,
    error => setFollowError(getFriendlyErrorMessage(error, 'Não foi possível carregar o pedido de seguimento.')),
  ), [targetUid, currentUid]);

  if (!targetUid || targetUid === currentUid) return null;

  async function toggleFollow() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await setProfileFollow(targetUid, !following && !requested);
      setFollowing(result.following);
      setRequested(result.requested);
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
        accessibilityState={{ selected: following || requested, disabled: busy }}
        disabled={busy}
        onPress={toggleFollow}
        style={[styles.followButton, { borderColor: following || requested ? theme.colors.panelBorder : theme.colors.accentRed }]}
      >
        <Text style={[styles.followText, { color: following || requested ? theme.colors.mutedText : theme.colors.accentRed }]}>
          {following ? 'SEGUINDO' : requested ? 'SOLICITADO' : '+ SEGUIR'}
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

function NetworkPost({ post, currentUid, theme, onComment, onShare, onRepost }) {
  const [liked, setLiked] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [interactionError, setInteractionError] = useState('');
  const [likeBusy, setLikeBusy] = useState(false);
  const [repostBusy, setRepostBusy] = useState(false);

  useEffect(() => subscribeToPostInteraction(
    post.id,
    'likes',
    currentUid,
    setLiked,
    error => setInteractionError(getFriendlyErrorMessage(error, 'Não foi possível carregar as interações.')),
  ), [post.id, currentUid]);

  useEffect(() => subscribeToPostInteraction(
    post.id,
    'reposts',
    currentUid,
    setReposted,
    error => setInteractionError(getFriendlyErrorMessage(error, 'Não foi possível carregar os reposts.')),
  ), [post.id, currentUid]);

  async function toggleLike() {
    if (likeBusy) return;
    const previousLiked = liked;
    const nextLiked = !previousLiked;
    setLiked(nextLiked);
    setLikeBusy(true);
    try {
      setInteractionError('');
      await setPostLike(post.id, nextLiked);
    } catch (error) {
      setLiked(previousLiked);
      setInteractionError(getFriendlyErrorMessage(error, 'Não foi possível registrar a curtida.'));
    } finally {
      setLikeBusy(false);
    }
  }

  async function toggleRepost() {
    if (repostBusy) return;
    const nextReposted = !reposted;
    setReposted(nextReposted);
    setRepostBusy(true);
    try {
      await onRepost(post, nextReposted);
    } catch (error) {
      setReposted(!nextReposted);
      setInteractionError(getFriendlyErrorMessage(error, 'Não foi possível atualizar o repost.'));
    } finally {
      setRepostBusy(false);
    }
  }

  return (
    <FeedCard style={[styles.postCard, {
      backgroundColor: theme.tokens.colors.surface,
      borderColor: getBorderColor(theme, post.authorBorderId) || theme.colors.panelBorder,
    }]}>
      <GlassBackground theme={theme} intensity={68} />
      <View style={styles.postHeader}>
        <Avatar
          initials={(post.authorName || 'ME').slice(0, 2).toUpperCase()}
          borderId={post.authorBorderId}
        />
        <View style={styles.identity}>
          <Text style={styles.handle}>{post.authorName || 'Pessoa Mence'}</Text>
          <Text style={styles.timestamp}>
            {formatPostTime(post.createdAt)} · {post.type === 'repost'
              ? `REPOSTADO DE ${post.originalAuthorName || 'OUTRO PERFIL'}`
              : 'MENCE'}
          </Text>
        </View>
        <FollowButton targetUid={post.ownerUid} currentUid={currentUid} theme={theme} />
      </View>
      <Text style={styles.postText}>{post.text}</Text>
      <View style={styles.postFooter}>
        <LikeButton liked={liked} count={post.likeCount || 0} onPress={toggleLike} disabled={likeBusy} />
        <Pressable accessibilityRole="button" onPress={() => onComment(post)} style={styles.action}>
          <MenceIcon name="comment" color={theme.colors.mutedText} size={17} />
          <Text style={styles.actionCount}>{post.commentCount || 0}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.visibility === 'followers'
            ? 'Publicações privadas não podem ser repostadas'
            : reposted ? 'Remover repost' : 'Repostar publicação'}
          accessibilityState={{
            selected: reposted,
            disabled: repostBusy || post.ownerUid === currentUid || post.visibility === 'followers',
          }}
          disabled={repostBusy || post.ownerUid === currentUid || post.visibility === 'followers'}
          onPress={toggleRepost}
          style={styles.action}
        >
          <MenceIcon name="sync" color={reposted ? theme.colors.accentRed : theme.colors.mutedText} size={17} />
          <Text style={[styles.actionCount, reposted && { color: theme.colors.accentRed }]}>
            {post.repostCount || 0}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.visibility === 'followers'
            ? 'Publicações privadas não podem ser partilhadas fora do Mence'
            : 'Partilhar publicação'}
          accessibilityState={{ disabled: post.visibility === 'followers' }}
          disabled={post.visibility === 'followers'}
          onPress={() => onShare(post)}
          style={styles.action}
        >
          <MenceIcon name="share" color={theme.colors.mutedText} size={17} />
          <Text style={styles.actionCount}>{post.shareCount || 0}</Text>
        </Pressable>
      </View>
      {interactionError ? <Text accessibilityRole="alert" style={styles.draftError}>{interactionError}</Text> : null}
    </FeedCard>
  );
}

export default function FeedScreen() {
  const { theme } = useM7Theme('feed');
  const currentUid = auth?.currentUser?.uid || '';
  const [likedPosts, setLikedPosts] = useState({});
  const [activeStream, setActiveStream] = useState('notes');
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

  useEffect(() => {
    let active = true;
    let receivedSnapshot = false;
    loadFeedCache(currentUid)
      .then(posts => {
        if (active && !receivedSnapshot) setNetworkPosts(posts);
      })
      .catch(error => console.error('Unable to restore the feed cache:', error));

    const unsubscribe = subscribeToPosts(
      posts => {
        receivedSnapshot = true;
        setNetworkPosts(posts);
        saveFeedCache(currentUid, posts)
          .catch(error => console.error('Unable to save the feed cache:', error));
      },
      error => setNetworkError(getFriendlyErrorMessage(error, 'O feed está temporariamente indisponível.')),
    );
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [currentUid]);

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
        { id: `own-${Date.now()}`, name: 'Seu Story', initials: 'ME', color: theme.colors.accentRed, uri: asset.uri, type: asset.type },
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
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const uriError = validateLocalUri(asset.uri);
        const imageSize = uriError ? 0 : asset.fileSize ?? new File(asset.uri).size;
        if (uriError || imageSize > MAX_FEED_IMAGE_BYTES) {
          setDraftError(uriError || 'A imagem deve ter até 512 KB para manter o carregamento leve.');
          return;
        }
        setDraftMedia({ uri: asset.uri, type: 'image' });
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
      id: `local-${Date.now()}`,
      text: textResult.value,
      media: draftMedia,
      track,
      time: 'now',
    };
    setUserPosts(current => [localPost, ...current]);
    setDraft('');
    setDraftMedia(null);
    setTrack(null);
    setDraftError('');
    if (!draftMedia && !track) {
      try {
        await publishTextPost(textResult.value);
        setUserPosts(current => current.filter(post => post.id !== localPost.id));
      } catch (error) {
        setDraftError(getFriendlyErrorMessage(error, 'Publicação guardada apenas neste dispositivo.'));
      }
    }
  }

  async function submitComment() {
    const text = commentDraft.trim();
    if (!commentPost || !text || text.length > 1000 || commentBusy) {
      setCommentError('Escreva um comentário com até 1.000 caracteres.');
      return;
    }
    const submittedPost = commentPost;
    setCommentBusy(true);
    setCommentError('');
    setNetworkPosts(current => current.map(post => (
      post.id === submittedPost.id
        ? { ...post, commentCount: (post.commentCount || 0) + 1 }
        : post
    )));
    setCommentPost(null);
    setCommentDraft('');
    try {
      await createPostComment(submittedPost.id, text);
    } catch (error) {
      setNetworkPosts(current => current.map(post => (
        post.id === submittedPost.id
          ? { ...post, commentCount: Math.max(0, (post.commentCount || 0) - 1) }
          : post
      )));
      setNetworkError(getFriendlyErrorMessage(error, 'Não foi possível publicar o comentário.'));
    } finally {
      setCommentBusy(false);
    }
  }

  async function sharePost(post) {
    if (post.visibility === 'followers') {
      Alert.alert('Publicação privada', 'Esta publicação não pode ser partilhada fora do Mence.');
      return;
    }
    try {
      const result = await Share.share({ message: post.text });
      if (result.action !== Share.dismissedAction && post.ownerUid !== currentUid) {
        await setPostInteraction(post.id, 'shares', true);
      }
    } catch (error) {
      Alert.alert('Não foi possível partilhar', getFriendlyErrorMessage(error, 'Tente novamente mais tarde.'));
    }
  }

  async function updateRepost(post, active) {
    await setPostInteraction(post.id, 'reposts', active);
  }

  const feedItems = activeStream === 'notes'
    ? [
      ...(networkPosts.length > 0
        ? [{ id: 'network-heading', type: 'heading', title: `MENCE · ${networkPosts.length}` }]
        : []),
      ...networkPosts.map(post => ({ id: `network-${post.id}`, type: 'network', post })),
      { id: 'notes-heading', type: 'heading', title: 'NOTAS DA COMUNIDADE', count: microPosts.length },
      ...microPosts.map(post => ({ id: `micro-${post.id}`, type: 'micro', post })),
      ...userPosts.map(post => ({ id: post.id, type: 'local', post })),
    ]
    : [
      { id: 'media-heading', type: 'heading', title: 'MÍDIA DA COMUNIDADE' },
      { id: 'featured-post', type: 'featured' },
      { id: 'community-post', type: 'community' },
    ];

  function renderFeedItem({ item }) {
    if (item.type === 'heading') {
      return (
        <Text style={[styles.sectionLabel, { color: theme.colors.accentRed }]}>
          {item.title}
          {item.count ? <Text style={styles.sectionCount}> / {item.count}</Text> : null}
        </Text>
      );
    }
    if (item.type === 'network') {
      return (
        <NetworkPost
          post={item.post}
          currentUid={currentUid}
          theme={theme}
          onComment={selectedPost => {
            setCommentPost(selectedPost);
            setCommentDraft('');
            setCommentError('');
          }}
          onShare={sharePost}
          onRepost={updateRepost}
        />
      );
    }
    if (item.type === 'micro') {
      return (
        <MicroPost
          post={item.post}
          theme={theme}
          liked={Boolean(likedPosts[item.post.id])}
          onLike={() => toggleLike(item.post.id)}
        />
      );
    }
    if (item.type === 'local') {
      const { post } = item;
      return (
        <FeedCard style={[styles.postCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
          <GlassBackground theme={theme} intensity={68} />
          <View style={styles.postHeader}>
            <Avatar initials="ME" size={38} />
            <View style={styles.identity}>
              <Text style={styles.handle}>@voce.mence</Text>
              <Text style={styles.timestamp}>AGORA · MENCE</Text>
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
          {(post.media || post.track) ? (
            <Text style={styles.localMediaNotice}>A mídia desta publicação fica apenas neste dispositivo.</Text>
          ) : null}
        </FeedCard>
      );
    }
    if (item.type === 'featured') {
      return (
        <FeaturedPost
          liked={Boolean(likedPosts.featured)}
          onLike={() => toggleLike('featured')}
          theme={theme}
        />
      );
    }
    return (
      <FeedCard style={[styles.postCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
        <GlassBackground theme={theme} intensity={68} />
        <View style={styles.postHeader}>
          <Avatar initials="K7" size={38} />
          <View style={styles.identity}>
            <Text style={styles.handle}>@kairo_7</Text>
            <Text style={styles.timestamp}>2 horas · COMUNIDADE</Text>
          </View>
        </View>
        <Text style={styles.featuredText}>
          Night market finds. New routes, old friends, and a skyline that never sleeps.
        </Text>
        <View style={styles.communityMedia}>
          <Text style={styles.mediaKicker}>ÁLBUM DA COMUNIDADE / 04</Text>
          <Text style={styles.mediaTitle}>NIGHT{'\n'}MARKET</Text>
        </View>
        <LikeButton
          liked={Boolean(likedPosts.community)}
          count={96}
          onPress={() => toggleLike('community')}
        />
      </FeedCard>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: 'transparent' }]}>
      <View style={[styles.topBar, getHeaderPresentation(theme.preferences.headerStyle, theme.colors)]}>
        <View>
          <Text style={[styles.eyebrow, { color: theme.colors.mutedText }]}>MENCE / PUBLICAÇÕES</Text>
          <Text style={styles.screenTitle}>Feed</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={[styles.liveDot, { backgroundColor: theme.colors.success }]} />
          <Text style={[styles.liveText, { color: theme.colors.success }]}>AO VIVO</Text>
        </View>
      </View>

      <View style={styles.storiesSection}>
        <Text style={[styles.storiesHeading, { color: theme.colors.mutedText }]}>STORIES</Text>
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
            <View style={[styles.storyRing, styles.storyRingOwn, { borderColor: theme.colors.panelBorder }]}>
              <View style={[styles.storyAvatar, { backgroundColor: theme.colors.surface }]}>
                <MenceIcon name="add" color={theme.colors.accentRed} size={20} />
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
          { id: 'notes', label: 'NOTAS' },
          { id: 'media', label: 'MÍDIA' },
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

      <FlatList
        data={feedItems}
        keyExtractor={item => item.id}
        renderItem={renderFeedItem}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={7}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
        ItemSeparatorComponent={() => <View style={styles.feedItemSeparator} />}
        ListHeaderComponentStyle={styles.feedListHeader}
        ListHeaderComponent={
          <>
            <GlassPanel
              theme={theme}
              intensity={72}
              style={[styles.composer, { borderColor: theme.colors.panelBorder }]}
            >
              <View style={styles.composerIdentity}>
                <Avatar initials="ME" size={34} />
                <View style={styles.composerIdentityCopy}>
                  <Text style={styles.composerIdentityTitle}>NOVA PUBLICAÇÃO</Text>
                  <Text style={styles.composerIdentityStatus}>COMPARTILHE COM SEUS SEGUIDORES</Text>
                </View>
                <SignalSpectrum theme={theme} bars={[12, 19, 14, 25, 16, 22, 13]} />
              </View>
              <TextInput
                accessibilityLabel="Write a feed post"
                multiline
                maxLength={2000}
                onChangeText={value => {
                  setDraft(sanitizeInput(value, { multiline: true }));
                  setDraftError('');
                }}
                placeholder="O que você quer compartilhar? Use @ para mencionar e # para marcar."
                placeholderTextColor={theme.colors.mutedText}
                style={[styles.composerInput, { color: theme.colors.text }]}
                value={draft}
              />
              <Text style={styles.composerHint}>
                Use @ para mencionar e # para categorizar. Publicações com mídia não são sincronizadas; anexos permanecem locais.
              </Text>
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
                <View style={styles.selectedTrackRow}>
                  <MenceIcon name="music" color={theme.colors.accentRed} size={14} />
                  <Text style={[styles.selectedTrack, { color: theme.colors.accentRed }]}>{track.title}</Text>
                </View>
              ) : null}
              <View style={styles.composerActions}>
                <View style={styles.attachActions}>
                  <Pressable accessibilityRole="button" accessibilityLabel="Anexar imagem local de até 512 KB" onPress={choosePostMedia} style={styles.attachButton}>
                    <MenceIcon name="image" color={theme.colors.accentRed} size={18} />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Choose audio track" onPress={chooseAudioTrack} style={styles.attachButton}>
                    <MenceIcon name="music" color={theme.colors.accentRed} size={18} />
                  </Pressable>
                </View>
                <GradientButton
                  accessibilityLabel="Publicar postagem"
                  theme={theme}
                  onPress={publishPost}
                  style={styles.publishButton}
                  contentStyle={styles.publishGradient}
                >
                  <Text style={styles.publishText}>PUBLICAR</Text>
                </GradientButton>
              </View>
              {draftError ? <Text accessibilityRole="alert" style={styles.draftError}>{draftError}</Text> : null}
            </GlassPanel>
            {networkError && activeStream === 'notes' ? (
              <Text accessibilityRole="alert" style={styles.draftError}>{networkError}</Text>
            ) : null}
          </>
        }
        ListFooterComponent={        <Text style={styles.endOfFeed}>VOCÊ ESTÁ EM DIA</Text>}
      />

      <Modal
        animationType="fade"
        onRequestClose={() => setActiveStory(null)}
        transparent
        visible={Boolean(activeStory)}
      >
        <Pressable
          pressScale={false}
          style={styles.storyModalBackdrop}
          onPress={() => setActiveStory(null)}
        >
          <View style={[styles.storyModalCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
            <GlassBackground theme={theme} intensity={72} />
            <Text style={[styles.storyModalLabel, { color: theme.colors.accentRed }]}>
              {activeStory?.name} · STORY
            </Text>
            {activeStory?.uri && activeStory.type !== 'video' ? (
              <Image source={{ uri: activeStory.uri }} style={styles.storyModalImage} />
            ) : activeStory?.uri && activeStory.type === 'video' ? (
              <StoryVideo uri={activeStory.uri} />
            ) : (
              <Text style={styles.storyModalCopy}>SEU STORY</Text>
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
            pressScale={false}
            onPress={() => setCommentPost(null)}
            style={styles.commentModalScrim}
          />
          <View style={[styles.commentModalCard, { backgroundColor: theme.tokens.colors.surface, borderColor: theme.colors.panelBorder }]}>
            <GlassBackground theme={theme} intensity={72} />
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
    backgroundColor: 'transparent',
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#FFFFFF12',
  },
  storiesSection: {
    paddingTop: 9,
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#27242E',
  },
  storiesHeading: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1.1,
  },
  storiesRow: {
    paddingHorizontal: 16,
    gap: 14,
  },
  storyItem: {
    width: 66,
    alignItems: 'center',
    gap: 6,
  },
  storyRing: {
    width: 60,
    height: 60,
    padding: 3,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyRingOwn: {
    borderStyle: 'dashed',
  },
  storyAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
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
    fontSize: 13,
  },
  addStoryGlyph: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 20,
  },
  storyName: {
    maxWidth: 66,
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    textAlign: 'center',
  },
  composer: {
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  composerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF12',
  },
  composerIdentityCopy: {
    flex: 1,
    gap: 3,
  },
  composerIdentityTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  composerIdentityStatus: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.7,
  },
  composerInput: {
    minHeight: 40,
    maxHeight: 100,
    padding: 0,
    fontFamily: m7Theme.fonts.body,
    fontSize: 11,
    textAlignVertical: 'top',
  },
  composerHint: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 8,
    lineHeight: 12,
    marginBottom: 8,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishGradient: {
    minHeight: 30,
    height: 30,
    borderRadius: 11,
    paddingHorizontal: 10,
  },
  publishText: {
    color: '#FFFFFF',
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
    backgroundColor: '#050508CC',
  },
  removeMediaText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 18,
  },
  draftError: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.body,
    fontSize: 8,
  },
  localMediaNotice: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    marginTop: 8,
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
    borderRadius: 18,
    overflow: 'hidden',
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
    overflow: 'hidden',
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
    borderColor: '#3D382F',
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
    gap: 32,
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
    backgroundColor: '#12121A',
    justifyContent: 'center',
  },
  feedContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  feedListHeader: {
    paddingBottom: 10,
  },
  feedItemSeparator: {
    height: 9,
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
  feedCardPressable: {
    backgroundColor: 'transparent',
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'visible',
  },
  postCard: {
    backgroundColor: '#1A1D25',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    borderRadius: m7Theme.tokens.radii.card,
    overflow: 'hidden',
    padding: 15,
    shadowColor: '#000000',
    shadowOpacity: 0.32,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
  },
  identity: {
    marginLeft: 10,
    flex: 1,
  },
  handle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 14,
  },
  timestamp: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 8,
    letterSpacing: 0.35,
    marginTop: 2,
  },
  more: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 20,
    lineHeight: 20,
  },
  postText: {
    color: '#F4F5F7',
    fontFamily: m7Theme.fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 11,
  },
  postFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#FFFFFF14',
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
    overflow: 'hidden',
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
    overflow: 'hidden',
    padding: m7Theme.tokens.spacing[3],
    shadowColor: '#000000',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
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
    backgroundColor: '#12121A',
    justifyContent: 'center',
  },
  mediaOrbit: {
    position: 'absolute',
    width: 208,
    height: 208,
    borderRadius: 104,
    right: -14,
    top: -34,
    backgroundColor: `${m7Theme.colors.crimson}44`,
    borderWidth: 1,
    borderColor: `${m7Theme.colors.crimson}77`,
  },
  mediaRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    right: 15,
    top: -5,
    borderWidth: 1,
    borderColor: `${m7Theme.colors.accentRed}77`,
  },
  mediaHorizon: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 34,
    height: 1,
    backgroundColor: `${m7Theme.colors.accentRed}88`,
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
    color: '#D9D3CA',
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
    backgroundColor: '#050508CC',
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
