const friendlyMessages = {
  'auth/email-already-in-use': 'Este e-mail já possui uma conta. Entre ou use outro endereço.',
  'auth/invalid-api-key': 'O serviço de autenticação está mal configurado. Contacte o suporte.',
  'auth/invalid-credential': 'E-mail ou senha incorretos. Confira os dados e tente novamente.',
  'auth/invalid-email': 'Informe um endereço de e-mail válido.',
  'auth/operation-not-allowed': 'Este método de autenticação não está ativo. Contacte o suporte.',
  'auth/network-request-failed': 'Sem ligação à internet. Verifique a rede e tente novamente.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco antes de tentar novamente.',
  'auth/user-disabled': 'Esta conta está desativada. Contacte o suporte.',
  'auth/user-not-found': 'E-mail ou senha incorretos. Confira os dados e tente novamente.',
  'auth/weak-password': 'Escolha uma senha mais segura e tente novamente.',
  'permission-denied': 'A sua conta não tem permissão para concluir esta ação.',
  unauthenticated: 'A sua sessão expirou. Entre novamente para continuar.',
  unavailable: 'O serviço está temporariamente indisponível. Tente novamente em instantes.',
  'storage/unauthorized': 'Não tem permissão para aceder a este ficheiro.',
  'storage/retry-limit-exceeded': 'A ligação falhou durante o envio. Verifique a rede e tente novamente.',
  'storage/canceled': 'O envio do ficheiro foi cancelado.',
  'storage/unknown': 'Não foi possível enviar o ficheiro. Verifique a rede e tente novamente.',
};

function getFriendlyErrorMessage(error, fallback = 'Não foi possível concluir esta ação. Tente novamente.') {
  if (error instanceof Error && error.name === 'M7UserError') {
    return error.message;
  }
  const code = error && typeof error.code === 'string' ? error.code : '';
  if (Object.prototype.hasOwnProperty.call(friendlyMessages, code)) {
    return friendlyMessages[code];
  }
  if (code.includes('network') || code === 'deadline-exceeded') {
    return 'Sem ligação estável. Verifique a rede e tente novamente.';
  }
  return fallback;
}

export { getFriendlyErrorMessage };
