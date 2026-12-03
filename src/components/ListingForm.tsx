import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useQuery } from '@tanstack/react-query';
import { Check, ImageSquare, LinkSimple, Star, Trash, UploadSimple } from 'phosphor-react-native';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { useAppTheme } from '@/context/ThemeContext';
import { ApiClientError, locationsApi, uploadsApi } from '@/lib/api';
import {
  ALL_AMENITIES,
  ALL_CITIES,
  ALL_PROPERTY_TYPES,
  formatMmk,
  getAmenityLabel,
  getCityLabel,
  getFurnishingLabel,
  getPropertyTypeLabel,
  getStatusLabel,
  getTownshipLabel,
  lakhsToMmk,
  mmkToLakhs,
  resolvePhotoUrl,
} from '@/lib/format';
import type {
  AmenitySlug,
  CitySlug,
  FurnishingOption,
  ListingDetail,
  ListingStatus,
  ListingType,
  ListingWritePayload,
  PropertyType,
  RentPeriod,
} from '@/types/api';

interface PhotoDraft {
  url: string;
  caption: string;
  isCover: boolean;
}

interface ListingFormProps {
  mode: 'create' | 'edit';
  initialListing?: ListingDetail;
  submitting: boolean;
  onSubmit: (payload: ListingWritePayload) => Promise<void>;
}

const FURNISHING_LIST: FurnishingOption[] = [
  'unfurnished',
  'partially_furnished',
  'fully_furnished',
];

const STATUS_LIST: ListingStatus[] = ['active', 'sold', 'rented', 'archived'];

