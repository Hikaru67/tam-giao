import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiError, messageFor } from '@tamgiao/api-client';
import { OFFER_TTL_HOURS, RESPONSE_TTL_HOURS } from '@tamgiao/contracts/constants';
import type { CurrentMatchDto, MatchProfileResponse } from '@tamgiao/contracts/matching';
import { useToast } from '@tamgiao/ui-mobile';
import type { UseQueryResult } from '@tanstack/react-query';
import { hapticSuccess } from '../feedback-haptics/haptics.js';
import { MATCH_COPY } from './copy.js';
import { useAcceptMatch, useDeclineMatch, useMatchProfile, useRefreshMatch } from './use-match.js';

const MS_PER_HOUR = 3_600_000;

/**
 * Tính tỉ lệ thời gian suy nghĩ còn lại (kẹp trong đoạn [0, 1]).
 * - Phase `COUNTERPART_ACCEPTED`: dùng `RESPONSE_TTL_HOURS`.
 * - Phase `NEEDS_MY_RESPONSE`: tính theo khoảng `expiresAt - offeredAt` (mặc định `OFFER_TTL_HOURS`).
 */
export function computeOfferProgress(match: CurrentMatchDto, nowMs: number): number {
  if (match.expiresAt === null) return 0;
  const expiresMs = new Date(match.expiresAt).getTime();
  const remainingMs = Math.max(0, expiresMs - nowMs);
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return 0;

  const ttlHours = match.phase === 'COUNTERPART_ACCEPTED' ? RESPONSE_TTL_HOURS : OFFER_TTL_HOURS;
  const defaultTotalMs = ttlHours * MS_PER_HOUR;

  if (match.phase === 'COUNTERPART_ACCEPTED') {
    return Math.min(1, Math.max(0, remainingMs / defaultTotalMs));
  }

  const offeredMs = new Date(match.offeredAt).getTime();
  const spanMs = expiresMs - offeredMs;
  const totalMs = Number.isFinite(spanMs) && spanMs > 0 ? spanMs : defaultTotalMs;
  return Math.min(1, Math.max(0, remainingMs / totalMs));
}

export interface MatchOfferController {
  match: CurrentMatchDto;
  profileQuery: UseQueryResult<MatchProfileResponse, Error>;
  counterpart: MatchProfileResponse['counterpart'] | null;
  hasProfile: boolean;
  isExpired: boolean;
  progress: number;
  acceptSheetOpen: boolean;
  setAcceptSheetOpen: (open: boolean) => void;
  declineSheetOpen: boolean;
  setDeclineSheetOpen: (open: boolean) => void;
  selectedReasonId: string | null;
  toggleReason: (reasonId: string) => void;
  isActionPending: boolean;
  isAcceptPending: boolean;
  isDeclinePending: boolean;
  handleExpire: () => void;
  handleRefreshMatch: () => void;
  handlePhotoError: (url: string) => void;
  handleConfirmAccept: () => Promise<void>;
  handleConfirmDecline: () => Promise<void>;
}

/**
 * Tách toàn bộ state và hành động của màn gợi ý ghép đôi (tải hồ sơ, đếm ngược, đồng ý/bỏ qua, thử lại ảnh).
 */
export function useMatchOffer(match: CurrentMatchDto): MatchOfferController {
  const profileQuery = useMatchProfile(match.matchId);
  const refreshMatch = useRefreshMatch();
  const acceptMutation = useAcceptMatch();
  const declineMutation = useDeclineMatch();
  const { showToast } = useToast();

  const [expiredAt, setExpiredAt] = useState<string | null>(null);
  const [acceptSheetOpen, setAcceptSheetOpen] = useState(false);
  const [declineSheetOpen, setDeclineSheetOpen] = useState(false);
  const [selectedReasonId, setSelectedReasonId] = useState<string | null>(null);

  const retriedPhotoUrlsRef = useRef<Set<string>>(new Set());

  const isPast = match.expiresAt !== null && new Date(match.expiresAt).getTime() <= Date.now();
  const isExpired = (expiredAt !== null && expiredAt === match.expiresAt) || isPast;

  useEffect(() => {
    if (isExpired) {
      setAcceptSheetOpen(false);
      setDeclineSheetOpen(false);
    }
  }, [isExpired]);

  const handleExpire = useCallback(() => {
    if (match.expiresAt !== null) {
      setExpiredAt(match.expiresAt);
      void refreshMatch();
    }
  }, [match.expiresAt, refreshMatch]);

  const handleRefreshMatch = useCallback(() => {
    void refreshMatch();
  }, [refreshMatch]);

  const handlePhotoError = useCallback(
    (url: string) => {
      if (!retriedPhotoUrlsRef.current.has(url)) {
        retriedPhotoUrlsRef.current.add(url);
        void profileQuery.refetch();
      }
    },
    [profileQuery],
  );

  const toggleReason = useCallback((reasonId: string) => {
    setSelectedReasonId((current) => (current === reasonId ? null : reasonId));
  }, []);

  const counterpart = profileQuery.data?.counterpart ?? null;
  const hasProfile = counterpart !== null;
  const isActionPending = acceptMutation.isPending || declineMutation.isPending;
  const progress = isExpired ? 0 : computeOfferProgress(match, Date.now());

  const handleConfirmAccept = useCallback(async () => {
    if (isExpired || !hasProfile || isActionPending) return;
    try {
      await acceptMutation.mutateAsync();
      hapticSuccess();
      setAcceptSheetOpen(false);
      showToast(MATCH_COPY.toast.accepted, 'success');
    } catch (err) {
      setAcceptSheetOpen(false);
      const msg = messageFor(isApiError(err) ? err : { code: 'UNKNOWN' });
      showToast(msg.title, 'danger');
    }
  }, [acceptMutation, hasProfile, isActionPending, isExpired, showToast]);

  const handleConfirmDecline = useCallback(async () => {
    if (isExpired || isActionPending) return;
    try {
      const selectedReason = MATCH_COPY.declineReasons.find((r) => r.id === selectedReasonId);
      await declineMutation.mutateAsync({ reason: selectedReason ? selectedReason.label : null });
      setDeclineSheetOpen(false);
      showToast(MATCH_COPY.toast.declined, 'success');
    } catch (err) {
      setDeclineSheetOpen(false);
      const msg = messageFor(isApiError(err) ? err : { code: 'UNKNOWN' });
      showToast(msg.title, 'danger');
    }
  }, [declineMutation, isActionPending, isExpired, selectedReasonId, showToast]);

  return {
    match,
    profileQuery,
    counterpart,
    hasProfile,
    isExpired,
    progress,
    acceptSheetOpen,
    setAcceptSheetOpen,
    declineSheetOpen,
    setDeclineSheetOpen,
    selectedReasonId,
    toggleReason,
    isActionPending,
    isAcceptPending: acceptMutation.isPending,
    isDeclinePending: declineMutation.isPending,
    handleExpire,
    handleRefreshMatch,
    handlePhotoError,
    handleConfirmAccept,
    handleConfirmDecline,
  };
}
