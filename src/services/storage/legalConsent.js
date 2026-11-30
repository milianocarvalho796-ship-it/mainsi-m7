import AsyncStorage from '@react-native-async-storage/async-storage';

const LEGAL_CONSENT_KEY = '@mainsi/m7/legal-consent';
const LEGAL_DOCUMENT_VERSION = '1';

async function hasCurrentLegalConsent() {
  const storedConsent = await AsyncStorage.getItem(LEGAL_CONSENT_KEY);
  if (!storedConsent) {
    return false;
  }

  const consent = JSON.parse(storedConsent);
  return consent?.version === LEGAL_DOCUMENT_VERSION && consent?.accepted === true;
}

async function saveLegalConsent() {
  const consent = {
    version: LEGAL_DOCUMENT_VERSION,
    accepted: true,
    acceptedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(LEGAL_CONSENT_KEY, JSON.stringify(consent));
  return consent;
}

export {
  hasCurrentLegalConsent,
  LEGAL_CONSENT_KEY,
  LEGAL_DOCUMENT_VERSION,
  saveLegalConsent,
};
