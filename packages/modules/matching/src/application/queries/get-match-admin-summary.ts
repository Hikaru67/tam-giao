import { OFFER_EXPIRY_REMINDER_HOURS } from '@tamgiao/contracts/constants';
import { addDuration, ok, type Clock, type Result, type UnitOfWork } from '@tamgiao/kernel';
import type { MatchBoardQuery, MatchBoardSummaryRow } from '../ports/match-board-query.js';

export type MatchAdminSummaryView = MatchBoardSummaryRow;

export interface GetMatchAdminSummaryDeps {
  readonly uow: UnitOfWork;
  readonly clock: Clock;
  readonly board: MatchBoardQuery;
}

/**
 * Số liệu tổng hợp các cặp ghép đôi đang mở và số gợi ý sắp hết hạn trong `OFFER_EXPIRY_REMINDER_HOURS`
 * (BE-S8-01). Không trả PII, không ghi audit.
 */
export class GetMatchAdminSummary {
  constructor(private readonly deps: GetMatchAdminSummaryDeps) {}

  async execute(): Promise<Result<MatchAdminSummaryView, never>> {
    const now = this.deps.clock.now();
    const expiringBefore = addDuration(now, { hours: OFFER_EXPIRY_REMINDER_HOURS });
    return this.deps.uow.run(async (tx) => ok(await this.deps.board.summarize(tx, expiringBefore, now)));
  }
}
