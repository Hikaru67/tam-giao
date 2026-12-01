import { BottomSheet, Button, Text } from '@tamgiao/ui-mobile';
import { Pressable, View } from 'react-native';
import { MATCH_COPY } from './copy.js';
import type { MatchOfferController } from './use-match-offer.js';

/**
 * Thanh hành động cố định ở đáy màn gợi ý ghép đôi (nằm ngoài ScrollView) cùng 2 bottom sheet xác nhận.
 */
export function MatchOfferActions({ offer }: { offer: MatchOfferController }) {
  return (
    <View
      testID="match-offer-actions"
      className="bg-surface-container-lowest border-t border-surface-container-high px-margin pt-space-sm"
    >
      <View className="max-w-md mx-auto w-full gap-space-sm pb-space-sm">
        <Text variant="body-sm" className="text-secondary text-center leading-relaxed">
          {MATCH_COPY.offer.exclusiveHint}
        </Text>

        <View className="flex-row gap-space-sm">
          <View className="flex-1">
            <Button
              testID="match-decline"
              variant="secondary"
              size="lg"
              fullWidth
              disabled={offer.isExpired || offer.isActionPending}
              onPress={() => {
                if (offer.isExpired || offer.isActionPending) return;
                offer.setDeclineSheetOpen(true);
              }}
            >
              {MATCH_COPY.offer.decline}
            </Button>
          </View>
          <View className="flex-1">
            <Button
              testID="match-accept"
              variant="primary"
              size="lg"
              fullWidth
              disabled={offer.isExpired || !offer.hasProfile || offer.isActionPending}
              onPress={() => {
                if (offer.isExpired || !offer.hasProfile || offer.isActionPending) return;
                offer.setAcceptSheetOpen(true);
              }}
            >
              {MATCH_COPY.offer.accept}
            </Button>
          </View>
        </View>
      </View>

      {/* Sheet xác nhận đồng ý */}
      <BottomSheet
        open={offer.acceptSheetOpen}
        onClose={() => offer.setAcceptSheetOpen(false)}
        title={MATCH_COPY.acceptSheet.title}
      >
        <View className="gap-space-md">
          <Text variant="body-md" className="text-secondary leading-relaxed">
            {MATCH_COPY.acceptSheet.body}
          </Text>
          <View className="gap-space-sm">
            <Button
              testID="match-accept-confirm"
              variant="primary"
              size="lg"
              fullWidth
              loading={offer.isAcceptPending}
              disabled={offer.isAcceptPending}
              onPress={() => void offer.handleConfirmAccept()}
            >
              {MATCH_COPY.acceptSheet.confirm}
            </Button>
            <Button
              variant="ghost"
              size="md"
              fullWidth
              disabled={offer.isAcceptPending}
              onPress={() => offer.setAcceptSheetOpen(false)}
            >
              {MATCH_COPY.acceptSheet.cancel}
            </Button>
          </View>
        </View>
      </BottomSheet>

      {/* Sheet chọn lý do bỏ qua */}
      <BottomSheet
        open={offer.declineSheetOpen}
        onClose={() => offer.setDeclineSheetOpen(false)}
        title={MATCH_COPY.declineSheet.title}
      >
        <View className="gap-space-md">
          <Text variant="body-md" className="text-secondary leading-relaxed">
            {MATCH_COPY.declineSheet.body}
          </Text>

          <View className="gap-space-xs">
            {MATCH_COPY.declineReasons.map((reason) => {
              const isSelected = offer.selectedReasonId === reason.id;
              return (
                <Pressable
                  key={reason.id}
                  testID={`match-decline-reason-${reason.id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => offer.toggleReason(reason.id)}
                  className={`p-space-sm rounded-xl border flex-row items-center gap-space-sm ${
                    isSelected
                      ? 'bg-primary-fixed/30 border-primary'
                      : 'bg-surface-container-low border-surface-container-high'
                  }`}
                >
                  <View
                    className={`w-5 h-5 rounded-full border items-center justify-center ${
                      isSelected ? 'border-primary bg-primary' : 'border-secondary bg-surface'
                    }`}
                  >
                    {isSelected ? <View className="w-2 h-2 rounded-full bg-on-primary" /> : null}
                  </View>
                  <Text
                    variant="body-md"
                    className={`flex-1 ${isSelected ? 'text-on-surface font-semibold' : 'text-on-surface'}`}
                  >
                    {reason.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="gap-space-sm">
            <Button
              testID="match-decline-confirm"
              variant="danger"
              size="lg"
              fullWidth
              loading={offer.isDeclinePending}
              disabled={offer.isDeclinePending}
              onPress={() => void offer.handleConfirmDecline()}
            >
              {MATCH_COPY.declineSheet.confirm}
            </Button>
            <Button
              variant="ghost"
              size="md"
              fullWidth
              disabled={offer.isDeclinePending}
              onPress={() => offer.setDeclineSheetOpen(false)}
            >
              {MATCH_COPY.declineSheet.cancel}
            </Button>
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}
