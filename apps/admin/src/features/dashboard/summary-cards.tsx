import type { ReactNode } from 'react';
import { isApiError, messageFor } from '@tamgiao/api-client';
import { OFFER_EXPIRY_REMINDER_HOURS, SAFETY_RESPONSE_SLA_MINUTES } from '@tamgiao/contracts/constants';
import type { AdminPermissionName } from '@tamgiao/contracts/identity';
import { Link } from '@tanstack/react-router';
import { OVERVIEW_COPY } from '../../layout/copy';
import { formatDateTime } from '../kyc/format';
import { useDashboardSummaries } from './use-summaries';

type SummaryCardTone = 'default' | 'warning' | 'danger';

const CARD_TONE_CLASSES = {
  default: {
    container:
      'bg-surface-container-lowest text-on-surface border-surface-container-high hover:border-primary',
    title: 'text-secondary',
    value: 'text-on-surface',
  },
  warning: {
    container: 'bg-tertiary-fixed/30 text-on-tertiary-fixed border-tertiary-fixed-dim hover:border-tertiary',
    title: 'text-on-tertiary-fixed-variant',
    value: 'text-tertiary',
  },
  danger: {
    container: 'bg-surface-container-lowest text-error border-error hover:border-error',
    title: 'text-error',
    value: 'text-error',
  },
} as const satisfies Record<
  SummaryCardTone,
  { readonly container: string; readonly title: string; readonly value: string }
>;

interface SummaryMetricCardProps {
  readonly to: '/kyc' | '/moderation' | '/matching';
  readonly title: string;
  readonly value: number | undefined;
  readonly isError: boolean;
  readonly error: Error | null;
  readonly tone?: SummaryCardTone | undefined;
  readonly subtext?: ReactNode | undefined;
}

function SummaryMetricCard({
  to,
  title,
  value,
  isError,
  error,
  tone = 'default',
  subtext,
}: SummaryMetricCardProps) {
  if (value === undefined) {
    if (isError) {
      const errorTitle = messageFor(isApiError(error) ? error : { code: 'UNKNOWN' }).title;
      return (
        <Link
          to={to}
          title={errorTitle}
          className="bg-surface-container-lowest text-on-surface rounded-xl p-space-md shadow-sm border border-surface-container-high hover:border-primary transition-colors flex flex-col justify-between gap-space-sm"
        >
          <span className="text-label-md font-medium text-secondary">{title}</span>
          <span className="text-headline-lg font-bold text-secondary">{OVERVIEW_COPY.cards.errorValue}</span>
        </Link>
      );
    }

    return (
      <div
        aria-busy="true"
        aria-label={OVERVIEW_COPY.cards.loadingLabel}
        className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high"
      >
        <div className="animate-pulse flex flex-col gap-space-sm">
          <div className="h-4 w-2/3 rounded bg-surface-container-high" />
          <div className="h-8 w-1/3 rounded bg-surface-container-high" />
          <div className="h-3 w-1/2 rounded bg-surface-container-high" />
        </div>
      </div>
    );
  }

  const styles = CARD_TONE_CLASSES[tone];
  return (
    <Link
      to={to}
      className={`rounded-xl p-space-md shadow-sm border transition-colors flex flex-col justify-between gap-space-sm ${styles.container}`}
    >
      <span className={`text-label-md font-medium ${styles.title}`}>{title}</span>
      <span className={`text-headline-lg font-bold ${styles.value}`}>{value}</span>
      {subtext ? <div className="text-body-sm">{subtext}</div> : null}
    </Link>
  );
}

export interface SummaryCardsProps {
  readonly permissions: readonly AdminPermissionName[];
}

/**
 * Hàng thẻ số liệu đầu trang Tổng quan, chỉ hiển thị các nghiệp vụ thuộc quyền admin hiện tại.
 */
export function SummaryCards({ permissions }: SummaryCardsProps) {
  const { kyc, match, report, canReviewKyc, canProposeMatch, canModerate } =
    useDashboardSummaries(permissions);

  if (!canReviewKyc && !canProposeMatch && !canModerate) {
    return null;
  }

  const kycData = kyc.data;
  const reportData = report.data;
  const matchData = match.data;
  const isReportOverdue = reportData !== undefined && reportData.overdue > 0;
  const isExpiringSoon = matchData !== undefined && matchData.expiringSoon > 0;

  return (
    <section aria-label={OVERVIEW_COPY.cards.sectionLabel}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
        {canReviewKyc ? (
          <SummaryMetricCard
            to="/kyc"
            title={OVERVIEW_COPY.cards.kyc.title}
            value={kycData?.pending}
            isError={kyc.isError}
            error={kyc.error}
            subtext={
              kycData ? (
                <span className="text-secondary">
                  {kycData.oldestPendingSubmittedAt !== null
                    ? OVERVIEW_COPY.cards.kyc.oldestPending(formatDateTime(kycData.oldestPendingSubmittedAt))
                    : OVERVIEW_COPY.cards.kyc.noPending}
                </span>
              ) : undefined
            }
          />
        ) : null}

        {canModerate ? (
          <SummaryMetricCard
            to="/moderation"
            title={OVERVIEW_COPY.cards.reports.title}
            value={reportData ? reportData.open + reportData.inReview : undefined}
            isError={report.isError}
            error={report.error}
            tone={isReportOverdue ? 'danger' : 'default'}
            subtext={
              reportData ? (
                <div className="flex flex-col gap-0.5">
                  <span className={isReportOverdue ? 'text-error font-medium' : 'text-secondary'}>
                    {OVERVIEW_COPY.cards.reports.urgent(reportData.urgentOpen)}
                  </span>
                  {isReportOverdue ? (
                    <span className="text-error font-semibold">
                      {OVERVIEW_COPY.cards.reports.overdue(reportData.overdue, SAFETY_RESPONSE_SLA_MINUTES)}
                    </span>
                  ) : null}
                </div>
              ) : undefined
            }
          />
        ) : null}

        {canProposeMatch ? (
          <>
            <SummaryMetricCard
              to="/matching"
              title={OVERVIEW_COPY.cards.expiringOffers.title}
              value={matchData?.expiringSoon}
              isError={match.isError}
              error={match.error}
              tone={isExpiringSoon ? 'warning' : 'default'}
              subtext={
                matchData ? (
                  <span className={isExpiringSoon ? 'text-on-tertiary-fixed-variant' : 'text-secondary'}>
                    {OVERVIEW_COPY.cards.expiringOffers.withinHours(OFFER_EXPIRY_REMINDER_HOURS)}
                  </span>
                ) : undefined
              }
            />
            <SummaryMetricCard
              to="/matching"
              title={OVERVIEW_COPY.cards.datingPairs.title}
              value={matchData?.dating}
              isError={match.isError}
              error={match.error}
            />
          </>
        ) : null}
      </div>
    </section>
  );
}
