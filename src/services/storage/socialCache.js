import AsyncStorage from '@react-native-async-storage/async-storage';

function assertCachedList(value, label) {
  if (!Array.isArray(value) || value.some(item => !item || typeof item !== 'object' || typeof item.id !== 'string')) {
    throw new Error(`Saved ${label} cache is invalid`);
  }
  return value;
}

async function loadCachedList(key, label) {
  const cached = await AsyncStorage.getItem(key);
  if (cached === null) return [];
  return assertCachedList(JSON.parse(cached), label);
}

function saveCachedList(key, value, label) {
  return AsyncStorage.setItem(key, JSON.stringify(assertCachedList(value, label)));
}

function feedCacheKey(uid) {
  return `@mence/feed/${encodeURIComponent(uid || 'guest')}`;
}

function chatCacheKey(uid, conversationId) {
  return `@mence/chat/${encodeURIComponent(uid || 'guest')}/${encodeURIComponent(conversationId)}`;
}

function loadFeedCache(uid) {
  return loadCachedList(feedCacheKey(uid), 'feed');
}

function saveFeedCache(uid, posts) {
  return saveCachedList(feedCacheKey(uid), posts, 'feed');
}

function loadChatCache(uid, conversationId) {
  return loadCachedList(chatCacheKey(uid, conversationId), 'chat');
}

function saveChatCache(uid, conversationId, messages) {
  return saveCachedList(chatCacheKey(uid, conversationId), messages, 'chat');
}

export {
  loadChatCache,
  loadFeedCache,
  saveChatCache,
  saveFeedCache,
};
