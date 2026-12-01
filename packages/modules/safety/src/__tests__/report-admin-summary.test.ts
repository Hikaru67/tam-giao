import { SAFETY_RESPONSE_SLA_MINUTES } from '@tamgiao/contracts/constants';
import { FakeClock, addDuration, newId, type Tx } from '@tamgiao/kernel';
import { beforeEach, describe, expect, it } from 'vitest';
import { GetReportAdminSummary } from '../application/admin/get-report-admin-summary.js';
import { Report, type ReportId } from '../domain/report.js';
import {
  FakeReportQueue,
  InMemoryReportQueue,
  InMemoryReportRepository,
  SnapshotUnitOfWork,
} from './fakes.js';

const NOW = new Date('2026-11-21T03:00:00.000Z');
const ADMIN = newId();
const tx = {} as Tx;

let clock: FakeClock;
let reports: InMemoryReportRepository;
let uow: SnapshotUnitOfWork;

beforeEach(() => {
  clock = new FakeClock(NOW);
  reports = new InMemoryReportRepository();
  uow = new SnapshotUnitOfWork([reports]);
});

async function seedReport(
  at: Date,
  options: { urgent?: boolean; mutate?: (r: Report) => void } = {},
): Promise<ReportId> {
  const filed = Report.file(
    {
      id: newId<'Report'>(),
      reporterId: newId(),
      reportedUserId: newId(),
      matchId: newId(),
      category: 'FINANCIAL_SCAM',
      description: null,
      evidenceKeys: [],
      urgent: options.urgent ?? false,
    },
    at,
  );
  if (filed.isErr()) throw new Error(filed.error.code);
  options.mutate?.(filed.value);
  await reports.save(tx, filed.value);
  return filed.value.id;
}

describe('GetReportAdminSummary', () => {
  const summary = () => new GetReportAdminSummary({ uow, clock, queue: new InMemoryReportQueue(reports) });

  it('rỗng hoặc chỉ có báo cáo đã đóng → mọi số đếm = 0, nextDueAt = null', async () => {
    const empty = await summary().execute();
    expect(empty.isOk() && empty.value).toEqual({
      open: 0,
      inReview: 0,
      urgentOpen: 0,
      overdue: 0,
      nextDueAt: null,
    });

    await seedReport(addDuration(NOW, { minutes: -60 }), {
      urgent: true,
      mutate: (r) => {
        if (
          r.startReview(NOW, ADMIN).isErr() ||
          r.resolve(NOW, { staffId: ADMIN, conclusion: 'Đã xử lý' }).isErr()
        ) {
          throw new Error('resolve');
        }
      },
    });
    await seedReport(addDuration(NOW, { minutes: -50 }), {
      urgent: true,
      mutate: (r) => {
        if (r.dismiss(NOW, { staffId: ADMIN, conclusion: 'Không đủ căn cứ' }).isErr()) {
          throw new Error('dismiss');
        }
      },
    });

    const onlyClosed = await summary().execute();
    expect(onlyClosed.isOk() && onlyClosed.value).toEqual({
      open: 0,
      inReview: 0,
      urgentOpen: 0,
      overdue: 0,
      nextDueAt: null,
    });
    expect(uow.runs).toBe(2);
  });

  it('biên due_at == now tính overdue; nextDueAt lấy hạn sớm nhất và bỏ qua RESOLVED/DISMISSED', async () => {
    // Đã đóng quá hạn sớm hơn → bỏ qua cả overdue lẫn nextDueAt.
    await seedReport(addDuration(NOW, { minutes: -10 }), {
      urgent: true,
      mutate: (r) => {
        if (
          r.startReview(NOW, ADMIN).isErr() ||
          r.resolve(NOW, { staffId: ADMIN, conclusion: 'Xong' }).isErr()
        ) {
          throw new Error('resolve');
        }
      },
    });
    await seedReport(addDuration(NOW, { minutes: -5 }), {
      urgent: true,
      mutate: (r) => {
        if (r.dismiss(NOW, { staffId: ADMIN, conclusion: 'Bác bỏ' }).isErr()) {
          throw new Error('dismiss');
        }
      },
    });

    // OPEN khẩn có due_at == now + SLA (sẽ đặt clock tới đúng mốc này).
    const atExactBoundary = addDuration(NOW, { minutes: 0 });
    await seedReport(atExactBoundary, { urgent: true });

    // IN_REVIEW khẩn có due_at == exactDue + 1ms → chưa quá hạn.
    await seedReport(new Date(atExactBoundary.getTime() + 1), {
      urgent: true,
      mutate: (r) => {
        if (r.startReview(atExactBoundary, ADMIN).isErr()) throw new Error('startReview');
      },
    });

    // OPEN không khẩn (due_at = null).
    await seedReport(NOW, { urgent: false });

    const exactDue = addDuration(atExactBoundary, { minutes: SAFETY_RESPONSE_SLA_MINUTES });
    clock.set(exactDue);

    const res = await summary().execute();
    expect(res.isOk() && res.value).toEqual({
      open: 2,
      inReview: 1,
      urgentOpen: 2,
      overdue: 1,
      nextDueAt: exactDue,
    });
  });

  it('truyền đúng now từ FakeClock vào port summarize trong uow.run', async () => {
    const queue = new FakeReportQueue();
    queue.summary = { open: 3, inReview: 1, urgentOpen: 2, overdue: 1, nextDueAt: NOW };
    const useCase = new GetReportAdminSummary({ uow, clock, queue });
    const res = await useCase.execute();
    expect(queue.summaryCalls).toEqual([NOW]);
    expect(res.isOk() && res.value).toEqual(queue.summary);
  });
});
