import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { MencePressable as Pressable } from '../components/MencePressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassPanel, GradientButton } from '../components/Atmosphere';
import MenceIcon from '../components/MenceIcon';
import { ThemedText as Text, ThemedTextInput as TextInput } from '../components/ThemedText';
import { createAccount, signIn } from '../services/authService';
import { hasCurrentLegalConsent, saveLegalConsent } from '../services/storage/legalConsent';
import { getFriendlyErrorMessage } from '../utils/errorMessages';
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
} from '../utils/validators';
import m7Theme from '../theme/m7Theme';
import { useM7Theme } from '../theme/M7ThemeProvider';

export default function LoginScreen({ onAuthSuccess }) {
  const { theme } = useM7Theme();
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [consentStatus, setConsentStatus] = useState('loading');
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentLoading, setConsentLoading] = useState(false);
  const [consentError, setConsentError] = useState('');
  const entrance = useSharedValue(0);
  const emblemRotation = useSharedValue(0);
  const emblemPulse = useSharedValue(0);
  const passwordInput = useRef(null);

  useEffect(() => {
    entrance.value = withTiming(1, { duration: 650 });
    return () => cancelAnimation(entrance);
  }, [entrance]);

  useEffect(() => {
    emblemRotation.value = withRepeat(withTiming(1, { duration: 18000 }), -1, false);
    emblemPulse.value = withRepeat(withTiming(1, { duration: 1400 }), -1, true);
    return () => {
      cancelAnimation(emblemRotation);
      cancelAnimation(emblemPulse);
    };
  }, [emblemPulse, emblemRotation]);

  useEffect(() => {
    let active = true;
    hasCurrentLegalConsent()
      .then(accepted => {
        if (active) setConsentStatus(accepted ? 'accepted' : 'required');
      })
      .catch(error => {
        if (active) {
          setConsentStatus('error');
          setConsentError(getFriendlyErrorMessage(
            error,
            'Não foi possível verificar o aceite legal neste dispositivo.',
          ));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function acceptLegalDocuments() {
    if (!consentChecked || consentLoading) return;
    setConsentLoading(true);
    setConsentError('');
    try {
      await saveLegalConsent();
      setConsentStatus('accepted');
    } catch (error) {
      setConsentError(getFriendlyErrorMessage(
        error,
        'Não foi possível guardar o aceite. Verifique o espaço disponível e tente novamente.',
      ));
    } finally {
      setConsentLoading(false);
    }
  }

  async function retryConsentCheck() {
    setConsentStatus('loading');
    setConsentError('');
    try {
      const accepted = await hasCurrentLegalConsent();
      setConsentStatus(accepted ? 'accepted' : 'required');
    } catch (error) {
      setConsentStatus('error');
      setConsentError(getFriendlyErrorMessage(
        error,
        'Não foi possível verificar o aceite legal neste dispositivo.',
      ));
    }
  }

  function changeMode(createAccount) {
    setCreatingAccount(createAccount);
    setErrorMessage('');
    setSuccessMessage('');
  }

  async function submit() {
    if (consentStatus !== 'accepted') {
      setErrorMessage('Leia e aceite os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password, { requireStrength: creatingAccount });
    if (emailError || passwordError) {
      setErrorMessage(emailError || passwordError);
      setSuccessMessage('');
      return;
    }
    if (loading) {
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    let user;
    try {
      const credential = creatingAccount
        ? await createAccount(normalizeEmail(email), password)
        : await signIn(normalizeEmail(email), password);
      user = credential.user;
    } catch (error) {
      setErrorMessage(getFriendlyErrorMessage(error, 'Não foi possível autenticar agora. Tente novamente.'));
      setLoading(false);
      return;
    }

    setLoading(false);
    setSuccessMessage(creatingAccount ? 'Conta criada com sucesso.' : 'Login realizado com sucesso.');
    if (typeof onAuthSuccess === 'function') {
      try {
        onAuthSuccess(user);
      } catch {
        setErrorMessage('A sessão foi iniciada, mas não foi possível abrir o app. Tente recarregar.');
      }
    }
  }

  const entranceStyle = useAnimatedStyle(() => ({
    opacity: entrance.value,
    transform: [{ translateY: interpolate(entrance.value, [0, 1], [18, 0]) }],
  }));
  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(emblemRotation.value, [0, 1], [0, 360])}deg` }],
  }));
  const emblemStyle = useAnimatedStyle(() => ({
    opacity: interpolate(emblemPulse.value, [0, 1], [0.78, 1]),
    transform: [{ scale: interpolate(emblemPulse.value, [0, 1], [0.97, 1.04]) }],
  }));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: 'transparent' }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.content, entranceStyle]}>
            <View style={styles.brandStage}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.orbitRing,
                  { borderColor: `${theme.colors.accentRed}66` },
                  orbitStyle,
                ]}
              />
              <Animated.View
                style={[
                  styles.brandMark,
                  {
                    borderColor: `${theme.colors.accentRed}88`,
                    shadowColor: theme.colors.accentRed,
                  },
                  emblemStyle,
                ]}
              >
                <View style={[styles.brandInner, { backgroundColor: `${theme.colors.accentRed}12` }]}>
                  <Text style={[styles.brandWordmark, { color: theme.colors.text }]}>MENCE</Text>
                  <View style={[styles.brandCore, { backgroundColor: theme.colors.accentRed }]} />
                </View>
              </Animated.View>
            </View>

            <Text style={[styles.eyebrow, { color: theme.colors.accentRed }]}>
              ACESSO PRIVADO · MENCE NETWORK
            </Text>
            <Text style={[styles.slogan, { color: theme.colors.mutedText }]}>
              UM ESPAÇO SÓ SEU
            </Text>
            <Text style={styles.title}>
              {creatingAccount ? 'Crie sua conta.' : 'Entre no seu mundo.'}
            </Text>
            <Text style={styles.subtitle}>
              {creatingAccount
                ? 'Seu próximo capítulo começa aqui.'
                : 'Seu espaço, no seu ritmo.'}
            </Text>

            <GlassPanel
              theme={theme}
              intensity={88}
              style={[styles.form, { borderColor: `${theme.colors.accentRed}4A` }]}
            >
              <View style={[styles.formTelemetry, { borderColor: theme.colors.panelBorder }]}>
                <View style={[styles.formTelemetryDot, { backgroundColor: theme.colors.success }]} />
                <Text style={styles.formTelemetryLabel}>MENCE ID</Text>
                <Text style={styles.formTelemetryStatus}>PORTAL DE ACESSO</Text>
              </View>
              <Text style={styles.fieldLabel}>E-MAIL</Text>
              <View style={[styles.inputShell, { borderColor: theme.colors.panelBorder }]}>
                <MenceIcon name="mail" color={theme.colors.accentRed} size={18} />
                <TextInput
                  accessibilityLabel="E-mail"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  editable={!loading}
                  keyboardType="email-address"
                  maxLength={254}
                  onChangeText={value => {
                    setEmail(value);
                    setErrorMessage('');
                    setSuccessMessage('');
                  }}
                  onSubmitEditing={() => passwordInput.current?.focus()}
                  placeholder="voce@exemplo.com"
                  placeholderTextColor={theme.colors.mutedText}
                  returnKeyType="next"
                  style={[styles.input, { color: theme.colors.text }]}
                  textContentType="emailAddress"
                  value={email}
                />
              </View>

              <Text style={styles.fieldLabel}>SENHA</Text>
              <View style={[styles.inputShell, { borderColor: theme.colors.panelBorder }]}>
                <MenceIcon name="lock" color={theme.colors.accentRed} size={18} />
                <TextInput
                  accessibilityLabel="Senha"
                  ref={passwordInput}
                  autoCapitalize="none"
                  autoComplete={creatingAccount ? 'new-password' : 'password'}
                  editable={!loading}
                  maxLength={128}
                  onChangeText={value => {
                    setPassword(value);
                    setErrorMessage('');
                    setSuccessMessage('');
                  }}
                  onSubmitEditing={submit}
                  placeholder={creatingAccount ? 'Mínimo de 8 caracteres' : 'A sua senha'}
                  placeholderTextColor={theme.colors.mutedText}
                  returnKeyType="go"
                  secureTextEntry={!showPassword}
                  style={[styles.input, styles.passwordInput, { color: theme.colors.text }]}
                  textContentType={creatingAccount ? 'newPassword' : 'password'}
                  value={password}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onPress={() => setShowPassword(current => !current)}
                  style={styles.passwordVisibility}
                >
                  <Text style={[styles.visibilityText, { color: theme.colors.mutedText }]}>
                    {showPassword ? 'OCULTAR' : 'VER'}
                  </Text>
                </Pressable>
              </View>

              {errorMessage ? (
                <Text accessibilityRole="alert" style={styles.errorMessage}>{errorMessage}</Text>
              ) : null}
              {successMessage ? (
                <Text accessibilityLiveRegion="polite" style={[styles.successMessage, { color: theme.colors.accentRed }]}>
                  {successMessage}
                </Text>
              ) : null}

              <GradientButton
                accessibilityLabel={creatingAccount ? 'Criar conta' : 'Entrar'}
                disabled={loading}
                theme={theme}
                onPress={submit}
                style={styles.primaryButton}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={[styles.primaryButtonText, { color: '#FFFFFF' }]}>
                    {creatingAccount ? 'CRIAR CONTA' : 'ENTRAR'}
                  </Text>
                )}
              </GradientButton>

              <View style={styles.separator}>
                <View style={[styles.separatorLine, { backgroundColor: theme.colors.panelBorder }]} />
                <Text style={styles.separatorText}>OU</Text>
                <View style={[styles.separatorLine, { backgroundColor: theme.colors.panelBorder }]} />
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={() => changeMode(!creatingAccount)}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  { borderColor: theme.colors.panelBorder },
                  pressed && styles.pressed,
                  loading && styles.disabled,
                ]}
              >
                <Text style={[styles.secondaryButtonText, { color: theme.colors.text }]}>
                  {creatingAccount ? 'JÁ TEM UMA CONTA? ENTRAR' : 'CRIAR CONTA'}
                </Text>
              </Pressable>
            </GlassPanel>

            <Text style={styles.footer}>
              CONTINUANDO, VOCÊ ACESSA A EXPERIÊNCIA MENCE.
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        animationType="fade"
        onRequestClose={() => {}}
        transparent
        visible={consentStatus !== 'accepted'}
      >
        <View style={styles.legalBackdrop}>
          <GlassPanel
            theme={theme}
            intensity={36}
            style={[styles.legalCard, { borderColor: theme.colors.panelBorder }]}
          >
            <Text style={[styles.legalEyebrow, { color: theme.colors.accentRed }]}>MENCE. / PRIVACIDADE</Text>
            <Text style={styles.legalTitle}>Antes de continuar</Text>
            {consentStatus === 'loading' ? (
              <View style={styles.consentLoading}>
                <ActivityIndicator color={theme.colors.accentRed} />
                <Text style={styles.legalBody}>Verificando seu aceite neste dispositivo…</Text>
              </View>
            ) : (
              <>
                <ScrollView style={styles.legalScroll} showsVerticalScrollIndicator>
                  <Text style={styles.legalHeading}>Termos de Uso</Text>
                  <Text style={styles.legalBody}>
                    Use o Mence de forma responsável. Você é responsável pelo conteúdo que publica e deve possuir os direitos e autorizações necessários. Não use o serviço para violar direitos de terceiros ou a legislação aplicável.
                  </Text>
                  <Text style={styles.legalHeading}>Política de Privacidade</Text>
                  <Text style={styles.legalBody}>
                    O e-mail é processado pelo Firebase para autenticação. Mensagens e anexos enviados no chat são processados pelos serviços Firebase configurados pelo operador. Preferências visuais e dados locais do app são armazenados no dispositivo via AsyncStorage. A versão web pode inicializar Firebase Analytics.
                  </Text>
                  <Text style={styles.legalBody}>
                    Você pode solicitar acesso, correção ou exclusão dos dados ao responsável pelo serviço. Responsável, contato, bases legais, prazos de retenção e eventuais transferências internacionais devem ser informados pelo operador antes da publicação. Este resumo não substitui a política completa nem uma revisão jurídica para conformidade com a LGPD.
                  </Text>
                </ScrollView>
                {consentStatus === 'error' ? (
                  <Pressable accessibilityRole="button" onPress={retryConsentCheck} style={styles.retryConsent}>
                    <Text style={[styles.retryConsentText, { color: theme.colors.accentRed }]}>TENTAR VERIFICAR NOVAMENTE</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: consentChecked }}
                  onPress={() => setConsentChecked(current => !current)}
                  style={styles.consentCheckRow}
                >
                  <View style={[
                    styles.checkbox,
                    { borderColor: consentChecked ? theme.colors.accentRed : theme.colors.mutedText },
                    consentChecked && { backgroundColor: theme.colors.accentRed },
                  ]}>
                    {consentChecked ? <Text style={styles.checkboxCheck}>✓</Text> : null}
                  </View>
                  <Text style={styles.consentCheckText}>
                    Li e aceito os Termos de Uso e a Política de Privacidade.
                  </Text>
                </Pressable>
                <GradientButton
                  accessibilityLabel="Aceitar e continuar"
                  disabled={!consentChecked || consentLoading}
                  theme={theme}
                  onPress={acceptLegalDocuments}
                  style={styles.acceptButton}
                  contentStyle={styles.acceptGradient}
                >
                  {consentLoading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={[styles.acceptButtonText, { color: '#FFFFFF' }]}>ACEITAR E CONTINUAR</Text>
                  )}
                </GradientButton>
              </>
            )}
            {consentError ? <Text accessibilityRole="alert" style={styles.consentError}>{consentError}</Text> : null}
          </GlassPanel>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
  },
  content: {
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    alignItems: 'center',
  },
  brandMark: {
    width: 156,
    height: 92,
    borderWidth: 1.5,
    borderRadius: 26,
    padding: 5,
    ...Platform.select({
      android: { elevation: 12 },
      default: {
        shadowColor: m7Theme.colors.accentRed,
        shadowOpacity: 0.48,
        shadowRadius: 24,
      },
    }),
  },
  brandStage: {
    width: 190,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  orbitRing: {
    position: 'absolute',
    width: 188,
    height: 70,
    borderWidth: 1,
    borderRadius: 94,
    borderStyle: 'dashed',
  },
  brandInner: {
    flex: 1,
    width: '100%',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWordmark: {
    fontFamily: m7Theme.fonts.display,
    fontSize: 24,
    letterSpacing: 5,
  },
  brandCore: {
    width: 34,
    height: 2,
    borderRadius: 2,
    marginTop: 9,
  },
  slogan: {
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 10,
    letterSpacing: 2.2,
    marginTop: 8,
  },
  eyebrow: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1.5,
  },
  title: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 29,
    textAlign: 'center',
    marginTop: 12,
  },
  subtitle: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.body,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 7,
    marginBottom: 21,
  },
  form: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 26,
    padding: 19,
    gap: 13,
  },
  formTelemetry: {
    minHeight: 36,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
    paddingBottom: 10,
  },
  formTelemetryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    shadowColor: m7Theme.colors.success,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 3,
  },
  formTelemetryLabel: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  formTelemetryStatus: {
    flex: 1,
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.7,
    textAlign: 'right',
  },
  fieldLabel: {
    color: m7Theme.colors.mutedText,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 1.3,
    marginTop: 2,
  },
  inputShell: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    backgroundColor: m7Theme.tokens.colors.surface,
    paddingHorizontal: m7Theme.tokens.spacing[3],
  },
  inputGlyph: {
    width: 23,
    fontSize: 15,
    textAlign: 'center',
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 8,
    paddingVertical: 0,
    fontFamily: m7Theme.fonts.body,
    fontSize: 12,
  },
  passwordInput: {
    paddingRight: 3,
  },
  passwordVisibility: {
    minHeight: 38,
    justifyContent: 'center',
    paddingLeft: 5,
  },
  visibilityText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 0.6,
  },
  errorMessage: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
    lineHeight: 14,
  },
  successMessage: {
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 9,
  },
  primaryButton: {
    width: '100%',
    minHeight: 56,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryButtonText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.55,
  },
  separator: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 1,
  },
  separatorLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  separatorText: {
    color: '#706D78',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 7,
    letterSpacing: 1,
  },
  secondaryButton: {
    width: '100%',
    minHeight: 47,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 13,
  },
  secondaryButtonText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  footer: {
    color: '#686571',
    fontFamily: m7Theme.fonts.bodyMedium,
    fontSize: 7,
    letterSpacing: 0.7,
    textAlign: 'center',
    marginTop: 18,
  },
  legalBackdrop: {
    flex: 1,
    backgroundColor: '#00000099',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  legalCard: {
    width: '100%',
    maxWidth: 430,
    maxHeight: '90%',
    borderWidth: 1,
    borderRadius: m7Theme.tokens.radii.card,
    padding: m7Theme.tokens.spacing[3],
    gap: m7Theme.tokens.spacing[3],
  },
  legalEyebrow: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 1.3,
  },
  legalTitle: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.display,
    fontSize: 20,
  },
  legalScroll: {
    maxHeight: 350,
  },
  legalHeading: {
    color: m7Theme.colors.text,
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 5,
  },
  legalBody: {
    color: '#B9B6C0',
    fontFamily: m7Theme.fonts.body,
    fontSize: 10,
    lineHeight: 16,
    marginBottom: 9,
  },
  consentLoading: {
    minHeight: 100,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  consentCheckRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxCheck: {
    color: '#000000',
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 13,
  },
  consentCheckText: {
    flex: 1,
    color: '#D8D6DE',
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
    lineHeight: 14,
  },
  acceptButton: {
    width: '100%',
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptGradient: {
    minHeight: 46,
    borderRadius: 14,
  },
  acceptButtonText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  disabled: {
    opacity: 0.5,
  },
  retryConsent: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryConsentText: {
    fontFamily: m7Theme.fonts.bodyBold,
    fontSize: 8,
    letterSpacing: 0.5,
  },
  consentError: {
    color: '#E2D1A5',
    fontFamily: m7Theme.fonts.body,
    fontSize: 9,
  },
});
