import { useApiClient } from '@tamgiao/api-client/react';
import type { AdminPermissionName } from '@tamgiao/contracts/identity';
import { useQuery } from '@tanstack/react-query';
import { kycSummaryQueryOptions, matchSummaryQueryOptions, reportSummaryQueryOptions } from './summary-api';

/**
 * Tải số liệu tổng quan theo đúng quyền của admin đang đăng nhập.
 * Dùng chung query key giữa Tổng quan và sidebar để TanStack Query không gọi trùng API.
 */
export function useDashboardSummaries(permissions: readonly AdminPermissionName[]) {
  const client = useApiClient();

  const canReviewKyc = permissions.includes('kyc:review');
  const canProposeMatch = permissions.includes('match:propose');
  const canModerate = permissions.includes('safety:ban');

  const kyc = useQuery({
    ...kycSummaryQueryOptions(client),
    enabled: canReviewKyc,
  });

  const match = useQuery({
    ...matchSummaryQueryOptions(client),
    enabled: canProposeMatch,
  });

  const report = useQuery({
    ...reportSummaryQueryOptions(client),
    enabled: canModerate,
  });

  return {
    kyc,
    match,
    report,
    canReviewKyc,
    canProposeMatch,
    canModerate,
  };
}