export function ListingForm({ mode, initialListing, submitting, onSubmit }: ListingFormProps) {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const { colors } = useAppTheme();

  const { data: locations = [] } = useQuery({
    queryKey: ['locations'],
    queryFn: locationsApi.list,
  });

  const [listingType, setListingType] = useState<ListingType>(
    initialListing?.listingType ?? 'sale',
  );
  const [status, setStatus] = useState<ListingStatus>(initialListing?.status ?? 'active');
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initialListing?.propertyType ?? 'condo',
  );
  const [title, setTitle] = useState(initialListing?.title ?? '');
  const [titleMy, setTitleMy] = useState(initialListing?.titleMy ?? '');
  const [description, setDescription] = useState(initialListing?.description ?? '');
  const [descriptionMy, setDescriptionMy] = useState(initialListing?.descriptionMy ?? '');
  const [city, setCity] = useState<CitySlug>(initialListing?.city ?? 'yangon');
  const [township, setTownship] = useState(initialListing?.township ?? 'Bahan');
  const [address, setAddress] = useState(initialListing?.address ?? '');
  const [priceLakhs, setPriceLakhs] = useState(
    initialListing ? String(mmkToLakhs(initialListing.priceMmk)) : '',
  );
  const [rentPeriod, setRentPeriod] = useState<RentPeriod>(
    initialListing?.rentPeriod ?? 'month',
  );
  const [bedrooms, setBedrooms] = useState(String(initialListing?.bedrooms ?? 2));
  const [bathrooms, setBathrooms] = useState(String(initialListing?.bathrooms ?? 2));
  const [areaSqft, setAreaSqft] = useState(String(initialListing?.areaSqft ?? 1200));
  const [floorLevel, setFloorLevel] = useState(
    initialListing?.floorLevel != null ? String(initialListing.floorLevel) : '',
  );
  const [furnishing, setFurnishing] = useState<FurnishingOption>(
    initialListing?.furnishing ?? 'partially_furnished',
  );
  const [amenities, setAmenities] = useState<AmenitySlug[]>(
    initialListing?.amenities ?? ['car_parking', 'air_conditioning'],
  );
  const [contactName, setContactName] = useState(
    initialListing?.contactName ?? user?.name ?? '',
  );
  const [contactPhone, setContactPhone] = useState(
    initialListing?.contactPhone ?? user?.phone ?? '',
  );
  const [photos, setPhotos] = useState<PhotoDraft[]>(
    initialListing?.photos.map((p) => ({
      url: p.url,
      caption: p.caption ?? '',
      isCover: p.isCover,
    })) ?? [],
  );
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCityInfo = locations.find((l) => l.slug === city);
  const townships = selectedCityInfo?.townships ?? [];

  const handleCitySelect = (nextCity: CitySlug) => {
    setCity(nextCity);
    const info = locations.find((l) => l.slug === nextCity);
    if (info && info.townships.length > 0) {
      setTownship(info.townships[0]!);
    }
  };

  const toggleAmenity = (slug: AmenitySlug) => {
    setAmenities((prev) =>
      prev.includes(slug) ? prev.filter((a) => a !== slug) : [...prev, slug],
    );
  };

  const handlePickPhotos = async () => {
    if (photos.length >= 10) {
      Alert.alert('Limit reached', 'Maximum 10 photos per listing.');
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow photo library access to upload photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, 10 - photos.length),
      quality: 0.85,
    });

    if (result.canceled || result.assets.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const urls = await uploadsApi.uploadPhotos(
        result.assets.map((asset) => ({
          uri: asset.uri,
          fileName: asset.fileName,
          mimeType: asset.mimeType,
        })),
      );
      setPhotos((prev) => [
        ...prev,
        ...urls.map((url, idx) => ({
          url,
          caption: '',
          isCover: prev.length === 0 && idx === 0,
        })),
      ]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.errorGeneric'));
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setError('Image URL must start with http:// or https://');
      return;
    }
    if (photos.length >= 10) return;
    setError(null);
    setPhotos((prev) => [...prev, { url: trimmed, caption: '', isCover: prev.length === 0 }]);
    setPhotoUrlInput('');
  };

  const setCover = (index: number) => {
    setPhotos((prev) => prev.map((p, i) => ({ ...p, isCover: i === index })));
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((p) => p.isCover)) {
        next[0] = { ...next[0]!, isCover: true };
      }
      return next;
    });
  };

  const parsedLakhs = Number(priceLakhs);
  const computedMmk =
    Number.isFinite(parsedLakhs) && parsedLakhs > 0 ? lakhsToMmk(parsedLakhs) : 0;

  const handleSubmit = async () => {
    setError(null);

    if (title.trim().length < 8) {
      setError(t('form.errTitle'));
      return;
    }
    if (description.trim().length < 20) {
      setError(t('form.errDesc'));
      return;
    }
    if (address.trim().length < 5) {
      setError(t('form.errAddress'));
      return;
    }
    if (!computedMmk) {
      setError(t('form.errPrice'));
      return;
    }
    if (photos.length === 0) {
      setError(t('form.errPhotos'));
      return;
    }

    const payload: ListingWritePayload = {
      title: title.trim(),
      titleMy: titleMy.trim() || null,
      description: description.trim(),
      descriptionMy: descriptionMy.trim() || null,
      listingType,
      propertyType,
      priceMmk: computedMmk,
      rentPeriod: listingType === 'rent' ? rentPeriod : null,
      city,
      township,
      address: address.trim(),
      bedrooms: propertyType === 'land' ? 0 : Math.max(0, Number(bedrooms) || 0),
      bathrooms: propertyType === 'land' ? 0 : Math.max(0, Number(bathrooms) || 0),
      areaSqft: Math.max(1, Number(areaSqft) || 1),
      floorLevel: floorLevel.trim() === '' ? null : Number(floorLevel),
      furnishing,
      amenities,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      photos: photos.map((p) => ({
        url: p.url,
        caption: p.caption.trim() || null,
        isCover: p.isCover,
      })),
      ...(mode === 'edit' ? { status } : {}),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('common.errorGeneric'));
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  return (
    <View style={styles.form}>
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

      {/* Transaction Type */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>{t('form.listingType')}</Text>
        <View style={styles.row2}>
          {(['sale', 'rent'] as const).map((type) => {
            const active = listingType === type;
            return (
              <Pressable
                key={type}
                onPress={() => setListingType(type)}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.primaryText : colors.text },
                  ]}
                >
                  {type === 'sale' ? t('common.forSale') : t('common.forRent')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {mode === 'edit' && (
          <>
            <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
              {t('form.status')}
            </Text>
            <View style={styles.chipWrap}>
              {STATUS_LIST.map((st) => {
                const active = status === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setStatus(st)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceMuted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.primaryText : colors.text },
                      ]}
                    >
                      {getStatusLabel(st, lang)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('form.category')}
        </Text>
        <View style={styles.chipWrap}>
          {ALL_PROPERTY_TYPES.map((pt) => {
            const active = propertyType === pt;
            return (
              <Pressable
                key={pt}
                onPress={() => setPropertyType(pt)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.primary : colors.text },
                  ]}
                >
                  {getPropertyTypeLabel(pt, lang)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('form.titleEn')}
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Modern 3BR Condo in Bahan Township"
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 10 }]}>
          {t('form.titleMy')}
        </Text>
        <TextInput
          value={titleMy}
          onChangeText={setTitleMy}
          placeholder="ဗဟန်းမြို့နယ်ရှိ ခေတ်မီ ကွန်ဒို"
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 10 }]}>
          {t('form.descEn')}
        </Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          placeholder="Describe rooms, backup power, neighborhood highlights..."
          placeholderTextColor={colors.textMuted}
          style={[inputStyle, styles.textarea]}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 10 }]}>
          {t('form.descMy')}
        </Text>
        <TextInput
          value={descriptionMy}
          onChangeText={setDescriptionMy}
          multiline
          numberOfLines={3}
          placeholder="အသေးစိတ်အချက်အလက်များ..."
          placeholderTextColor={colors.textMuted}
          style={[inputStyle, styles.textarea]}
        />
      </View>

      {/* Location & Price */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>{t('form.city')}</Text>
        <View style={styles.row3}>
          {ALL_CITIES.map((c) => {
            const active = city === c;
            return (
              <Pressable
                key={c}
                onPress={() => handleCitySelect(c)}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.primaryText : colors.text },
                  ]}
                >
                  {getCityLabel(c, lang)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('form.township')}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
          {townships.map((ts) => {
            const active = township === ts;
            return (
              <Pressable
                key={ts}
                onPress={() => setTownship(ts)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>
                  {getTownshipLabel(ts, lang)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('form.address')}
        </Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Golden Valley Road, Bahan Township"
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('form.priceLakhs')}
        </Text>
        <TextInput
          value={priceLakhs}
          onChangeText={setPriceLakhs}
          keyboardType="decimal-pad"
          placeholder={listingType === 'sale' ? 'e.g. 3500' : 'e.g. 15'}
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />
        {computedMmk > 0 && (
          <Text style={[styles.helperPrice, { color: colors.primary }]}>
            = {formatMmk(computedMmk, lang)}
          </Text>
        )}

        {listingType === 'rent' && (
          <>
            <Text style={[styles.label, { color: colors.text, marginTop: 12 }]}>
              {t('form.rentPeriod')}
            </Text>
            <View style={styles.row2}>
              {(['month', 'year'] as const).map((period) => {
                const active = rentPeriod === period;
                return (
                  <Pressable
                    key={period}
                    onPress={() => setRentPeriod(period)}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? colors.primary : colors.text },
                      ]}
                    >
                      {period === 'month' ? t('form.perMonth') : t('form.perYear')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>

      {/* Specs & Amenities */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.row2}>
          {propertyType !== 'land' && (
            <>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: colors.text }]}>{t('detail.bedrooms')}</Text>
                <TextInput
                  value={bedrooms}
                  onChangeText={setBedrooms}
                  keyboardType="number-pad"
                  style={inputStyle}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.label, { color: colors.text }]}>{t('detail.bathrooms')}</Text>
                <TextInput
                  value={bathrooms}
                  onChangeText={setBathrooms}
                  keyboardType="number-pad"
                  style={inputStyle}
                />
              </View>
            </>
          )}
        </View>

        <View style={[styles.row2, { marginTop: 10 }]}>
          <View style={styles.flex1}>
            <Text style={[styles.label, { color: colors.text }]}>{t('form.areaSqft')}</Text>
            <TextInput
              value={areaSqft}
              onChangeText={setAreaSqft}
              keyboardType="number-pad"
              style={inputStyle}
            />
          </View>
          {propertyType !== 'land' && (
            <View style={styles.flex1}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('form.floorOptional')}
              </Text>
              <TextInput
                value={floorLevel}
                onChangeText={setFloorLevel}
                keyboardType="number-pad"
                placeholder="e.g. 5"
                placeholderTextColor={colors.textMuted}
                style={inputStyle}
              />
            </View>
          )}
        </View>

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('detail.furnishing')}
        </Text>
        <View style={styles.chipWrap}>
          {FURNISHING_LIST.map((opt) => {
            const active = furnishing === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setFurnishing(opt)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>
                  {getFurnishingLabel(opt, lang)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.text, marginTop: 14 }]}>
          {t('form.amenities')}
        </Text>
        <View style={styles.chipWrap}>
          {ALL_AMENITIES.map((slug) => {
            const active = amenities.includes(slug);
            return (
              <Pressable
                key={slug}
                onPress={() => toggleAmenity(slug)}
                style={[
                  styles.chip,
                  styles.amenityChip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                {active && <Check size={13} weight="bold" color={colors.primary} />}
                <Text style={[styles.chipText, { color: active ? colors.primary : colors.text }]}>
                  {getAmenityLabel(slug, lang)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Photos */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>{t('form.photos')}</Text>

        <Pressable
          onPress={() => void handlePickPhotos()}
          disabled={uploading}
          style={[
            styles.uploadBtn,
            { backgroundColor: colors.primarySoft, borderColor: colors.primary },
          ]}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <UploadSimple size={18} weight="bold" color={colors.primary} />
          )}
          <Text style={[styles.uploadBtnText, { color: colors.primary }]}>
            {uploading ? t('form.uploading') : t('form.pickPhotos')}
          </Text>
        </Pressable>

        <View style={styles.urlRow}>
          <View style={[styles.urlInputWrap, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
            <LinkSimple size={16} color={colors.textMuted} />
            <TextInput
              value={photoUrlInput}
              onChangeText={setPhotoUrlInput}
              placeholder={t('form.urlPlaceholder')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.urlInput, { color: colors.text }]}
            />
          </View>
          <Pressable
            onPress={handleAddUrl}
            style={[styles.addUrlBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
          >
            <Text style={[styles.addUrlText, { color: colors.text }]}>{t('form.addUrl')}</Text>
          </Pressable>
        </View>

        {photos.length === 0 ? (
          <View style={[styles.emptyPhotos, { borderColor: colors.border }]}>
            <ImageSquare size={28} color={colors.textMuted} />
            <Text style={[styles.emptyPhotoText, { color: colors.textMuted }]}>
              {t('form.errPhotos')}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoGrid}
          >
            {photos.map((photo, idx) => (
              <View
                key={`${photo.url}-${idx}`}
                style={[styles.photoCard, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
              >
                <Image
                  source={{ uri: resolvePhotoUrl(photo.url) }}
                  style={styles.photoThumb}
                  contentFit="cover"
                />
                {photo.isCover && (
                  <View style={[styles.coverBadge, { backgroundColor: colors.primary }]}>
                    <Star size={10} weight="fill" color={colors.primaryText} />
                    <Text style={[styles.coverText, { color: colors.primaryText }]}>
                      {t('form.cover')}
                    </Text>
                  </View>
                )}
                <View style={styles.photoActions}>
                  {!photo.isCover ? (
                    <Pressable onPress={() => setCover(idx)} style={styles.photoActionBtn}>
                      <Text style={[styles.photoActionText, { color: colors.primary }]}>
                        {t('form.setCover')}
                      </Text>
                    </Pressable>
                  ) : (
                    <View />
                  )}
                  <Pressable onPress={() => removePhoto(idx)} hitSlop={6}>
                    <Trash size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Contact */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>{t('form.contactName')}</Text>
        <TextInput
          value={contactName}
          onChangeText={setContactName}
          style={inputStyle}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 10 }]}>
          {t('form.contactPhone')}
        </Text>
        <TextInput
          value={contactPhone}
          onChangeText={setContactPhone}
          keyboardType="phone-pad"
          placeholder="+95 9 ..."
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
        />
      </View>

      <Pressable
        onPress={() => void handleSubmit()}
        disabled={submitting || uploading}
        style={[
          styles.submitBtn,
          { backgroundColor: colors.primary, opacity: submitting || uploading ? 0.65 : 1 },
        ]}
      >
        {submitting && <ActivityIndicator size="small" color={colors.primaryText} />}
        <Text style={[styles.submitText, { color: colors.primaryText }]}>
          {submitting
            ? mode === 'create'
              ? t('form.publishing')
              : t('common.saving')
            : mode === 'create'
              ? t('form.publish')
              : t('form.saveChanges')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
    paddingBottom: 32,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  section: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  textarea: {
    minHeight: 92,
    textAlignVertical: 'top',
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  row3: {
    flexDirection: 'row',
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
  segmentBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hChips: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  helperPrice: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  uploadBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  urlRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  urlInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  urlInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13,
  },
  addUrlBtn: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addUrlText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyPhotos: {
    marginTop: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 22,
    alignItems: 'center',
    gap: 6,
  },
  emptyPhotoText: {
    fontSize: 12,
    fontWeight: '500',
  },
  photoGrid: {
    gap: 10,
    marginTop: 12,
  },
  photoCard: {
    width: 144,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  photoThumb: {
    width: '100%',
    height: 92,
  },
  coverBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  coverText: {
    fontSize: 10,
    fontWeight: '700',
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  photoActionBtn: {
    paddingVertical: 2,
  },
  photoActionText: {
    fontSize: 11,
    fontWeight: '700',
  },
  submitBtn: {
    borderRadius: 999,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
