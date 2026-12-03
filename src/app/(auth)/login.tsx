import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Buildings, Key, X } from 'phosphor-react-native';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { ApiClientError } from '@/lib/api';

const DEMO_EMAIL = 'demo@shwehome.mm';
const DEMO_PASSWORD = 'Password123!';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useI18n();
  const { colors } = useAppTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError(t('common.errorGeneric'));
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.topRow}>
        <View style={styles.brandBadge}>
          <View style={[styles.brandIcon, { backgroundColor: colors.primary }]}>
            <Buildings size={18} weight="fill" color={colors.primaryText} />
          </View>
          <Text style={[styles.brandName, { color: colors.text }]}>ShweHome</Text>
        </View>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
          hitSlop={8}
        >
          <X size={20} weight="bold" color={colors.text} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.title, { color: colors.text }]}>{t('auth.loginTitle')}</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {t('auth.loginSubtitle')}
          </Text>

          {/* Demo Account Shortcut */}
          <View
            style={[
              styles.demoBox,
              { backgroundColor: colors.primarySoft, borderColor: colors.primary },
            ]}
          >
            <View style={styles.demoTextWrap}>
              <View style={styles.demoHeader}>
                <Key size={14} weight="fill" color={colors.primary} />
                <Text style={[styles.demoTitle, { color: colors.primary }]}>
                  {t('auth.demoTitle')}
                </Text>
              </View>
              <Text style={[styles.demoCreds, { color: colors.text }]}>
                {DEMO_EMAIL} · {DEMO_PASSWORD}
              </Text>
            </View>
            <Pressable
              onPress={fillDemo}
              style={[styles.demoBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.demoBtnText, { color: colors.primaryText }]}>
                {t('auth.fillDemo')}
              </Text>
            </Pressable>
          </View>

          {error && (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          )}

          <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.text }]}>{t('auth.email')}</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="demo@shwehome.mm"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
              {t('auth.password')}
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={() => void handleSubmit()}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Pressable
              onPress={() => void handleSubmit()}
              disabled={submitting}
              style={[
                styles.submitBtn,
                { backgroundColor: colors.primary, opacity: submitting ? 0.65 : 1 },
              ]}
            >
              {submitting && <ActivityIndicator size="small" color={colors.primaryText} />}
              <Text style={[styles.submitBtnText, { color: colors.primaryText }]}>
                {submitting ? t('auth.signingIn') : t('common.signIn')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: colors.textMuted }]}>
              {t('auth.noAccount')}
            </Text>
            <Pressable onPress={() => router.replace('/(auth)/register')}>
              <Text style={[styles.footerLink, { color: colors.primary }]}>
                {t('common.register')}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    gap: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  demoBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  demoTextWrap: {
    flex: 1,
    gap: 3,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  demoTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  demoCreds: {
    fontSize: 12,
    fontWeight: '600',
  },
  demoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  formCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  submitBtn: {
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});
