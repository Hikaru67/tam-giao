import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useApiClient } from '@tamgiao/api-client/react';
import { isApiError, messageFor } from '@tamgiao/api-client';
import {
  MATCH_STATUS_NAMES,
  OPEN_MATCH_STATUS_NAMES,
  type MatchesBoardItem,
  type MatchStatusName,
} from '@tamgiao/contracts/matching';
import { PAGE_LIMIT_DEFAULT } from '@tamgiao/contracts/http';
import { Badge, Button, EmptyState, ErrorState, useToast, type BadgeTone } from '@tamgiao/ui-web';
import { formatDateTime } from '../kyc/format';
import { MATCHING_COPY } from './copy';
import { matchesBoardInfiniteQueryOptions } from './matching-api';
import { describeTimeRemaining, type TimeRemainingTone } from './time-remaining';
import { useNow } from './use-now';

const COPIED_HINT_MS = 2_000;

const REMAINING_TONE_CLASSES = {
  normal: 'text-on-surface',
  urgent: 'text-error font-semibold',
  expired: 'text-secondary',
} as const satisfies Record<TimeRemainingTone, string>;

function CopyIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-primary"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const STATUS_BADGE_TONES = {
  OFFERED: 'primary',
  AWAITING_RESPONSE: 'warning',
  DATING: 'success',
  MET: 'success',
  CLOSED_SUCCESS: 'neutral',
  CLOSED_STOPPED: 'neutral',
  EXPIRED: 'neutral',
  DECLINED: 'danger',
  LOCKED: 'danger',
} as const satisfies Record<MatchStatusName, BadgeTone>;

type StatusFilterValue = 'OPEN' | MatchStatusName;

