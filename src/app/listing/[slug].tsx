import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bathtub,
  Bed,
  Buildings,
  CheckCircle,
  Eye,
  Heart,
  MapPin,
  PaperPlaneRight,
  PencilSimple,
  Phone,
  Ruler,
  Sparkle,
  Stairs,
  Trash,
  X,
} from 'phosphor-react-native';
import { ListingCard } from '@/components/ListingCard';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { ApiClientError, listingsApi } from '@/lib/api';
import {
  formatLakhs,
  formatMmk,
  formatRelativeDate,
  formatSqft,
  getAmenityLabel,
  getCityLabel,
  getFurnishingLabel,
  getListingDescription,
  getListingTitle,
  getPropertyTypeLabel,
  getStatusLabel,
  getTownshipLabel,
  resolvePhotoUrl,
} from '@/lib/format';
import type { ListingStatus } from '@/types/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STATUS_CYCLE: ListingStatus[] = ['active', 'sold', 'rented', 'archived'];

export default function ListingDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors, isDark } = useAppTheme();
  const { lang, t } = useI18n();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: listing, isLoading, isError } = useQuery({
    queryKey: ['listing', slug],
    queryFn: () => listingsApi.getByIdOrSlug(slug!),
    enabled: Boolean(slug),
  });

  const [photoIndex, setPhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sendingInquiry, setSendingInquiry] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);

  useEffect(() => {
    if (listing) setFavorited(listing.isFavorited);
  }, [listing]);

  useEffect(() => {
    if (user) {
      setSenderName((prev) => prev || user.name);
      setSenderPhone((prev) => prev || user.phone);
      setSenderEmail((prev) => prev || user.email);
    }
  }, [user]);

  const handleToggleFavorite = async () => {
    if (!listing) return;
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    const next = !favorited;
    setFavorited(next);
    try {
      if (next) await listingsApi.favorite(listing.id);
      else await listingsApi.unfavorite(listing.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['me', 'favorites'] }),
      ]);
    } catch {
      setFavorited(!next);
    }
  };

  const handleCall = () => {
    if (!listing) return;
    const phone = listing.contactPhone.replace(/\s+/g, '');
    void Linking.openURL(`tel:${phone}`);
  };

  const handleSendInquiry = async () => {
    if (!listing) return;
    setInquiryError(null);
    if (senderName.trim().length < 2 || senderPhone.trim().length < 6 || message.trim().length < 10) {
      setInquiryError('Please enter your name, phone number, and a message (min 10 chars).');
      return;
    }
    setSendingInquiry(true);
    try {
      await listingsApi.sendInquiry(listing.id, {
        senderName: senderName.trim(),
        senderPhone: senderPhone.trim(),
        senderEmail: senderEmail.trim() || undefined,
        message: message.trim(),
      });
      setInquirySent(true);
      setMessage('');
    } catch (err) {
      setInquiryError(err instanceof ApiClientError ? err.message : t('common.errorGeneric'));
    } finally {
      setSendingInquiry(false);
    }
  };

  const handleStatusChange = async (status: ListingStatus) => {
    if (!listing) return;
    try {
      await listingsApi.update(listing.id, { status });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['listing', slug] }),
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['me', 'listings'] }),
        queryClient.invalidateQueries({ queryKey: ['locations'] }),
      ]);
    } catch {
      // ignore
    }
  };

  const performDelete = async () => {
    if (!listing) return;
    try {
      await listingsApi.remove(listing.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['me', 'listings'] }),
        queryClient.invalidateQueries({ queryKey: ['locations'] }),
      ]);
      router.replace('/(tabs)/profile');
    } catch {
      // ignore
    }
  };

  const handleDeletePrompt = () => {
    if (!listing) return;
    const displayTitle = getListingTitle(listing, lang);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(t('detail.deleteConfirmMsg', { title: displayTitle }))) {
        void performDelete();
      }
      return;
    }
    Alert.alert(
      t('detail.deleteConfirmTitle'),
      t('detail.deleteConfirmMsg', { title: displayTitle }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: () => void performDelete() },
      ],
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (isError || !listing) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background, padding: 24 }]}>
        <Text style={[styles.notFoundTitle, { color: colors.text }]}>{t('detail.notFound')}</Text>
        <Text style={[styles.notFoundDesc, { color: colors.textMuted }]}>
          {t('detail.notFoundDesc')}
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backPrimaryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.backPrimaryText, { color: colors.primaryText }]}>
            {t('common.back')}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const displayTitle = getListingTitle(listing, lang);
  const displayDesc = getListingDescription(listing, lang);
  const cityLabel = getCityLabel(listing.city, lang);
  const townshipLabel = getTownshipLabel(listing.township, lang);
  const isOwner = Boolean(user && user.id === listing.owner.id);
  const photos =
    listing.photos.length > 0
      ? listing.photos
      : [{ id: 'fallback', url: resolvePhotoUrl(null), caption: displayTitle, sortOrder: 0, isCover: true }];

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.surfaceMuted, borderColor: colors.border, color: colors.text },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Photo Carousel */}
        <View style={styles.carouselWrap}>
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setPhotoIndex(idx);
            }}
            renderItem={({ item }) => (
              <Pressable onPress={() => setLightboxOpen(true)}>
                <Image
                  source={{ uri: resolvePhotoUrl(item.url) }}
                  style={{ width: SCREEN_WIDTH, height: 290 }}
                  contentFit="cover"
                />
              </Pressable>
            )}
          />

          {/* Overlay Header Actions */}
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            style={styles.overlayBackBtn}
          >
            <ArrowLeft size={20} weight="bold" color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => void handleToggleFavorite()}
            accessibilityLabel={favorited ? 'Unsave listing' : 'Save listing'}
            style={styles.overlayHeartBtn}
          >
            <Heart
              size={20}
              weight={favorited ? 'fill' : 'regular'}
              color={favorited ? '#FB7185' : '#FFFFFF'}
            />
          </Pressable>

          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {photoIndex + 1} / {photos.length}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          {/* Owner Controls */}
          {isOwner && (
            <View
              style={[
                styles.ownerCard,
                { backgroundColor: colors.primarySoft, borderColor: colors.primary },
              ]}
            >
              <View style={styles.ownerTop}>
                <Text style={[styles.ownerBadgeText, { color: colors.primary }]}>
                  {t('detail.yourListing')} · {getStatusLabel(listing.status, lang)}
                </Text>
                <View style={styles.ownerBtns}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/listing/edit/[id]', params: { id: listing.id } })
                    }
                    style={[styles.smallBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                  >
                    <PencilSimple size={14} color={colors.text} />
                    <Text style={[styles.smallBtnText, { color: colors.text }]}>
                      {t('common.edit')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleDeletePrompt}
                    style={[styles.smallBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
                  >
                    <Trash size={14} color={colors.danger} />
                  </Pressable>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusRow}>
                {STATUS_CYCLE.map((st) => {
                  const active = listing.status === st;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => void handleStatusChange(st)}
                      style={[
                        styles.statusChip,
                        {
                          backgroundColor: active ? colors.primary : colors.card,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          { color: active ? colors.primaryText : colors.text },
                        ]}
                      >
                        {getStatusLabel(st, lang)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Badges */}
          <View style={styles.badgeRow}>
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

            <View style={[styles.pill, { backgroundColor: colors.surfaceMuted }]}>
              <Text style={[styles.pillText, { color: colors.text }]}>
                {getPropertyTypeLabel(listing.propertyType, lang)}
              </Text>
            </View>

            {listing.featured && (
              <View
                style={[
                  styles.pill,
                  styles.rowPill,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Sparkle size={12} weight="fill" color="#F59E0B" />
                <Text style={[styles.pillText, { color: colors.text }]}>
                  {t('common.featured')}
                </Text>
              </View>
            )}
          </View>

          {/* Price & Title */}
          <View style={styles.titleBlock}>
            <Text style={[styles.price, { color: colors.primary }]}>
              {formatLakhs(listing.priceMmk, listing.rentPeriod, lang)}
            </Text>
            <Text style={[styles.mmkSub, { color: colors.textMuted }]}>
              {formatMmk(listing.priceMmk, lang)}
              {listing.rentPeriod === 'month'
                ? t('detail.perMonth')
                : listing.rentPeriod === 'year'
                  ? t('detail.perYear')
                  : ''}
            </Text>

            <Text style={[styles.title, { color: colors.text }]}>{displayTitle}</Text>
            <View style={styles.locationRow}>
              <MapPin size={15} weight="fill" color={colors.primary} />
              <Text style={[styles.locationText, { color: colors.textMuted }]}>
                {listing.address} · {townshipLabel}, {cityLabel}
              </Text>
            </View>
          </View>

          {/* Specs Grid */}
          <View style={styles.specsGrid}>
            {listing.propertyType !== 'land' && (
              <View style={[styles.specCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                  {t('detail.bedrooms')}
                </Text>
                <View style={styles.specValRow}>
                  <Bed size={16} color={colors.primary} />
                  <Text style={[styles.specVal, { color: colors.text }]}>{listing.bedrooms}</Text>
                </View>
              </View>
            )}
            {listing.propertyType !== 'land' && (
              <View style={[styles.specCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                  {t('detail.bathrooms')}
                </Text>
                <View style={styles.specValRow}>
                  <Bathtub size={16} color={colors.primary} />
                  <Text style={[styles.specVal, { color: colors.text }]}>{listing.bathrooms}</Text>
                </View>
              </View>
            )}
            <View style={[styles.specCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                {t('detail.area')}
              </Text>
              <View style={styles.specValRow}>
                <Ruler size={16} color={colors.primary} />
                <Text style={[styles.specVal, { color: colors.text }]}>
                  {formatSqft(listing.areaSqft, lang)}
                </Text>
              </View>
            </View>
            <View style={[styles.specCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                {t('detail.furnishing')}
              </Text>
              <View style={styles.specValRow}>
                <Buildings size={16} color={colors.primary} />
                <Text style={[styles.specValSmall, { color: colors.text }]} numberOfLines={1}>
                  {getFurnishingLabel(listing.furnishing, lang)}
                </Text>
              </View>
            </View>
            {listing.floorLevel !== null && (
              <View style={[styles.specCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                  {t('detail.floor')}
                </Text>
                <View style={styles.specValRow}>
                  <Stairs size={16} color={colors.primary} />
                  <Text style={[styles.specVal, { color: colors.text }]}>
                    {t('detail.level', { n: listing.floorLevel })}
                  </Text>
                </View>
              </View>
            )}
            <View style={[styles.specCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                {t('detail.views')}
              </Text>
              <View style={styles.specValRow}>
                <Eye size={16} color={colors.primary} />
                <Text style={[styles.specVal, { color: colors.text }]}>{listing.viewsCount}</Text>
              </View>
            </View>
          </View>

          {/* Overview */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('detail.overview')}
            </Text>
            <Text style={[styles.descText, { color: colors.textMuted }]}>{displayDesc}</Text>
            <Text style={[styles.listedDate, { color: colors.textMuted }]}>
              {t('detail.listed', { time: formatRelativeDate(listing.createdAt, lang) })}
            </Text>
          </View>

          {/* Amenities */}
          {listing.amenities.length > 0 && (
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('detail.amenities')}
              </Text>
              <View style={styles.amenitiesWrap}>
                {listing.amenities.map((slugItem) => (
                  <View
                    key={slugItem}
                    style={[
                      styles.amenityChip,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    <CheckCircle size={15} weight="fill" color={colors.primary} />
                    <Text style={[styles.amenityText, { color: colors.text }]}>
                      {getAmenityLabel(slugItem, lang)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Contact & Inquiry Card */}
          <View
            style={[
              styles.contactCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('detail.contactSeller')}
            </Text>
            <Text style={[styles.ownerName, { color: colors.text }]}>{listing.contactName}</Text>
            <Text style={[styles.postedBy, { color: colors.textMuted }]}>
              {t('detail.postedBy', { name: listing.owner.name })}
            </Text>

            <Pressable
              onPress={handleCall}
              style={[styles.callBtn, { backgroundColor: colors.primary }]}
            >
              <Phone size={18} weight="fill" color={colors.primaryText} />
              <Text style={[styles.callBtnText, { color: colors.primaryText }]}>
                {t('detail.callNow', { phone: listing.contactPhone })}
              </Text>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {inquirySent ? (
              <View
                style={[
                  styles.sentBox,
                  { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
              >
                <CheckCircle size={28} weight="fill" color={colors.primary} />
                <Text style={[styles.sentTitle, { color: colors.text }]}>
                  {t('detail.inquirySent')}
                </Text>
                <Text style={[styles.sentDesc, { color: colors.textMuted }]}>
                  {t('detail.inquirySentDesc', { name: listing.contactName })}
                </Text>
                <Pressable onPress={() => setInquirySent(false)} style={styles.sendAnotherBtn}>
                  <Text style={[styles.sendAnotherText, { color: colors.primary }]}>
                    {t('detail.sendAnother')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.inquiryForm}>
                <Text style={[styles.inquiryHeading, { color: colors.text }]}>
                  {t('detail.sendInquiry')}
                </Text>
                {inquiryError && (
                  <Text style={[styles.errInline, { color: colors.danger }]}>{inquiryError}</Text>
                )}
                <TextInput
                  value={senderName}
                  onChangeText={setSenderName}
                  placeholder={t('detail.yourName')}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
                <TextInput
                  value={senderPhone}
                  onChangeText={setSenderPhone}
                  keyboardType="phone-pad"
                  placeholder={t('detail.yourPhone')}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
                <TextInput
                  value={senderEmail}
                  onChangeText={setSenderEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder={t('detail.yourEmail')}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={3}
                  placeholder={t('detail.messagePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[inputStyle, styles.textarea]}
                />
                <Pressable
                  onPress={() => void handleSendInquiry()}
                  disabled={sendingInquiry}
                  style={[
                    styles.sendBtn,
                    {
                      backgroundColor: isDark ? colors.surfaceMuted : '#0F172A',
                      opacity: sendingInquiry ? 0.65 : 1,
                    },
                  ]}
                >
                  <PaperPlaneRight size={16} weight="fill" color="#FFFFFF" />
                  <Text style={styles.sendBtnText}>
                    {sendingInquiry ? t('detail.sending') : t('detail.sendBtn')}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Similar Properties */}
          {listing.similarListings.length > 0 && (
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('detail.similarIn', { city: cityLabel })}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.similarRow}
              >
                {listing.similarListings.map((sim) => (
                  <ListingCard key={sim.id} listing={sim} compact />
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Lightbox Modal */}
      <Modal visible={lightboxOpen} transparent animationType="fade" onRequestClose={() => setLightboxOpen(false)}>
        <View style={styles.lightboxBackdrop}>
          <SafeAreaView style={styles.lightboxSafe}>
            <View style={styles.lightboxTop}>
              <Text style={styles.lightboxCounter}>
                {photoIndex + 1} / {photos.length}
              </Text>
              <Pressable onPress={() => setLightboxOpen(false)} style={styles.lightboxClose}>
                <X size={22} color="#FFFFFF" />
              </Pressable>
            </View>
            <FlatList
              data={photos}
              horizontal
              pagingEnabled
              initialScrollIndex={photoIndex}
              getItemLayout={(_data, idx) => ({
                length: SCREEN_WIDTH,
                offset: SCREEN_WIDTH * idx,
                index: idx,
              })}
              keyExtractor={(item) => item.id}
              onMomentumScrollEnd={(e) => {
                setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH));
              }}
              renderItem={({ item }) => (
                <View style={styles.lightboxSlide}>
                  <Image
                    source={{ uri: resolvePhotoUrl(item.url) }}
                    style={styles.lightboxImg}
                    contentFit="contain"
                  />
                  {item.caption && <Text style={styles.lightboxCaption}>{item.caption}</Text>}
                </View>
              )}
            />
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  notFoundTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  notFoundDesc: {
    fontSize: 14,
    textAlign: 'center',
  },
  backPrimaryBtn: {
    marginTop: 8,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  backPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  carouselWrap: {
    width: '100%',
    height: 290,
    position: 'relative',
    backgroundColor: '#0F172A',
  },
  overlayBackBtn: {
    position: 'absolute',
    top: 14,
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayHeartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBadge: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    backgroundColor: 'rgba(15,23,42,0.75)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    padding: 16,
    gap: 18,
  },
  ownerCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 12,
    gap: 10,
  },
  ownerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ownerBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  ownerBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  smallBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusRow: {
    gap: 6,
  },
  statusChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  rowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  titleBlock: {
    gap: 5,
  },
  price: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  mmkSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 28,
    marginTop: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: 2,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    lineHeight: 19,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  specCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  specLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  specValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  specVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  specValSmall: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  descText: {
    fontSize: 14,
    lineHeight: 22,
  },
  listedDate: {
    fontSize: 12,
    fontWeight: '500',
  },
  amenitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  amenityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  contactCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 8,
  },
  ownerName: {
    fontSize: 16,
    fontWeight: '800',
  },
  postedBy: {
    fontSize: 12,
    marginBottom: 4,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 13,
  },
  callBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  inquiryForm: {
    gap: 10,
  },
  inquiryHeading: {
    fontSize: 15,
    fontWeight: '700',
  },
  errInline: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
  },
  textarea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 13,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  sentBox: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  sentTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  sentDesc: {
    fontSize: 12,
    textAlign: 'center',
  },
  sendAnotherBtn: {
    marginTop: 6,
  },
  sendAnotherText: {
    fontSize: 13,
    fontWeight: '700',
  },
  similarRow: {
    gap: 14,
    paddingVertical: 4,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.96)',
  },
  lightboxSafe: {
    flex: 1,
  },
  lightboxTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  lightboxCounter: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  lightboxClose: {
    padding: 6,
  },
  lightboxSlide: {
    width: SCREEN_WIDTH,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  lightboxImg: {
    width: SCREEN_WIDTH - 24,
    height: '72%',
  },
  lightboxCaption: {
    color: '#E2E8F0',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 14,
  },
});
