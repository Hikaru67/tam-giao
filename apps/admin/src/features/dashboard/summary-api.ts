import type { ApiClient } from '@tamgiao/api-client';
import { matchAdminSummarySchema, type MatchAdminSummaryDto } from '@tamgiao/contracts/matching';
import { reportAdminSummarySchema, type ReportAdminSummaryDto } from '@tamgiao/contracts/safety';
import { kycAdminSummarySchema, type KycAdminSummaryDto } from '@tamgiao/contracts/verification';
import { queryOptions } from '@tanstack/react-query';

/** Chu kỳ tự làm mới số liệu tổng quan admin (60 giây). */
export const SUMMARY_REFETCH_INTERVAL_MS = 60_000;

export const SUMMARY_QUERY_KEYS = {
  kyc: ['admin', 'kyc', 'summary'] as const,
  matches: ['admin', 'matches', 'summary'] as const,
  reports: ['admin', 'reports', 'summary'] as const,
};

export function fetchKycSummary(client: ApiClient, signal?: AbortSignal): Promise<KycAdminSummaryDto> {
  return client.get('/admin/kyc/summary', {
    schema: kycAdminSummarySchema,
    signal,
  });
}

export function fetchMatchSummary(client: ApiClient, signal?: AbortSignal): Promise<MatchAdminSummaryDto> {
  return client.get('/admin/matches/summary', {
    schema: matchAdminSummarySchema,
    signal,
  });
}

export function fetchReportSummary(client: ApiClient, signal?: AbortSignal): Promise<ReportAdminSummaryDto> {
  return client.get('/admin/reports/summary', {
    schema: reportAdminSummarySchema,
    signal,
  });
}

/** Số liệu tổng quan hàng chờ eKYC (`kyc:review`). */
export function kycSummaryQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: SUMMARY_QUERY_KEYS.kyc,
    queryFn: ({ signal }) => fetchKycSummary(client, signal),
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
}

/** Số liệu tổng quan ghép đôi (`match:propose`). */
export function matchSummaryQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: SUMMARY_QUERY_KEYS.matches,
    queryFn: ({ signal }) => fetchMatchSummary(client, signal),
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
}

/** Số liệu tổng quan báo cáo vi phạm (`safety:ban`). */
export function reportSummaryQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: SUMMARY_QUERY_KEYS.reports,
    queryFn: ({ signal }) => fetchReportSummary(client, signal),
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
    refetchOnWindowFocus: true,
  });
}
