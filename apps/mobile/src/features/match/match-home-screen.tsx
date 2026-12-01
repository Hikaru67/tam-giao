import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiError, messageFor } from '@tamgiao/api-client';
import type { CurrentMatchDto } from '@tamgiao/contracts/matching';
import { Button, EmptyState, ErrorState, Skeleton, SkeletonText, Text } from '@tamgiao/ui-mobile';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { MATCH_COPY } from './copy.js';
import { MatchDatingCard } from './match-dating-card.js';
import { MatchOfferActions } from './match-offer-actions.js';
import { MatchOfferCard } from './match-offer-card.js';
import { MatchWaitingCard } from './match-waiting-card.js';
import { useCurrentMatch, useMatchPushRefresh, useRefreshMatch } from './use-match.js';
import { useMatchOffer } from './use-match-offer.js';

function MatchOfferView({
  match,
  isRefreshing,
  onRefresh,
}: {
  match: CurrentMatchDto;
  isRefreshing: boolean;
  onRefresh: () => Promise<void>;
}) {
  const offer = useMatchOffer(match);

  return (
    <View className="flex-1">
      <ScrollView
        testID="match-scroll"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        className="flex-1 px-margin"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      >
        <View className="py-space-md gap-space-md max-w-md mx-auto w-full">
          <MatchOfferCard offer={offer} />
        </View>
      </ScrollView>
      <MatchOfferActions offer={offer} />
    </View>
  );
}

export function MatchHomeScreen() {
  const router = useRouter();
  const matchQuery = useCurrentMatch();
  useMatchPushRefresh();
  const refresh = useRefreshMatch();

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Match đã thấy ở phase chưa hẹn hò trong lần mở màn này: khi chính match đó chuyển sang DATING thì tự vào trò chuyện.
  const pendingMatchIdRef = useRef<string | null>(null);
  const currentMatch = matchQuery.data?.match ?? null;
  useEffect(() => {
    if (currentMatch !== null && currentMatch.phase !== 'DATING' && currentMatch.phase !== 'MET') {
      pendingMatchIdRef.current = currentMatch.matchId;
    }
  }, [currentMatch]);

  const autoOpen =
    currentMatch !== null &&
    currentMatch.phase === 'DATING' &&
    pendingMatchIdRef.current === currentMatch.matchId;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refresh();
    } finally {
      setIsRefreshing(false);
    }
  }, [refresh]);

  if (matchQuery.isLoading) {
    return (
      <View
        testID="match-loading-skeleton"
        accessibilityRole="progressbar"
        accessibilityLabel={MATCH_COPY.loading}
        className="flex-1 bg-surface pt-safe px-margin"
      >
        <View className="py-space-md gap-space-md max-w-md mx-auto w-full">
          <Skeleton className="w-full aspect-[4/5] rounded-xl" />
          <SkeletonText lines={3} />
        </View>
      </View>
    );
  }

  // Lỗi khi làm mới nền (đã có dữ liệu) không che màn đang xem.
  if (matchQuery.isError && matchQuery.data === undefined) {
    const errorTitle = isApiError(matchQuery.error)
      ? messageFor(matchQuery.error).title
      : MATCH_COPY.genericError;
    return (
      <View className="flex-1 items-center justify-center bg-surface p-space-md">
        <ErrorState
          title={errorTitle}
          onRetry={() => {
            void matchQuery.refetch();
          }}
        />
      </View>
    );
  }

  const match = currentMatch;

  return (
    <View className="flex-1 bg-surface">
      {/* Header */}
      <View className="pt-safe bg-surface border-b border-surface-container-high/60 z-30">
        <View className="h-16 px-margin flex-row items-center justify-between">
          <Text variant="title-md" className="font-bold text-on-surface">
            {MATCH_COPY.header.title}
          </Text>
          <View className="flex-row items-center gap-space-xs">
            <Pressable
              testID="match-inbox"
              accessibilityRole="button"
              accessibilityLabel={MATCH_COPY.header.inbox}
              onPress={() => router.push('/(main)/inbox')}
              className="w-10 h-10 rounded-full items-center justify-center bg-surface-container-low"
            >
              <Text variant="title-md" className="text-secondary font-bold">
                💬
              </Text>
            </Pressable>
            <Pressable
              testID="match-settings"
              accessibilityRole="button"
              accessibilityLabel={MATCH_COPY.header.settings}
              onPress={() => router.push('/(main)/settings')}
              className="w-10 h-10 rounded-full items-center justify-center bg-surface-container-low"
            >
              <Text variant="title-md" className="text-secondary font-bold">
                ⚙
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {match !== null && (match.phase === 'NEEDS_MY_RESPONSE' || match.phase === 'COUNTERPART_ACCEPTED') ? (
        <MatchOfferView
          key={match.matchId}
          match={match}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
        />
      ) : (
        <ScrollView
          testID="match-scroll"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 60 }}
          className="flex-1 px-margin"
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
        >
          <View className="py-space-md gap-space-md max-w-md mx-auto w-full">
            {match === null ? (
              <View testID="match-searching">
                <EmptyState
                  title={MATCH_COPY.searching.title}
                  description={MATCH_COPY.searching.description}
                  action={
                    <Button
                      variant="secondary"
                      size="md"
                      onPress={() => {
                        void matchQuery.refetch();
                      }}
                    >
                      {MATCH_COPY.searching.refresh}
                    </Button>
                  }
                />
              </View>
            ) : null}

            {match !== null && match.phase === 'WAITING_FOR_COUNTERPART' ? (
              <MatchWaitingCard key={match.matchId} match={match} />
            ) : null}

            {match !== null && (match.phase === 'DATING' || match.phase === 'MET') ? (
              <MatchDatingCard key={match.matchId} match={match} autoOpen={autoOpen} />
            ) : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
