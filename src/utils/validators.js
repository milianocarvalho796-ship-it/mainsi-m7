const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

function sanitizeInput(value, { multiline = false } = {}) {
  if (typeof value !== 'string') {
    return '';
  }

  let normalized = value.normalize('NFC').replace(CONTROL_CHARACTERS, '');
  if (multiline) {
    return normalized
      .replace(/\r\n?/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return normalized.replace(/\s+/g, ' ').trim();
}

function validateTextInput(value, {
  label = 'Este campo',
  required = false,
  maxLength = 4000,
  multiline = false,
} = {}) {
  const sanitized = sanitizeInput(value, { multiline });
  if (required && !sanitized) {
    return { value: sanitized, error: `${label} é obrigatório.` };
  }
  if (sanitized.length > maxLength) {
    return { value: sanitized, error: `${label} deve ter no máximo ${maxLength} caracteres.` };
  }

  return { value: sanitized, error: null };
}

function normalizeEmail(value) {
  return sanitizeInput(value).toLowerCase();
}

function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) {
    return 'Informe o seu endereço de e-mail.';
  }
  if (
    email.length > 254 ||
    !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(email)
  ) {
    return 'Informe um endereço de e-mail válido.';
  }

  const [localPart, domain] = email.split('@');
  if (
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    domain.split('.').some(label => !label || label.startsWith('-') || label.endsWith('-'))
  ) {
    return 'Informe um endereço de e-mail válido.';
  }

  return null;
}

function validatePassword(value, { requireStrength = false } = {}) {
  if (typeof value !== 'string' || value.length === 0) {
    return 'Informe a sua senha.';
  }
  if (value.length > 128 || /[\u0000-\u001F\u007F-\u009F]/.test(value)) {
    return 'A senha contém caracteres inválidos ou excede o limite permitido.';
  }
  if (value.length < 6) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (!requireStrength) {
    return null;
  }
  if (value.length < 8) {
    return 'A senha deve ter pelo menos 8 caracteres.';
  }

  const characterGroups = [
    /[a-z]/.test(value),
    /[A-Z]/.test(value),
    /\d/.test(value),
    /[^a-zA-Z0-9]/.test(value),
  ];
  if (characterGroups.filter(Boolean).length < 3) {
    return 'Use pelo menos 3 destes grupos: maiúsculas, minúsculas, números e símbolos.';
  }

  return null;
}

function validateRequiredField(value, label = 'Este campo') {
  return validateTextInput(value, { label, required: true, maxLength: 2048 }).error;
}

function validateLocalUri(value) {
  if (typeof value !== 'string' || value.length > 2048) {
    return 'O ficheiro selecionado não tem um endereço válido.';
  }

  if (!/^(file|content|ph|assets-library):\/\//i.test(value)) {
    return 'Selecione um ficheiro local válido neste dispositivo.';
  }
  return null;
}

function isValidConversationId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

export {
  isValidConversationId,
  normalizeEmail,
  sanitizeInput,
  validateEmail,
  validateLocalUri,
  validatePassword,
  validateRequiredField,
  validateTextInput,
};
