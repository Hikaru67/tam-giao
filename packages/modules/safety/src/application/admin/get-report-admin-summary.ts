import { ok, type Clock, type Result, type UnitOfWork } from '@tamgiao/kernel';
import type { ReportQueue, ReportQueueSummaryRow } from '../ports/report-queue.js';

export type ReportAdminSummaryView = ReportQueueSummaryRow;

export interface GetReportAdminSummaryDeps {
  readonly uow: UnitOfWork;
  readonly clock: Clock;
  readonly queue: ReportQueue;
}

/**
 * Số liệu tổng hợp hàng chờ báo cáo vi phạm cho tổng quan admin (BE-S8-01): số báo cáo OPEN/IN_REVIEW,
 * báo cáo khẩn, quá SLA theo `Clock` (A7) và hạn sớm nhất chưa đóng. Không đọc mô tả/bằng chứng, không ghi audit.
 */
export class GetReportAdminSummary {
  constructor(private readonly deps: GetReportAdminSummaryDeps) {}

  async execute(): Promise<Result<ReportAdminSummaryView, never>> {
    const now = this.deps.clock.now();
    return this.deps.uow.run(async (tx) => ok(await this.deps.queue.summarize(tx, now)));
  }
}
