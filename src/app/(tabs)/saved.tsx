import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Heart, MagnifyingGlass, SignIn } from 'phosphor-react-native';
import { ListingCard } from '@/components/ListingCard';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { meApi } from '@/lib/api';

export default function SavedScreen() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { t } = useI18n();
  const { colors } = useAppTheme();

  const favoritesQuery = useQuery({
    queryKey: ['me', 'favorites'],
    queryFn: meApi.favorites,
    enabled: isAuthenticated,
  });

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.centerWrap, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
        <View style={styles.emptyWrap}>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
              <Heart size={34} weight="duotone" color={colors.primary} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('saved.guestTitle')}</Text>
            <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
              {t('saved.guestDesc')}
            </Text>
            <Pressable
              onPress={() => router.push('/(auth)/login')}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <SignIn size={18} weight="bold" color={colors.primaryText} />
              <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
                {t('common.signIn')}
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const items = favoritesQuery.data ?? [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>{t('tab.saved')}</Text>
        <View style={[styles.countPill, { backgroundColor: colors.primarySoft }]}>
          <Text style={[styles.countText, { color: colors.primary }]}>{items.length}</Text>
        </View>
      </View>

      {favoritesQuery.isLoading ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            items.length === 0 ? styles.emptyListContent : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={favoritesQuery.isRefetching}
              onRefresh={() => void favoritesQuery.refetch()}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.cardRow}>
              <ListingCard listing={item} showStatus />
            </View>
          )}
          ListEmptyComponent={
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: colors.surfaceMuted }]}>
                <Heart size={32} weight="regular" color={colors.textMuted} />
              </View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('saved.emptyTitle')}
              </Text>
              <Text style={[styles.cardDesc, { color: colors.textMuted }]}>
                {t('saved.emptyDesc')}
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/search')}
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              >
                <MagnifyingGlass size={18} weight="bold" color={colors.primaryText} />
                <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
                  {t('saved.explore')}
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  cardRow: {
    marginBottom: 14,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  cardDesc: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  primaryBtn: {
    height: 46,
    paddingHorizontal: 22,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    width: '100%',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