export function MatchesBoard() {
  const client = useApiClient();
  const { showToast } = useToast();
  const nowMs = useNow();
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('OPEN');
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (copiedUserId === null) return;
    const timer = setTimeout(() => setCopiedUserId(null), COPIED_HINT_MS);
    return () => clearTimeout(timer);
  }, [copiedUserId]);

  async function handleCopyUserId(userId: string) {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(userId);
      setCopiedUserId(userId);
      showToast(MATCHING_COPY.board.copiedUserId, 'success');
    } catch {
      // Bỏ qua lỗi clipboard để không chặn thao tác bảng.
    }
  }

  const selectedStatuses = statusFilter === 'OPEN' ? OPEN_MATCH_STATUS_NAMES : [statusFilter];

  const query = useInfiniteQuery(
    matchesBoardInfiniteQueryOptions(client, selectedStatuses, PAGE_LIMIT_DEFAULT),
  );

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  function renderExpiresAtCell(expiresAt: string | null) {
    if (expiresAt === null) {
      return <td className="p-space-md text-secondary">{MATCHING_COPY.unknownValue}</td>;
    }
    const expiresAtMs = Date.parse(expiresAt);
    if (Number.isNaN(expiresAtMs)) {
      return <td className="p-space-md text-secondary">{MATCHING_COPY.unknownValue}</td>;
    }
    const remaining = describeTimeRemaining(expiresAtMs, nowMs);
    const formattedExpiresAt = formatDateTime(expiresAt);
    return (
      <td className="p-space-md whitespace-nowrap" title={formattedExpiresAt}>
        <div className="flex flex-col">
          <span className={REMAINING_TONE_CLASSES[remaining.tone]}>{remaining.label}</span>
          <span className="text-body-sm text-secondary">{formattedExpiresAt}</span>
        </div>
      </td>
    );
  }

  function renderTableContent() {
    if (query.isPending) {
      return (
        <div role="status" aria-busy="true" className="p-space-lg text-center text-body-md text-secondary">
          {MATCHING_COPY.board.loading}
        </div>
      );
    }

    if (query.isError && !query.data) {
      const errorInfo = messageFor(isApiError(query.error) ? query.error : { code: 'UNKNOWN' });
      return (
        <ErrorState
          title={errorInfo.title}
          onRetry={() => {
            void query.refetch();
          }}
        />
      );
    }

    if (items.length === 0) {
      return (
        <EmptyState title={MATCHING_COPY.board.empty} description={MATCHING_COPY.board.emptyDescription} />
      );
    }

    return (
      <div className="flex flex-col gap-space-md">
        <div className="overflow-x-auto rounded-xl border border-surface-container-high bg-surface-container-lowest">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-surface-container-high bg-surface-container-low text-label-md font-semibold text-secondary">
                <th className="p-space-md">{MATCHING_COPY.board.participants}</th>
                <th className="p-space-md">{MATCHING_COPY.board.status}</th>
                <th className="p-space-md">{MATCHING_COPY.board.expiresAt}</th>
                <th className="p-space-md">{MATCHING_COPY.board.offeredAt}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high text-body-md text-on-surface">
              {items.map((item: MatchesBoardItem) => (
                <tr key={item.matchId} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-space-md">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-space-xs">
                      {item.participants.map((p, idx) => {
                        const displayName = p.fullName ? p.fullName : MATCHING_COPY.unknownName;
                        return (
                          <div
                            key={p.userId}
                            className="flex items-center gap-space-xs flex-nowrap whitespace-nowrap"
                          >
                            {idx > 0 ? (
                              <span
                                className="text-secondary select-none font-bold mx-space-xs"
                                aria-hidden="true"
                              >
                                ↔
                              </span>
                            ) : null}
                            <span className="font-medium">{displayName}</span>
                            <button
                              type="button"
                              aria-label={MATCHING_COPY.board.copyUserId(displayName)}
                              title={p.userId}
                              onClick={() => void handleCopyUserId(p.userId)}
                              className="inline-flex items-center justify-center rounded p-space-xs text-secondary hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer shrink-0"
                            >
                              {copiedUserId === p.userId ? <CheckIcon /> : <CopyIcon />}
                            </button>
                            {p.accepted ? (
                              <Badge tone="success">{MATCHING_COPY.board.acceptedBadge}</Badge>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </td>
                  <td className="p-space-md whitespace-nowrap">
                    <Badge tone={STATUS_BADGE_TONES[item.status]}>{MATCHING_COPY.status[item.status]}</Badge>
                  </td>
                  {renderExpiresAtCell(item.expiresAt)}
                  <td className="p-space-md text-secondary whitespace-nowrap">
                    {formatDateTime(item.offeredAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center gap-space-sm pt-space-xs pb-space-lg">
          {query.hasNextPage ? (
            <Button
              variant="secondary"
              loading={query.isFetchingNextPage}
              onClick={() => {
                void query.fetchNextPage();
              }}
            >
              {MATCHING_COPY.board.loadMore}
            </Button>
          ) : (
            <p className="text-body-sm text-secondary">{MATCHING_COPY.board.endOfList}</p>
          )}
          {query.isFetchNextPageError ? (
            <div role="alert" className="text-body-sm text-error">
              {messageFor(isApiError(query.error) ? query.error : { code: 'UNKNOWN' }).title}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-space-md">
      <div className="flex items-center gap-space-sm">
        <label htmlFor="status-filter-select" className="text-label-md font-medium text-on-surface">
          {MATCHING_COPY.statusFilter.label}
        </label>
        <select
          id="status-filter-select"
          aria-label={MATCHING_COPY.statusFilter.label}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilterValue)}
          className="min-h-[40px] px-space-md py-space-xs rounded-md bg-surface-container-lowest text-on-surface text-body-md border border-outline-variant hover:border-outline focus:border-primary outline-none"
        >
          <option value="OPEN">{MATCHING_COPY.statusFilter.openOption}</option>
          {MATCH_STATUS_NAMES.map((status) => (
            <option key={status} value={status}>
              {MATCHING_COPY.status[status]}
            </option>
          ))}
        </select>
      </div>

      {renderTableContent()}
    </div>
  );
}
