import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  HouseLine,
  MagnifyingGlass,
  MapPin,
  Moon,
  PlusCircle,
  Sparkle,
  Sun,
} from 'phosphor-react-native';
import { ListingCard } from '@/components/ListingCard';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { listingsApi, locationsApi } from '@/lib/api';
import { ALL_CITIES, getCityLabel, getLocationName, getLocationTagline } from '@/lib/format';
import type { CitySlug, ListingType } from '@/types/api';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80';

export default function ExploreScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { lang, setLang, t } = useI18n();

  const [tab, setTab] = useState<ListingType>('sale');
  const [city, setCity] = useState<CitySlug | undefined>(undefined);
  const [keyword, setKeyword] = useState('');

  const {
    data: locations = [],
    isLoading: locationsLoading,
    refetch: refetchLocations,
  } = useQuery({
    queryKey: ['locations'],
    queryFn: locationsApi.list,
  });

  const {
    data: featuredSale,
    isLoading: saleLoading,
    refetch: refetchSale,
  } = useQuery({
    queryKey: ['listings', 'mobile-home', 'sale'],
    queryFn: () => listingsApi.search({ listingType: 'sale', limit: 6, sort: 'newest' }),
  });

  const {
    data: featuredRent,
    isLoading: rentLoading,
    refetch: refetchRent,
  } = useQuery({
    queryKey: ['listings', 'mobile-home', 'rent'],
    queryFn: () => listingsApi.search({ listingType: 'rent', limit: 6, sort: 'newest' }),
  });

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchLocations(), refetchSale(), refetchRent()]);
    setRefreshing(false);
  };

  const handleSearch = () => {
    router.push({
      pathname: '/(tabs)/search',
      params: {
        listingType: tab,
        ...(city ? { city } : {}),
        ...(keyword.trim() ? { q: keyword.trim() } : {}),
      },
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.primary}
          />
        }
      >
        {/* Top App Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
              <HouseLine size={20} weight="fill" color={colors.primaryText} />
            </View>
            <View>
              <Text style={[styles.brandName, { color: colors.text }]}>ShweHome</Text>
              <Text style={[styles.brandTag, { color: colors.textMuted }]}>
                {t('brand.tagline')}
              </Text>
            </View>
          </View>

          <View style={styles.topActions}>
            {/* Language Switch */}
            <View
              style={[
                styles.langSwitch,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => setLang('en')}
                style={[
                  styles.langBtn,
                  lang === 'en' && { backgroundColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.langText,
                    { color: lang === 'en' ? colors.text : colors.textMuted },
                  ]}
                >
                  EN
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setLang('my')}
                style={[
                  styles.langBtn,
                  lang === 'my' && { backgroundColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.langText,
                    { color: lang === 'my' ? colors.text : colors.textMuted },
                  ]}
                >
                  မြန်မာ
                </Text>
              </Pressable>
            </View>

            {/* Theme Toggle */}
            <Pressable
              onPress={toggleTheme}
              accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {isDark ? (
                <Sun size={18} weight="bold" color={colors.text} />
              ) : (
                <Moon size={18} weight="bold" color={colors.text} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Hero Banner + Search Card */}
        <View style={styles.heroWrap}>
          <Image source={{ uri: HERO_IMAGE }} style={styles.heroImg} contentFit="cover" />
          <View style={styles.heroScrim} />
          <View style={styles.heroInner}>
            <View style={styles.heroBadge}>
              <Sparkle size={12} weight="fill" color="#6EE7B7" />
              <Text style={styles.heroBadgeText}>{t('explore.badge')}</Text>
            </View>
            <Text style={styles.heroTitle}>{t('explore.title')}</Text>
            <Text style={styles.heroSubtitle}>{t('explore.subtitle')}</Text>

            {/* Search Panel */}
            <View
              style={[
                styles.searchCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.tabRow, { backgroundColor: colors.surfaceMuted }]}>
                {(['sale', 'rent'] as const).map((mode) => {
                  const active = tab === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={() => setTab(mode)}
                      style={[
                        styles.tabBtn,
                        active && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabBtnText,
                          { color: active ? colors.primaryText : colors.textMuted },
                        ]}
                      >
                        {mode === 'sale' ? t('common.buy') : t('common.rent')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* City quick selector */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cityChipRow}
              >
                <Pressable
                  onPress={() => setCity(undefined)}
                  style={[
                    styles.miniChip,
                    {
                      backgroundColor: !city ? colors.primarySoft : colors.surfaceMuted,
                      borderColor: !city ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.miniChipText,
                      { color: !city ? colors.primary : colors.textMuted },
                    ]}
                  >
                    {t('search.allCities')}
                  </Text>
                </Pressable>
                {ALL_CITIES.map((c) => {
                  const active = city === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCity(active ? undefined : c)}
                      style={[
                        styles.miniChip,
                        {
                          backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniChipText,
                          { color: active ? colors.primary : colors.textMuted },
                        ]}
                      >
                        {getCityLabel(c, lang)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Keyword Input */}
              <View
                style={[
                  styles.searchInputWrap,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <MagnifyingGlass size={17} color={colors.textMuted} />
                <TextInput
                  value={keyword}
                  onChangeText={setKeyword}
                  onSubmitEditing={handleSearch}
                  returnKeyType="search"
                  placeholder={t('explore.searchPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
              </View>

              <Pressable
                onPress={handleSearch}
                style={[styles.searchBtn, { backgroundColor: colors.primary }]}
              >
                <MagnifyingGlass size={16} weight="bold" color={colors.primaryText} />
                <Text style={[styles.searchBtnText, { color: colors.primaryText }]}>
                  {t('explore.searchBtn')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Explore by City */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('explore.citiesTitle')}
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/search')}
              style={styles.seeAllRow}
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>
                {t('common.seeAll')}
              </Text>
              <ArrowRight size={14} weight="bold" color={colors.primary} />
            </Pressable>
          </View>

          {locationsLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScroll}
            >
              {locations.map((loc) => (
                <Pressable
                  key={loc.slug}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/search',
                      params: { city: loc.slug },
                    })
                  }
                  style={styles.cityCard}
                >
                  <Image source={{ uri: loc.imageUrl }} style={styles.cityImg} contentFit="cover" />
                  <View style={styles.cityScrim} />
                  <View style={styles.cityInfo}>
                    <View style={styles.cityCountBadge}>
                      <MapPin size={11} weight="fill" color="#6EE7B7" />
                      <Text style={styles.cityCountText}>
                        {t('explore.activeCount', { count: loc.activeCount })}
                      </Text>
                    </View>
                    <Text style={styles.cityName}>{getLocationName(loc, lang)}</Text>
                    <Text style={styles.cityTagline} numberOfLines={2}>
                      {getLocationTagline(loc, lang)}
                    </Text>
                    <Text style={styles.citySplit}>
                      {t('explore.saleRentSplit', {
                        sale: loc.saleCount,
                        rent: loc.rentCount,
                      })}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Featured for Sale */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('explore.featuredSale')}
            </Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/(tabs)/search', params: { listingType: 'sale' } })
              }
              style={styles.seeAllRow}
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>
                {t('common.seeAll')}
              </Text>
              <ArrowRight size={14} weight="bold" color={colors.primary} />
            </Pressable>
          </View>

          {saleLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScroll}
            >
              {(featuredSale?.data ?? []).map((item) => (
                <ListingCard key={item.id} listing={item} compact />
              ))}
            </ScrollView>
          )}
        </View>

        {/* Latest for Rent */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('explore.featuredRent')}
            </Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/(tabs)/search', params: { listingType: 'rent' } })
              }
              style={styles.seeAllRow}
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>
                {t('common.seeAll')}
              </Text>
              <ArrowRight size={14} weight="bold" color={colors.primary} />
            </Pressable>
          </View>

          {rentLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScroll}
            >
              {(featuredRent?.data ?? []).map((item) => (
                <ListingCard key={item.id} listing={item} compact />
              ))}
            </ScrollView>
          )}
        </View>

        {/* Post CTA Banner */}
        <View style={styles.ctaWrap}>
          <View style={styles.ctaCard}>
            <Text style={styles.ctaTitle}>{t('explore.ctaTitle')}</Text>
            <Text style={styles.ctaDesc}>{t('explore.ctaDesc')}</Text>
            <Pressable
              onPress={() => router.push('/(tabs)/post')}
              style={styles.ctaBtn}
            >
              <PlusCircle size={18} weight="bold" color="#022C22" />
              <Text style={styles.ctaBtnText}>{t('explore.ctaBtn')}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 11,
    fontWeight: '500',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langSwitch: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 2,
  },
  langBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  langText: {
    fontSize: 11,
    fontWeight: '700',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroWrap: {
    marginHorizontal: 16,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  heroImg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.48,
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2,6,23,0.45)',
  },
  heroInner: {
    padding: 18,
    gap: 10,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 32,
  },
  heroSubtitle: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 20,
  },
  searchCard: {
    marginTop: 6,
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 3,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cityChipRow: {
    gap: 6,
  },
  miniChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  miniChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 999,
    paddingVertical: 12,
  },
  searchBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  seeAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
  },
  loader: {
    paddingVertical: 30,
  },
  hScroll: {
    paddingHorizontal: 16,
    gap: 14,
  },
  cityCard: {
    width: 230,
    height: 175,
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#0F172A',
  },
  cityImg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  cityScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2,6,23,0.48)',
  },
  cityInfo: {
    padding: 14,
    gap: 4,
  },
  cityCountBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cityCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cityName: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  cityTagline: {
    color: '#E2E8F0',
    fontSize: 11,
    lineHeight: 16,
  },
  citySplit: {
    color: '#A7F3D0',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  ctaWrap: {
    paddingHorizontal: 16,
    marginTop: 28,
  },
  ctaCard: {
    backgroundColor: '#064E3B',
    borderRadius: 24,
    padding: 20,
    gap: 10,
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  ctaDesc: {
    color: '#D1FAE5',
    fontSize: 13,
    lineHeight: 20,
  },
  ctaBtn: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  ctaBtnText: {
    color: '#022C22',
    fontSize: 13,
    fontWeight: '800',
  },
});
