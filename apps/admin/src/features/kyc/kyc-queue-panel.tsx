import { useId, useMemo, useState } from 'react';
import { isApiError, messageFor } from '@tamgiao/api-client';
import { useApiClient } from '@tamgiao/api-client/react';
import type { KycAdminStatus, KycAdminSummaryDto } from '@tamgiao/contracts/verification';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link, useParams, useRouteContext } from '@tanstack/react-router';
import { Badge, Button, Card, EmptyState, ErrorState, TextField, type BadgeTone } from '@tamgiao/ui-web';
import { kycSummaryQueryOptions } from '../dashboard/summary-api';
import { useNow } from '../matching/use-now';
import { KYC_COPY } from './copy';
import { formatDateTime } from './format';
import { DEFAULT_KYC_QUEUE_FILTERS, kycQueueQueryOptions, type KycQueueFilters } from './kyc-api';
import { formatWaitingTime } from './waiting-time';

type KycPresetId = (typeof KYC_COPY.statusPresets)[number]['id'];

const STATUS_BADGE_TONE = {
  SUBMITTED: 'primary',
  UNDER_REVIEW: 'neutral',
  NEEDS_MORE_INFO: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
} as const satisfies Record<KycAdminStatus, BadgeTone>;

const PRESET_SUMMARY_FIELD = {
  pending: 'pending',
  moreInfo: 'needsMoreInfo',
  approved: 'approved',
  rejected: 'rejected',
} as const satisfies Record<KycPresetId, keyof KycAdminSummaryDto>;

function getNameInitial(fullName: string | null): string {
  if (!fullName) return '?';
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  const lastWord = words[words.length - 1];
  if (!lastWord) return '?';
  const firstChar = Array.from(lastWord)[0];
  return firstChar ? firstChar.toLocaleUpperCase('vi-VN') : '?';
}

