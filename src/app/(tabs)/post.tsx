import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, SignIn, UserPlus } from 'phosphor-react-native';
import { ListingForm } from '@/components/ListingForm';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { listingsApi } from '@/lib/api';
import type { ListingWritePayload } from '@/types/api';

export default function PostScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useI18n();
  const { colors } = useAppTheme();

  const [formKey, setFormKey] = useState(0);

  const createMutation = useMutation({
    mutationFn: (payload: ListingWritePayload) => listingsApi.create(payload),
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['locations'] }),
        queryClient.invalidateQueries({ queryKey: ['me', 'listings'] }),
      ]);
      setFormKey((k) => k + 1);
      router.push({ pathname: '/listing/[slug]', params: { slug: created.slug } });
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.centerWrap, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
        <View style={styles.guestWrap}>
          <View
            style={[
              styles.guestCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.guestIcon, { backgroundColor: colors.primarySoft }]}>
              <PlusCircle size={36} weight="duotone" color={colors.primary} />
            </View>
            <Text style={[styles.guestTitle, { color: colors.text }]}>{t('post.guestTitle')}</Text>
            <Text style={[styles.guestDesc, { color: colors.textMuted }]}>
              {t('post.guestDesc')}
            </Text>

            <View style={styles.guestActions}>
              <Pressable
                onPress={() => router.push('/(auth)/login')}
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              >
                <SignIn size={18} weight="bold" color={colors.primaryText} />
                <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
                  {t('common.signIn')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(auth)/register')}
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <UserPlus size={18} weight="bold" color={colors.text} />
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                  {t('common.register')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('post.title')}</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>{t('post.subtitle')}</Text>
          </View>

          <ListingForm
            key={formKey}
            mode="create"
            submitting={createMutation.isPending}
            onSubmit={async (payload) => {
              await createMutation.mutateAsync(payload);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  guestCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  guestIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  guestTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  guestDesc: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  guestActions: {
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
});
