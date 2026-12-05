import { Directory, File, Paths } from 'expo-file-system';
import { validateLocalUri } from '../../utils/validators';

const CHAT_MEDIA_DIRECTORY = new Directory(Paths.document, 'chat-media');
const MAX_IMAGE_BYTES = 512 * 1024;
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

function getExtension(name, type) {
  const extension = name.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
  return extension || (type === 'audio' ? 'm4a' : 'jpg');
}

async function saveLocalChatMedia(uri, name, mimeType, type) {
  const uriError = validateLocalUri(uri);
  if (uriError || !['image', 'audio'].includes(type)) {
    throw new Error(uriError || 'Escolha uma imagem ou um áudio válido.');
  }

  const source = new File(uri);
  if (!source.exists) {
    throw new Error('O arquivo selecionado não está mais disponível.');
  }
  const maxBytes = type === 'image' ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
  if (source.size > maxBytes) {
    throw new Error(type === 'image'
      ? 'A imagem deve ter até 512 KB.'
      : 'O áudio deve ter até 2 MB. Grave uma mensagem mais curta.');
  }

  CHAT_MEDIA_DIRECTORY.create({ idempotent: true, intermediates: true });
  const safeName = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || `${type}-${Date.now()}`;
  const destination = new File(
    CHAT_MEDIA_DIRECTORY,
    `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${getExtension(safeName, type)}`,
  );
  await source.copy(destination);
  return {
    uri: destination.uri,
    name: safeName,
    mimeType: mimeType || null,
  };
}

function removeLocalChatMedia(uri) {
  if (typeof uri !== 'string' || !uri.startsWith(CHAT_MEDIA_DIRECTORY.uri)) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}

export { removeLocalChatMedia, saveLocalChatMedia };
