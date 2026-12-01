import { useState } from 'react';
import { isApiError, messageFor } from '@tamgiao/api-client';
import { Badge, Button, Card, Countdown, ErrorState, Text } from '@tamgiao/ui-mobile';
import { colors } from '@tamgiao/ui-tokens';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from 'react-native';
import { PROFILE_COPY } from '../profile/copy.js';
import { MATCH_COPY } from './copy.js';
import { StaffNoteCard } from './staff-note-card.js';
import type { MatchOfferController } from './use-match-offer.js';

/**
 * Nội dung cuộn của màn gợi ý ghép đôi:
 * khung đếm ngược gọn + tiến trình → khối hết hạn → ảnh lớn 4:5 kèm tên/tuổi → lời nhắn chuyên viên → học vấn/tự bạch/sở thích/xem hồ sơ.
 */
export function MatchOfferCard({ offer }: { offer: MatchOfferController }) {
  const router = useRouter();
  const { match, counterpart, profileQuery } = offer;

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(() => Dimensions.get('window').width);

  const progressPercent = Math.round(Math.min(1, Math.max(0, offer.progress)) * 100);
  const photoCount = counterpart?.photos.length ?? 0;
  const safePhotoIndex = photoCount > 0 ? Math.min(activePhotoIndex, photoCount - 1) : 0;

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (photoCount <= 1) return;
    const contentOffset = event.nativeEvent?.contentOffset;
    const layoutMeasurement = event.nativeEvent?.layoutMeasurement;
    const measuredWidth = layoutMeasurement?.width ?? 0;
    const width = measuredWidth > 0 ? measuredWidth : containerWidth;
    if (width > 0 && contentOffset) {
      const rawIndex = Math.round(contentOffset.x / width);
      const clampedIndex = Math.max(0, Math.min(rawIndex, photoCount - 1));
      setActivePhotoIndex(clampedIndex);
    }
  };

  return (
    <View className="gap-space-md">
      {/* a. Khung đếm ngược gọn */}
      <Card className="p-space-md gap-space-sm bg-surface-container-lowest">
        <View className="flex-row items-center justify-between gap-space-xs">
          <Badge tone={match.phase === 'COUNTERPART_ACCEPTED' ? 'success' : 'primary'}>
            {MATCH_COPY.offer.badge}
          </Badge>
        </View>

        {match.phase === 'COUNTERPART_ACCEPTED' ? (
          <View className="p-space-sm rounded-lg bg-secondary-container">
            <Text variant="body-sm" className="font-semibold text-on-secondary-container">
              {MATCH_COPY.offer.counterpartAccepted}
            </Text>
          </View>
        ) : null}

        {match.expiresAt !== null ? (
          <View className="gap-space-xs">
            <View className="flex-row items-center justify-between gap-space-sm">
              <Text variant="body-sm" className="text-secondary font-medium flex-1">
                {MATCH_COPY.offer.countdownLabel}
              </Text>
              <Countdown key={match.expiresAt} expiresAt={match.expiresAt} onExpire={offer.handleExpire} />
            </View>
            <View
              testID="match-offer-progress"
              accessibilityRole="progressbar"
              accessibilityLabel={MATCH_COPY.offer.progressLabel}
              accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
              className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden"
            >
              <View className="h-full rounded-full bg-primary" style={{ width: `${progressPercent}%` }} />
            </View>
          </View>
        ) : null}
      </Card>

      {/* b. Khối hết hạn */}
      {offer.isExpired ? (
        <View
          testID="match-expired"
          className="p-space-md rounded-xl bg-error-container/40 border border-error/30 gap-space-xs"
        >
          <Text variant="title-md" className="font-bold text-error">
            {MATCH_COPY.expired.title}
          </Text>
          <Text variant="body-sm" className="text-secondary leading-relaxed">
            {MATCH_COPY.expired.description}
          </Text>
          <View className="mt-space-xs items-start">
            <Button variant="secondary" size="md" onPress={offer.handleRefreshMatch}>
              {MATCH_COPY.expired.refresh}
            </Button>
          </View>
        </View>
      ) : null}

      {/* Phần tải/lỗi của hồ sơ */}
      {profileQuery.isLoading ? (
        <View className="items-center justify-center py-space-xl gap-space-sm">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : null}

      {profileQuery.isError && !offer.hasProfile ? (
        <ErrorState
          title={
            isApiError(profileQuery.error) ? messageFor(profileQuery.error).title : MATCH_COPY.genericError
          }
          onRetry={() => {
            void profileQuery.refetch();
          }}
        />
      ) : null}

      {/* c. Ảnh lớn + d. Thông tin hồ sơ */}
      {counterpart !== null ? (
        <View className="gap-space-md">
          {/* c. Ảnh lớn tỉ lệ 4:5 (hoặc placeholder cùng tỉ lệ) kèm lớp phủ tên/tuổi, thành phố, nghề nghiệp */}
          <View
            testID="match-hero-card"
            onLayout={(e) => {
              const width = e.nativeEvent.layout.width;
              if (width > 0 && width !== containerWidth) {
                setContainerWidth(width);
              }
            }}
            className="relative w-full aspect-[4/5] rounded-xl overflow-hidden bg-surface-container-high"
          >
            {counterpart.photos.length === 0 ? (
              <View testID="match-no-photo" className="flex-1 items-center justify-center p-space-md pb-24">
                <Text variant="body-md" className="text-secondary text-center">
                  {MATCH_COPY.offer.noPhoto}
                </Text>
              </View>
            ) : (
              <>
                <FlatList
                  testID="match-photo-carousel"
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  data={counterpart.photos}
                  keyExtractor={(item, index) => `${item.url}-${index}`}
                  onMomentumScrollEnd={handleMomentumScrollEnd}
                  renderItem={({ item, index }) => (
                    <View style={{ width: containerWidth }} className="h-full">
                      <Image
                        testID={`match-photo-${index}`}
                        source={{ uri: item.url }}
                        accessibilityLabel={MATCH_COPY.offer.photoLabel(
                          counterpart.displayName,
                          index + 1,
                          counterpart.photos.length,
                        )}
                        onError={() => offer.handlePhotoError(item.url)}
                        className="w-full h-full object-cover"
                        resizeMode="cover"
                      />
                    </View>
                  )}
                />

                {counterpart.photos.length > 1 ? (
                  <View className="absolute top-3 left-0 right-0 items-center pointer-events-none">
                    <View
                      testID="match-photo-dots"
                      accessibilityRole="text"
                      accessibilityLabel={MATCH_COPY.offer.photoDots(
                        safePhotoIndex + 1,
                        counterpart.photos.length,
                      )}
                      className="flex-row items-center gap-space-xs px-space-sm py-1 rounded-full bg-inverse-surface/60"
                    >
                      {counterpart.photos.map((photo, idx) => (
                        <View
                          key={`${photo.url}-${idx}`}
                          className={`h-2 rounded-full ${
                            idx === safePhotoIndex
                              ? 'w-4 bg-inverse-on-surface'
                              : 'w-2 bg-inverse-on-surface/50'
                          }`}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}
              </>
            )}

            {/* Lớp phủ tối dưới đáy */}
            <View className="absolute bottom-0 left-0 right-0 bg-inverse-surface/60 p-space-md gap-space-xs">
              <View className="flex-row items-baseline flex-wrap gap-space-sm">
                <Text variant="headline-sm" className="font-bold text-inverse-on-surface">
                  {MATCH_COPY.offer.nameAge(counterpart.displayName, counterpart.age)}
                </Text>
                <Text variant="body-sm" className="text-inverse-on-surface font-medium">
                  {counterpart.currentCity}
                </Text>
              </View>
              <Text variant="body-md" className="text-inverse-on-surface">
                {counterpart.occupation}
              </Text>
            </View>
          </View>

          <StaffNoteCard note={match.staffNote} />

          {/* d. Học vấn, tự bạch, sở thích */}
          <Card className="p-space-md gap-space-md bg-surface-container-lowest">
            <View className="gap-space-xs">
              <Text variant="label-sm" className="text-secondary uppercase">
                {MATCH_COPY.offer.educationTitle}
              </Text>
              <Text variant="body-md" className="text-on-surface font-medium">
                {PROFILE_COPY.educationOptions[counterpart.education]}
              </Text>
            </View>

            {counterpart.bio !== null && counterpart.bio.trim().length > 0 ? (
              <View className="p-space-md rounded-xl bg-surface-container-low gap-space-xs">
                <Text variant="title-md" className="font-bold text-on-surface">
                  {MATCH_COPY.offer.bioTitle}
                </Text>
                <Text variant="body-md" className="text-on-surface italic leading-relaxed">
                  "{counterpart.bio}"
                </Text>
              </View>
            ) : null}

            {counterpart.interests.length > 0 ? (
              <View className="gap-space-xs">
                <Text variant="title-md" className="font-bold text-on-surface">
                  {MATCH_COPY.offer.interestsTitle}
                </Text>
                <View className="flex-row flex-wrap gap-space-xs">
                  {counterpart.interests.map((interest) => (
                    <Badge key={interest} tone="neutral">
                      {interest}
                    </Badge>
                  ))}
                </View>
              </View>
            ) : null}
          </Card>

          <Button
            testID="match-view-profile"
            variant="secondary"
            size="md"
            fullWidth
            onPress={() => router.push('/(main)/match/profile')}
          >
            {MATCH_COPY.offer.viewProfile}
          </Button>
        </View>
      ) : null}

      {/* e. Khoảng trống cuối để nội dung không sát thanh hành động */}
      <View className="h-space-md" />
    </View>
  );
}
