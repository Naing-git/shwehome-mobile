import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Buildings,
  ChatCircleText,
  CheckCircle,
  Desktop,
  EnvelopeSimple,
  Globe,
  Moon,
  PencilSimple,
  Phone,
  Plus,
  SignIn,
  SignOut,
  Sun,
  Trash,
  UserCircle,
  UserPlus,
} from 'phosphor-react-native';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme, type ThemePreference } from '@/context/ThemeContext';
import { ApiClientError, authApi, listingsApi, meApi } from '@/lib/api';
import {
  formatLakhs,
  formatRelativeDate,
  getCityLabel,
  getListingTitle,
  getStatusLabel,
  getTownshipLabel,
  resolvePhotoUrl,
} from '@/lib/format';
import type { ListingStatus, ListingSummary } from '@/types/api';

type ProfileTab = 'listings' | 'inquiries' | 'settings';

const STATUS_OPTIONS: ListingStatus[] = ['active', 'sold', 'rented', 'archived'];

export default function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading, logout, refreshUser } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { preference, setPreference, colors } = useAppTheme();

  const [activeTab, setActiveTab] = useState<ProfileTab>('listings');
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
    setBio(user?.bio ?? '');
  }, [user]);

  const myListingsQuery = useQuery({
    queryKey: ['me', 'listings'],
    queryFn: meApi.listings,
    enabled: isAuthenticated,
  });

  const inquiriesQuery = useQuery({
    queryKey: ['me', 'inquiries'],
    queryFn: meApi.inquiries,
    enabled: isAuthenticated,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ListingStatus }) =>
      listingsApi.update(id, { status }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['me', 'listings'] }),
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['locations'] }),
      ]);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => listingsApi.remove(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['me', 'listings'] }),
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['locations'] }),
        queryClient.invalidateQueries({ queryKey: ['me', 'favorites'] }),
      ]);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: () =>
      authApi.updateMe({
        name: name.trim(),
        phone: phone.trim(),
        bio: bio.trim() || null,
      }),
    onSuccess: async () => {
      setProfileError(null);
      setProfileSaved(true);
      await refreshUser();
      setTimeout(() => setProfileSaved(false), 3000);
    },
    onError: (err) => {
      setProfileSaved(false);
      setProfileError(err instanceof ApiClientError ? err.message : t('common.errorGeneric'));
    },
  });

  const confirmDelete = (item: ListingSummary) => {
    const title = getListingTitle(item, lang);
    const msg = t('detail.deleteConfirmMsg', { title });
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(msg)) {
        deleteMutation.mutate(item.id);
      }
      return;
    }
    Alert.alert(t('detail.deleteConfirmTitle'), msg, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => deleteMutation.mutate(item.id),
      },
    ]);
  };

  const renderPreferencesCard = () => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Language Switch */}
      <View style={styles.prefRowHeader}>
        <Globe size={18} weight="bold" color={colors.primary} />
        <Text style={[styles.prefTitle, { color: colors.text }]}>{t('settings.language')}</Text>
      </View>
      <View style={styles.row2}>
        {(
          [
            { code: 'en', label: 'English' },
            { code: 'my', label: 'မြန်မာ (Burmese)' },
          ] as const
        ).map((item) => {
          const active = lang === item.code;
          return (
            <Pressable
              key={item.code}
              onPress={() => setLang(item.code)}
              style={[
                styles.prefPill,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceMuted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.prefPillText,
                  { color: active ? colors.primaryText : colors.text },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Theme Switch */}
      <View style={[styles.prefRowHeader, { marginTop: 14 }]}>
        <Sun size={18} weight="bold" color={colors.primary} />
        <Text style={[styles.prefTitle, { color: colors.text }]}>{t('settings.appearance')}</Text>
      </View>
      <View style={styles.row3}>
        {(
          [
            { key: 'light', label: t('theme.light'), Icon: Sun },
            { key: 'dark', label: t('theme.dark'), Icon: Moon },
            { key: 'system', label: t('theme.system'), Icon: Desktop },
          ] as Array<{ key: ThemePreference; label: string; Icon: typeof Sun }>
        ).map(({ key, label, Icon }) => {
          const active = preference === key;
          return (
            <Pressable
              key={key}
              onPress={() => setPreference(key)}
              style={[
                styles.prefPill,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Icon
                size={15}
                weight={active ? 'fill' : 'regular'}
                color={active ? colors.primary : colors.textMuted}
              />
              <Text
                style={[
                  styles.prefPillText,
                  { color: active ? colors.primary : colors.text },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.centerWrap, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>{t('tab.profile')}</Text>

          <View
            style={[
              styles.guestCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.avatarCircle, { backgroundColor: colors.primarySoft }]}>
              <UserCircle size={40} weight="duotone" color={colors.primary} />
            </View>
            <Text style={[styles.guestTitle, { color: colors.text }]}>
              {t('profile.guestTitle')}
            </Text>
            <Text style={[styles.guestDesc, { color: colors.textMuted }]}>
              {t('profile.guestDesc')}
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

          {renderPreferencesCard()}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const myListings = myListingsQuery.data ?? [];
  const activeCount = myListings.filter((l) => l.status === 'active').length;
  const inquiries = inquiriesQuery.data ?? [];
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const isRefreshing = myListingsQuery.isRefetching || inquiriesQuery.isRefetching;
  const onRefresh = () => {
    void myListingsQuery.refetch();
    void inquiriesQuery.refetch();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* User Summary Header */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.userRow}>
            <View style={[styles.initialsBadge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.initialsText, { color: colors.primaryText }]}>
                {initials || 'U'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={[styles.userMeta, { color: colors.textMuted }]} numberOfLines={1}>
                {user.email}
              </Text>
              {user.phone ? (
                <Text style={[styles.userMeta, { color: colors.textMuted }]} numberOfLines={1}>
                  {user.phone}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/post')}
              style={[styles.postMiniBtn, { backgroundColor: colors.primarySoft }]}
            >
              <Plus size={16} weight="bold" color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statPill, { backgroundColor: colors.surfaceMuted }]}>
              <Text style={[styles.statVal, { color: colors.text }]}>{myListings.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {t('profile.myListings')}
              </Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.statVal, { color: colors.primary }]}>{activeCount}</Text>
              <Text style={[styles.statLabel, { color: colors.primary }]}>
                {t('profile.activePublic', { count: activeCount })}
              </Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: colors.surfaceMuted }]}>
              <Text style={[styles.statVal, { color: colors.text }]}>{inquiries.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {t('profile.inquiries')}
              </Text>
            </View>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View style={[styles.tabsBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {(
            [
              { key: 'listings', label: t('profile.myListings'), Icon: Buildings },
              { key: 'inquiries', label: t('profile.inquiries'), Icon: ChatCircleText },
              { key: 'settings', label: t('profile.settings'), Icon: UserCircle },
            ] as const
          ).map(({ key, label, Icon }) => {
            const active = activeTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setActiveTab(key)}
                style={[
                  styles.tabBtn,
                  active && { backgroundColor: colors.primary },
                ]}
              >
                <Icon
                  size={15}
                  weight={active ? 'fill' : 'regular'}
                  color={active ? colors.primaryText : colors.textMuted}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    { color: active ? colors.primaryText : colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* TAB 1: My Listings */}
        {activeTab === 'listings' && (
          <View style={styles.sectionGap}>
            {myListingsQuery.isLoading ? (
              <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
            ) : myListings.length === 0 ? (
              <View
                style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Buildings size={30} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {t('profile.noListings')}
                </Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/post')}
                  style={[styles.smallCtaBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.smallCtaText, { color: colors.primaryText }]}>
                    {t('explore.ctaBtn')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              myListings.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.ownedCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/listing/[slug]', params: { slug: item.slug } })
                    }
                    style={styles.ownedTopRow}
                  >
                    {item.coverPhotoUrl ? (
                      <Image
                        source={{ uri: resolvePhotoUrl(item.coverPhotoUrl) }}
                        style={styles.ownedThumb}
                        contentFit="cover"
                      />
                    ) : (
                      <View
                        style={[styles.ownedThumb, { backgroundColor: colors.surfaceMuted }]}
                      />
                    )}
                    <View style={styles.ownedMeta}>
                      <Text style={[styles.ownedTitle, { color: colors.text }]} numberOfLines={2}>
                        {getListingTitle(item, lang)}
                      </Text>
                      <Text style={[styles.ownedPrice, { color: colors.primary }]}>
                        {formatLakhs(item.priceMmk, item.rentPeriod, lang)}
                      </Text>
                      <Text style={[styles.ownedLoc, { color: colors.textMuted }]} numberOfLines={1}>
                        {getTownshipLabel(item.township, lang)}, {getCityLabel(item.city, lang)}
                      </Text>
                    </View>
                  </Pressable>

                  {/* Status quick chips */}
                  <View style={styles.statusRow}>
                    {STATUS_OPTIONS.map((st) => {
                      const active = item.status === st;
                      return (
                        <Pressable
                          key={st}
                          disabled={statusMutation.isPending}
                          onPress={() => {
                            if (!active) {
                              statusMutation.mutate({ id: item.id, status: st });
                            }
                          }}
                          style={[
                            styles.statusChip,
                            {
                              backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusChipText,
                              { color: active ? colors.primary : colors.textMuted },
                            ]}
                          >
                            {getStatusLabel(st, lang)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={[styles.ownedActions, { borderTopColor: colors.border }]}>
                    <Pressable
                      onPress={() =>
                        router.push({ pathname: '/listing/edit/[id]', params: { id: item.id } })
                      }
                      style={[
                        styles.ownedActionBtn,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <PencilSimple size={15} weight="bold" color={colors.text} />
                      <Text style={[styles.ownedActionText, { color: colors.text }]}>
                        {t('common.edit')}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDelete(item)}
                      disabled={deleteMutation.isPending}
                      style={[
                        styles.ownedActionBtn,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                      ]}
                    >
                      <Trash size={15} weight="bold" color={colors.danger} />
                      <Text style={[styles.ownedActionText, { color: colors.danger }]}>
                        {t('common.delete')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* TAB 2: Inquiries */}
        {activeTab === 'inquiries' && (
          <View style={styles.sectionGap}>
            {inquiriesQuery.isLoading ? (
              <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
            ) : inquiries.length === 0 ? (
              <View
                style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <ChatCircleText size={30} color={colors.textMuted} />
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {t('profile.noInquiries')}
                </Text>
              </View>
            ) : (
              inquiries.map((inq) => {
                const listingTitle =
                  lang === 'my' && inq.listingTitleMy ? inq.listingTitleMy : inq.listingTitle;
                return (
                  <View
                    key={inq.id}
                    style={[
                      styles.card,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/listing/[slug]',
                          params: { slug: inq.listingSlug },
                        })
                      }
                    >
                      <Text style={[styles.inqForLabel, { color: colors.primary }]} numberOfLines={2}>
                        {t('profile.inquiryFor')} {listingTitle}
                      </Text>
                    </Pressable>

                    <Text style={[styles.inqMessage, { color: colors.text }]}>{inq.message}</Text>

                    <View style={[styles.inqFooter, { borderTopColor: colors.border }]}>
                      <View style={styles.inqSender}>
                        <Text style={[styles.inqSenderName, { color: colors.text }]}>
                          {inq.senderName}
                        </Text>
                        <Text style={[styles.inqTime, { color: colors.textMuted }]}>
                          {formatRelativeDate(inq.createdAt, lang)}
                        </Text>
                      </View>

                      <View style={styles.inqContactRow}>
                        <Pressable
                          onPress={() => void Linking.openURL(`tel:${inq.senderPhone}`)}
                          style={[styles.callChip, { backgroundColor: colors.primary }]}
                        >
                          <Phone size={14} weight="fill" color={colors.primaryText} />
                          <Text style={[styles.callChipText, { color: colors.primaryText }]}>
                            {inq.senderPhone}
                          </Text>
                        </Pressable>

                        {inq.senderEmail ? (
                          <Pressable
                            onPress={() => void Linking.openURL(`mailto:${inq.senderEmail}`)}
                            style={[
                              styles.mailChip,
                              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                            ]}
                          >
                            <EnvelopeSimple size={14} color={colors.text} />
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* TAB 3: Profile & Preferences */}
        {activeTab === 'settings' && (
          <View style={styles.sectionGap}>
            {renderPreferencesCard()}

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {profileError && (
                <View
                  style={[
                    styles.alertBox,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <Text style={[styles.alertText, { color: colors.danger }]}>{profileError}</Text>
                </View>
              )}
              {profileSaved && (
                <View
                  style={[
                    styles.alertBox,
                    styles.alertRow,
                    { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                  ]}
                >
                  <CheckCircle size={16} weight="fill" color={colors.primary} />
                  <Text style={[styles.alertText, { color: colors.primary }]}>
                    {t('profile.saved')}
                  </Text>
                </View>
              )}

              <Text style={[styles.fieldLabel, { color: colors.text }]}>{t('auth.fullName')}</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              <Text style={[styles.fieldLabel, { color: colors.text, marginTop: 12 }]}>
                {t('auth.phone')}
              </Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              <Text style={[styles.fieldLabel, { color: colors.text, marginTop: 12 }]}>
                {t('profile.bio')}
              </Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                multiline
                numberOfLines={3}
                style={[
                  styles.input,
                  styles.textarea,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              <Pressable
                onPress={() => updateProfileMutation.mutate()}
                disabled={updateProfileMutation.isPending}
                style={[
                  styles.primaryBtn,
                  {
                    backgroundColor: colors.primary,
                    marginTop: 16,
                    opacity: updateProfileMutation.isPending ? 0.65 : 1,
                  },
                ]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
                  {updateProfileMutation.isPending ? t('common.saving') : t('common.save')}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => void logout()}
              style={[
                styles.signOutBtn,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <SignOut size={18} weight="bold" color={colors.danger} />
              <Text style={[styles.signOutText, { color: colors.danger }]}>
                {t('common.signOut')}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Always show quick appearance/language toggle below Listings/Inquiries too */}
        {activeTab !== 'settings' && renderPreferencesCard()}
      </ScrollView>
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
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
    gap: 14,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  guestCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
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
    height: 46,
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
    height: 46,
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
  prefRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  prefTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  row2: {
    flexDirection: 'row',
    gap: 8,
  },
  row3: {
    flexDirection: 'row',
    gap: 8,
  },
  prefPill: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  prefPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  initialsBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 19,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
  },
  userMeta: {
    fontSize: 12,
  },
  postMiniBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  statPill: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontSize: 17,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  tabsBar: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionGap: {
    gap: 12,
  },
  loader: {
    marginVertical: 24,
  },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  smallCtaBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  smallCtaText: {
    fontSize: 13,
    fontWeight: '700',
  },
  ownedCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  ownedTopRow: {
    flexDirection: 'row',
    gap: 12,
  },
  ownedThumb: {
    width: 84,
    height: 84,
    borderRadius: 12,
  },
  ownedMeta: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  ownedTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  ownedPrice: {
    fontSize: 15,
    fontWeight: '800',
  },
  ownedLoc: {
    fontSize: 12,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ownedActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  ownedActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ownedActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  inqForLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inqMessage: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  inqFooter: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  inqSender: {
    gap: 2,
  },
  inqSenderName: {
    fontSize: 13,
    fontWeight: '700',
  },
  inqTime: {
    fontSize: 11,
  },
  inqContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  callChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  callChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mailChip: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  textarea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  alertBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginBottom: 12,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '600',
  },
  signOutBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
