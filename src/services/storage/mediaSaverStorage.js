import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import {
  sanitizeInput,
  validateLocalUri,
  validateTextInput,
} from '../../utils/validators';

const MEDIA_LIBRARY_KEY = '@mence/m7/media-library';
const MEDIA_DIRECTORY = new Directory(Paths.document, 'mence-media');
const AUDIO_EXTENSIONS = new Set(['aac', 'flac', 'm4a', 'mp3', 'ogg', 'wav']);
const VIDEO_EXTENSIONS = new Set(['m4v', 'mov', 'mp4', 'webm']);
const IMAGE_EXTENSIONS = new Set(['avif', 'gif', 'jpeg', 'jpg', 'png', 'webp']);

let pendingWrite = Promise.resolve();

function userError(message) {
  const error = new Error(message);
  error.name = 'M7UserError';
  return error;
}

function getMediaKind(filename, mimeType = '') {
  const extension = filename.match(/\.([a-z0-9]{2,5})(?:[?#].*)?$/i)?.[1]?.toLowerCase();
  if (mimeType.startsWith('audio/') || AUDIO_EXTENSIONS.has(extension)) {
    return 'audio';
  }
  if (mimeType.startsWith('video/') || VIDEO_EXTENSIONS.has(extension)) {
    return 'video';
  }
  if (mimeType.startsWith('image/') || IMAGE_EXTENSIONS.has(extension)) {
    return 'story';
  }
  return null;
}

function assertCategoryMatches(kind, category) {
  if (!['audio', 'video', 'story'].includes(category)) {
    throw userError('Escolha uma categoria de mídia válida.');
  }
  const valid = category === 'story'
    ? kind === 'story' || kind === 'video'
    : kind === category;
  if (!valid) {
    throw userError(`Escolha um ficheiro de ${category === 'audio' ? 'áudio' : category === 'video' ? 'vídeo' : 'foto ou vídeo'} válido.`);
  }
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function removePartialFile(destination, operation) {
  try {
    if (destination.exists) {
      destination.delete();
    }
  } catch (cleanupError) {
    console.error(`Unable to remove partial media after ${operation}:`, cleanupError);
  }
}

function getExtension(filename, fallbackKind) {
  const extension = filename.match(/\.([a-z0-9]{2,5})(?:[?#].*)?$/i)?.[1]?.toLowerCase();
  if (extension) {
    return extension;
  }
  return fallbackKind === 'audio' ? 'mp3' : fallbackKind === 'story' ? 'jpg' : 'mp4';
}

function saveItem(item, destination) {
  const operation = pendingWrite.then(async () => {
    const existing = await loadSavedMedia();
    await AsyncStorage.setItem(MEDIA_LIBRARY_KEY, JSON.stringify([item, ...existing]));
  });
  pendingWrite = operation.then(() => undefined, () => undefined);
  return operation.catch(error => {
    removePartialFile(destination, 'library save');
    throw error;
  });
}

async function loadSavedMedia() {
  const storedItems = await AsyncStorage.getItem(MEDIA_LIBRARY_KEY);
  if (storedItems === null) {
    return [];
  }

  const items = JSON.parse(storedItems);
  if (!Array.isArray(items)) {
    throw new Error('Saved media library data is invalid');
  }

  return items.map(item => {
    if (
      !item ||
      typeof item.id !== 'string' ||
      typeof item.uri !== 'string' ||
      validateLocalUri(item.uri) ||
      typeof item.title !== 'string' ||
      item.title.length > 70 ||
      !['audio', 'video', 'story'].includes(item.type)
    ) {
      throw new Error('Saved media entry is invalid');
    }
    return { ...item, missing: !new File(item.uri).exists };
  });
}

async function saveLocalMedia(sourceFile, category, title = '') {
  if (!['audio', 'video', 'story'].includes(category)) {
    throw userError('Escolha uma categoria de mídia válida.');
  }
  const uriError = validateLocalUri(sourceFile?.uri);
  if (uriError || !sourceFile || typeof sourceFile.copy !== 'function') {
    throw userError(uriError || 'Selecione um ficheiro local válido neste dispositivo.');
  }
  if (
    (sourceFile.name != null && typeof sourceFile.name !== 'string') ||
    (sourceFile.mimeType != null && typeof sourceFile.mimeType !== 'string') ||
    (typeof sourceFile.name === 'string' && sourceFile.name.length > 255) ||
    (typeof sourceFile.mimeType === 'string' && sourceFile.mimeType.length > 128)
  ) {
    throw userError('Os dados do ficheiro selecionado não são válidos.');
  }
  if (!sourceFile.exists) {
    throw userError('O ficheiro selecionado já não está disponível neste dispositivo.');
  }
  if (typeof title !== 'string' && title != null) {
    throw userError('O título da mídia não é válido.');
  }
  const titleResult = validateTextInput(title, {
    label: 'O título',
    maxLength: 70,
  });
  if (titleResult.error) {
    throw userError(titleResult.error);
  }
  const kind = getMediaKind(sourceFile.name || sourceFile.uri, sourceFile.mimeType || '');
  if (!kind) {
    throw userError('Selecione um ficheiro de áudio, vídeo ou imagem.');
  }
  assertCategoryMatches(kind, category);

  MEDIA_DIRECTORY.create({ idempotent: true, intermediates: true });
  const id = createId();
  const extension = getExtension(sourceFile.name || sourceFile.uri, kind);
  const destination = new File(MEDIA_DIRECTORY, `${id}.${extension}`);
  try {
    await sourceFile.copy(destination);
  } catch (error) {
    removePartialFile(destination, 'local copy');
    throw error;
  }

  const item = {
    id,
    title: titleResult.value || sanitizeInput(sourceFile.name || 'Mídia guardada').slice(0, 70),
    type: category,
    uri: destination.uri,
    createdAt: new Date().toISOString(),
  };
  await saveItem(item, destination);
  return item;
}

async function saveDirectMediaLink(rawUrl, category, title = '') {
  if (!['audio', 'video', 'story'].includes(category)) {
    throw userError('Escolha uma categoria de mídia válida.');
  }
  if (typeof title !== 'string' && title != null) {
    throw userError('O título da mídia não é válido.');
  }
  const urlResult = validateTextInput(rawUrl, {
    label: 'A ligação',
    required: true,
    maxLength: 2048,
  });
  const titleResult = validateTextInput(title, {
    label: 'O título',
    maxLength: 70,
  });
  if (urlResult.error || titleResult.error) {
    throw userError(urlResult.error || titleResult.error);
  }
  let url;
  try {
    url = new URL(urlResult.value);
  } catch {
    throw userError('Introduza um endereço HTTPS direto e válido para o ficheiro.');
  }

  if (url.protocol !== 'https:' || url.username || url.password) {
    throw userError('Só são aceites ligações HTTPS públicas e diretas para ficheiros de mídia.');
  }

  const kind = getMediaKind(url.pathname);
  if (!kind) {
    throw userError('A ligação deve apontar diretamente para um ficheiro de áudio, vídeo ou imagem suportado.');
  }
  assertCategoryMatches(kind, category);

  MEDIA_DIRECTORY.create({ idempotent: true, intermediates: true });
  const id = createId();
  const extension = getExtension(url.pathname, kind);
  const destination = new File(MEDIA_DIRECTORY, `${id}.${extension}`);
  try {
    await File.downloadFileAsync(url.toString(), destination);
  } catch (error) {
    removePartialFile(destination, 'download');
    throw error;
  }

  const item = {
    id,
    title: titleResult.value || sanitizeInput(url.pathname.split('/').pop() || 'Mídia guardada').slice(0, 70),
    type: category,
    uri: destination.uri,
    createdAt: new Date().toISOString(),
  };
  await saveItem(item, destination);
  return item;
}

async function removeSavedMedia(id) {
  if (typeof id !== 'string' || id.length === 0 || id.length > 128) {
    throw userError('O identificador do ficheiro não é válido.');
  }
  const operation = pendingWrite.then(async () => {
    const existing = await loadSavedMedia();
    const target = existing.find(item => item.id === id);
    if (!target) {
      throw userError('O ficheiro guardado já não existe na biblioteca.');
    }
    await AsyncStorage.setItem(
      MEDIA_LIBRARY_KEY,
      JSON.stringify(existing.filter(item => item.id !== id)),
    );
    if (target.uri.startsWith(MEDIA_DIRECTORY.uri)) {
      const file = new File(target.uri);
      if (file.exists) {
        file.delete();
      }
    }
  });
  pendingWrite = operation.then(() => undefined, () => undefined);
  return operation;
}

export {
  MEDIA_LIBRARY_KEY,
  loadSavedMedia,
  removeSavedMedia,
  saveDirectMediaLink,
  saveLocalMedia,
};
