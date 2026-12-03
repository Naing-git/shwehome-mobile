import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bathtub,
  Bed,
  Camera,
  Heart,
  MapPin,
  Ruler,
  Sparkle,
} from 'phosphor-react-native';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { listingsApi } from '@/lib/api';
import {
  formatLakhs,
  formatSqft,
  getCityLabel,
  getListingTitle,
  getPropertyTypeLabel,
  getStatusLabel,
  getTownshipLabel,
  resolvePhotoUrl,
} from '@/lib/format';
import type { ListingSummary } from '@/types/api';

interface ListingCardProps {
  listing: ListingSummary;
  compact?: boolean;
  showStatus?: boolean;
}

export function ListingCard({ listing, compact = false, showStatus = false }: ListingCardProps) {
  const { colors, isDark } = useAppTheme();
  const { lang, t } = useI18n();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [favorited, setFavorited] = useState(listing.isFavorited);
  const [toggling, setToggling] = useState(false);

  const displayTitle = getListingTitle(listing, lang);

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    if (toggling) return;
    setToggling(true);
    const next = !favorited;
    setFavorited(next);

    try {
      if (next) {
        await listingsApi.favorite(listing.id);
      } else {
        await listingsApi.unfavorite(listing.id);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['me', 'favorites'] }),
      ]);
    } catch {
      setFavorited(!next);
    } finally {
      setToggling(false);
    }
  };

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/listing/[slug]', params: { slug: listing.slug } })}
      style={({ pressed }) => [
        styles.card,
        compact && styles.cardCompact,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.94 : 1,
        },
      ]}
    >
      {/* Photo Header */}
      <View style={[styles.imageWrap, compact && styles.imageWrapCompact]}>
        <Image
          source={{ uri: resolvePhotoUrl(listing.coverPhotoUrl) }}
          style={styles.image}
          contentFit="cover"
          transition={200}
        />

        {/* Top Left Badges */}
        <View style={styles.topLeftBadges}>
          <View
            style={[
              styles.pill,
              {
                backgroundColor:
                  listing.listingType === 'sale' ? colors.primary : colors.badgeRentBg,
              },
            ]}
          >
            <Text
              style={[
                styles.pillText,
                {
                  color:
                    listing.listingType === 'sale' ? colors.primaryText : colors.badgeRentText,
                },
              ]}
            >
              {listing.listingType === 'sale' ? t('common.forSale') : t('common.forRent')}
            </Text>
          </View>

          {listing.featured && (
            <View
              style={[
                styles.pill,
                styles.rowPill,
                { backgroundColor: isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.95)' },
              ]}
            >
              <Sparkle size={11} weight="fill" color="#F59E0B" />
              <Text style={[styles.pillText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {t('common.featured')}
              </Text>
            </View>
          )}

          {showStatus && listing.status !== 'active' && (
            <View style={[styles.pill, { backgroundColor: '#D97706' }]}>
              <Text style={[styles.pillText, { color: '#FFFFFF' }]}>
                {getStatusLabel(listing.status, lang)}
              </Text>
            </View>
          )}
        </View>

        {/* Favorite Button */}
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            void handleToggleFavorite();
          }}
          hitSlop={8}
          accessibilityLabel={favorited ? 'Remove from saved homes' : 'Save property'}
          style={[
            styles.heartBtn,
            { backgroundColor: isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)' },
          ]}
        >
          <Heart
            size={18}
            weight={favorited ? 'fill' : 'regular'}
            color={favorited ? colors.heartActive : isDark ? '#E2E8F0' : '#334155'}
          />
        </Pressable>

        {/* Bottom Overlay Meta */}
        <View style={styles.bottomOverlay}>
          <View style={styles.darkTag}>
            <Text style={styles.darkTagText}>
              {getPropertyTypeLabel(listing.propertyType, lang)}
            </Text>
          </View>
          {listing.photoCount > 0 && (
            <View style={[styles.darkTag, styles.rowPill]}>
              <Camera size={12} color="#FFFFFF" />
              <Text style={styles.darkTagText}>{listing.photoCount}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Body */}
      <View style={styles.body}>
        <Text style={[styles.price, { color: colors.primary }]} numberOfLines={1}>
          {formatLakhs(listing.priceMmk, listing.rentPeriod, lang)}
        </Text>

        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {displayTitle}
        </Text>

        <View style={styles.locationRow}>
          <MapPin size={14} weight="fill" color={colors.primary} />
          <Text style={[styles.locationText, { color: colors.textMuted }]} numberOfLines={1}>
            {getTownshipLabel(listing.township, lang)}, {getCityLabel(listing.city, lang)}
          </Text>
        </View>

        <View style={[styles.specsRow, { borderTopColor: colors.border }]}>
          {listing.propertyType !== 'land' && listing.bedrooms > 0 && (
            <View style={styles.specItem}>
              <Bed size={15} color={colors.textMuted} />
              <Text style={[styles.specText, { color: colors.textMuted }]}>
                {listing.bedrooms} {listing.bedrooms === 1 ? t('common.bed') : t('common.beds')}
              </Text>
            </View>
          )}
          {listing.propertyType !== 'land' && listing.bathrooms > 0 && (
            <View style={styles.specItem}>
              <Bathtub size={15} color={colors.textMuted} />
              <Text style={[styles.specText, { color: colors.textMuted }]}>
                {listing.bathrooms} {listing.bathrooms === 1 ? t('common.bath') : t('common.baths')}
              </Text>
            </View>
          )}
          <View style={styles.specItem}>
            <Ruler size={15} color={colors.textMuted} />
            <Text style={[styles.specText, { color: colors.textMuted }]}>
              {formatSqft(listing.areaSqft, lang)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardCompact: {
    width: 280,
  },
  imageWrap: {
    width: '100%',
    height: 196,
    position: 'relative',
    backgroundColor: '#1E293B',
  },
  imageWrapCompact: {
    height: 168,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topLeftBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  darkTag: {
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  darkTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  body: {
    padding: 14,
    gap: 6,
  },
  price: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  locationText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 6,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
