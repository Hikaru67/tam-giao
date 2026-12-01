import { ok, type Clock, type Result, type UnitOfWork } from '@tamgiao/kernel';
import type { KycQueueSummaryRow, KycReviewQueue } from '../ports/kyc-review-queue.js';

export type KycAdminSummaryView = KycQueueSummaryRow;

export interface GetKycAdminSummaryDeps {
  readonly uow: UnitOfWork;
  readonly clock: Clock;
  readonly queue: KycReviewQueue;
}

/**
 * Số liệu tổng hợp hồ sơ eKYC theo trạng thái (bỏ `DRAFT`) cho màn tổng quan và hàng chờ admin (BE-S8-01).
 * Không đọc dữ liệu nhạy cảm, không ghi audit.
 */
export class GetKycAdminSummary {
  constructor(private readonly deps: GetKycAdminSummaryDeps) {}

  async execute(): Promise<Result<KycAdminSummaryView, never>> {
    return this.deps.uow.run(async (tx) => ok(await this.deps.queue.summarize(tx)));
  }
}