export function KycQueuePanel() {
  const client = useApiClient();
  const me = useRouteContext({ from: '/_authed', select: (c) => c.me });
  const rawParams = useParams({ strict: false });
  const selectedSubmissionId = 'submissionId' in rawParams ? rawParams.submissionId : undefined;
  const nowMs = useNow();

  const [presetId, setPresetId] = useState<KycPresetId>('pending');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const flaggedCheckboxId = useId();

  const statuses: readonly KycAdminStatus[] =
    KYC_COPY.statusPresets.find((p) => p.id === presetId)?.statuses ?? DEFAULT_KYC_QUEUE_FILTERS.statuses;

  const filters: KycQueueFilters = useMemo(
    () => ({
      statuses,
      flagged: flaggedOnly ? true : null,
      q: appliedQuery,
    }),
    [statuses, flaggedOnly, appliedQuery],
  );

  const summaryQuery = useQuery(kycSummaryQueryOptions(client));
  const { data, isLoading, isError, error, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery(kycQueueQueryOptions(client, filters));

  const items = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);
  const showWaitingTime = presetId === 'pending' || presetId === 'moreInfo';

  return (
    <Card className="flex flex-col gap-space-md">
      <h2 className="text-title-md font-bold text-on-surface">{KYC_COPY.queue.label}</h2>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setAppliedQuery(searchInput.trim());
        }}
        className="flex items-end gap-space-xs"
      >
        <div className="flex-1">
          <TextField
            label={KYC_COPY.queue.searchLabel}
            placeholder={KYC_COPY.queue.searchPlaceholder}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary">
          {KYC_COPY.queue.searchSubmit}
        </Button>
      </form>

      <div
        role="tablist"
        aria-label={KYC_COPY.queue.tabsLabel}
        className="flex flex-wrap gap-space-xs border-b border-surface-container-high pb-space-xs"
      >
        {KYC_COPY.statusPresets.map((preset) => {
          const isSelected = preset.id === presetId;
          const count = summaryQuery.data ? summaryQuery.data[PRESET_SUMMARY_FIELD[preset.id]] : undefined;
          return (
            <button
              key={preset.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              {...(count !== undefined ? { 'aria-label': KYC_COPY.queue.tabCount(preset.label, count) } : {})}
              onClick={() => setPresetId(preset.id)}
              className={`inline-flex items-center gap-space-xs px-space-sm py-space-xs rounded-md text-label-md transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary-fixed text-on-primary-fixed font-semibold'
                  : 'bg-surface-container-low text-secondary hover:bg-surface-container hover:text-on-surface font-medium'
              }`}
            >
              <span>{preset.label}</span>
              {count !== undefined ? (
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center justify-center min-w-[20px] px-space-xs py-0.5 rounded-full text-label-sm ${
                    isSelected ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface'
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <label
        htmlFor={flaggedCheckboxId}
        className="inline-flex items-center gap-space-xs text-body-md text-on-surface cursor-pointer select-none"
      >
        <input
          id={flaggedCheckboxId}
          type="checkbox"
          checked={flaggedOnly}
          onChange={(e) => setFlaggedOnly(e.target.checked)}
          className="h-4 w-4 accent-primary rounded cursor-pointer"
        />
        <span>{KYC_COPY.queue.flaggedOnly}</span>
      </label>

      {isLoading ? (
        <div aria-busy="true" className="p-space-lg flex justify-center text-body-sm text-secondary" />
      ) : isError && items.length === 0 ? (
        <ErrorState
          title={messageFor(isApiError(error) ? error : { code: 'UNKNOWN' }).title}
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState title={KYC_COPY.queue.empty} description={KYC_COPY.queue.emptyDescription} />
      ) : (
        <div className="flex flex-col gap-space-sm">
          <ul aria-label={KYC_COPY.queue.label} className="flex flex-col gap-space-xs">
            {items.map((item) => {
              const isSelected = item.id === selectedSubmissionId;
              const reviewerText =
                item.reviewerId === me.adminId
                  ? KYC_COPY.queue.assignedToMe
                  : item.reviewerId !== null
                    ? KYC_COPY.queue.assignedToOther
                    : KYC_COPY.queue.unassigned;
              const formattedSubmittedAt = formatDateTime(item.submittedAt);
              const submittedAtMs = Date.parse(item.submittedAt);
              const waitingLabel =
                showWaitingTime && !Number.isNaN(submittedAtMs)
                  ? KYC_COPY.queue.waiting.label(formatWaitingTime(submittedAtMs, nowMs))
                  : null;

              return (
                <li key={item.id}>
                  <Link
                    to="/kyc/$submissionId"
                    params={{ submissionId: item.id }}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`block p-space-sm rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-primary-fixed border-primary text-on-primary-fixed'
                        : 'bg-surface-container-lowest border-surface-container-high hover:bg-surface-container-low text-on-surface'
                    }`}
                  >
                    <div className="flex items-start gap-space-sm">
                      <span
                        aria-hidden="true"
                        className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed border border-primary-fixed-dim inline-flex items-center justify-center font-bold text-title-md shrink-0 select-none"
                      >
                        {getNameInitial(item.fullName)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-space-xs">
                          <span className="text-title-md font-semibold truncate">
                            {item.fullName ?? KYC_COPY.queue.noName}
                          </span>
                          <Badge tone={STATUS_BADGE_TONE[item.status]}>{KYC_COPY.status[item.status]}</Badge>
                        </div>
                        {item.occupation ? (
                          <p className="text-body-sm text-secondary mt-0.5">{item.occupation}</p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-space-xs mt-space-xs">
                          {item.flags.length > 0 ? (
                            <Badge tone="danger">{KYC_COPY.queue.flagCount(item.flags.length)}</Badge>
                          ) : null}
                          {waitingLabel !== null ? (
                            <span title={formattedSubmittedAt} className="text-body-sm text-secondary">
                              {waitingLabel}
                            </span>
                          ) : (
                            <span className="text-body-sm text-secondary">
                              {KYC_COPY.queue.submittedAt} {formattedSubmittedAt}
                            </span>
                          )}
                        </div>
                        <p className="text-body-sm text-secondary mt-space-xs">{reviewerText}</p>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {hasNextPage ? (
            <div className="pt-space-xs">
              <Button
                variant="secondary"
                fullWidth
                loading={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {KYC_COPY.queue.loadMore}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}
