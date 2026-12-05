import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  isValidConversationId,
  validateTextInput,
  validateLocalUri,
} from '../../utils/validators';

const QUEUE_STORAGE_KEY = '@mainsi/m7/offline-queue';

let pendingOperation = Promise.resolve();

function runExclusive(operation) {
  const result = pendingOperation.then(operation);
  pendingOperation = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function readQueue() {
  const storedQueue = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
  if (storedQueue === null) {
    return [];
  }

  const queue = JSON.parse(storedQueue);
  if (!Array.isArray(queue)) {
    throw new Error(`Invalid offline queue data at ${QUEUE_STORAGE_KEY}`);
  }

  return queue.map(normalizeQueueItem);
}

async function writeQueue(queue) {
  await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
}

function userError(message) {
  const error = new Error(message);
  error.name = 'M7UserError';
  return error;
}

function assertJsonSafe(value, ancestors = new WeakSet(), depth = 0) {
  if (
    value === null ||
    (typeof value === 'string' && value.length <= 65536) ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  ) {
    return;
  }
  if (
    typeof value !== 'object' ||
    ancestors.has(value) ||
    depth >= 8
  ) {
    throw userError('A mensagem contém dados inválidos e não pode ser guardada.');
  }

  ancestors.add(value);
  const values = Array.isArray(value) ? value : Object.values(value);
  if (
    values.length > 1000 ||
    (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype)
  ) {
    throw userError('O formato da mensagem não é suportado.');
  }
  for (const nestedValue of values) {
    assertJsonSafe(nestedValue, ancestors, depth + 1);
  }
  ancestors.delete(value);
}

function normalizeQueueItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw userError('O formato da mensagem offline não é válido.');
  }
  assertJsonSafe(item);
  if (JSON.stringify(item).length > 100000) {
    throw userError('A mensagem é demasiado grande para guardar offline.');
  }

  if (item.kind !== 'chat-message') {
    return item;
  }
  if (!isValidConversationId(item.conversationId)) {
    throw userError('Esta conversa não tem um identificador válido.');
  }
  const textResult = validateTextInput(item.text || '', {
    label: 'A mensagem',
    maxLength: 4000,
    multiline: true,
  });
  const attachment = item.attachment;
  const attachmentError = attachment
    ? ['audio', 'image'].includes(attachment.type)
      ? validateLocalUri(attachment.uri)
      : 'O anexo da mensagem não é suportado.'
    : null;
  if (textResult.error || attachmentError || (!textResult.value && !attachment)) {
    if (!textResult.value && !attachment) {
      throw userError('A mensagem precisa ter texto ou um áudio gravado.');
    }
    if (attachmentError) throw userError(attachmentError);
    throw userError(textResult.error);
  }
  if (
    typeof item.id !== 'string' ||
    item.id.length > 160 ||
    item.status !== 'queued' ||
    typeof item.createdAt !== 'string'
  ) {
    throw userError('Os dados da mensagem offline estão incompletos.');
  }

  return { ...item, text: textResult.value, ...(attachment ? { attachment } : {}) };
}

const offlineQueue = {
  enqueue(item) {
    let normalizedItem;
    try {
      normalizedItem = normalizeQueueItem(item);
    } catch (error) {
      return Promise.reject(error);
    }

    return runExclusive(async () => {
      const queue = await readQueue();
      if (queue.length >= 500) {
        throw userError('A fila offline está cheia. Envie ou remova mensagens pendentes antes de continuar.');
      }
      if (
        normalizedItem.attachment &&
        queue.filter(queuedItem => queuedItem?.kind === 'chat-message' && queuedItem.attachment).length >= 20
      ) {
        throw userError('A fila local já contém 20 anexos. Envie ou remova anexos pendentes antes de continuar.');
      }
      const nextQueue = [...queue, normalizedItem];
      if (JSON.stringify(nextQueue).length > 2000000) {
        throw userError('A fila offline excedeu o espaço permitido neste dispositivo.');
      }
      await writeQueue(nextQueue);
      return normalizedItem;
    });
  },

  getAll() {
    return runExclusive(readQueue);
  },

  dequeue() {
    return runExclusive(async () => {
      const queue = await readQueue();
      if (queue.length === 0) {
        return null;
      }

      const [item] = queue;
      await writeQueue(queue.slice(1));
      return item;
    });
  },

  clear() {
    return runExclusive(() => AsyncStorage.removeItem(QUEUE_STORAGE_KEY));
  },
};

export { QUEUE_STORAGE_KEY };
export default offlineQueue;
