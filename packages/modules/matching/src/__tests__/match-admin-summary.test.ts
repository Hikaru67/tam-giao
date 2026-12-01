import {
  DATING_DAYS,
  OFFER_EXPIRY_REMINDER_HOURS,
  OFFER_TTL_HOURS,
  RESPONSE_TTL_HOURS,
} from '@tamgiao/contracts/constants';
import { FakeClock, newId, type Tx } from '@tamgiao/kernel';
import { beforeEach, describe, expect, it } from 'vitest';
import { GetMatchAdminSummary } from '../application/queries/get-match-admin-summary.js';
import { Match, type MatchId } from '../domain/match.js';
import { InMemoryMatchRepository, PassThroughUnitOfWork } from './match-fakes.js';
import { InMemoryMatchBoardQuery } from './match-queries-fakes.js';

const NOW = new Date('2026-11-18T12:00:00.000Z');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const SCORE = { total: 82, pillars: { VALUES_FAMILY: 90, PLANS_TIMING: 80, LIFESTYLE_FINANCE: 75 } };
const tx = {} as Tx;

let clock: FakeClock;
let uow: PassThroughUnitOfWork;
let matches: InMemoryMatchRepository;

beforeEach(() => {
  clock = new FakeClock(NOW);
  uow = new PassThroughUnitOfWork();
  matches = new InMemoryMatchRepository();
});

async function seedMatch(
  offeredAt: Date,
  mutate: (m: Match, a: string, b: string) => void = () => undefined,
): Promise<MatchId> {
  const [a, b] = [newId(), newId()];
  const match = Match.offer(
    {
      id: newId<'Match'>(),
      participants: [a, b],
      createdBy: newId(),
      scoreSnapshot: SCORE,
      staffNote: null,
    },
    offeredAt,
  );
  mutate(match, a, b);
  await matches.save(tx, match);
  return match.id;
}

describe('GetMatchAdminSummary', () => {
  const summary = () => new GetMatchAdminSummary({ uow, clock, board: new InMemoryMatchBoardQuery(matches) });

  it('rỗng hoặc chỉ có match đã đóng → mọi số đếm = 0', async () => {
    const empty = await summary().execute();
    expect(empty.isOk() && empty.value).toEqual({
      offered: 0,
      awaitingResponse: 0,
      dating: 0,
      met: 0,
      expiringSoon: 0,
    });

    await seedMatch(NOW, (m, a) => void m.decline(a, null, NOW));
    await seedMatch(new Date(NOW.getTime() - OFFER_TTL_HOURS * HOUR), (m) => void m.expire(NOW));
    await seedMatch(NOW, (m) => void m.lock('REPORT_FILED', NOW));

    const onlyClosed = await summary().execute();
    expect(onlyClosed.isOk() && onlyClosed.value).toEqual({
      offered: 0,
      awaitingResponse: 0,
      dating: 0,
      met: 0,
      expiringSoon: 0,
    });
    expect(uow.runs).toBe(2);
  });

  it('đếm đúng 4 trạng thái mở và biên expiringSoon theo Clock + OFFER_EXPIRY_REMINDER_HOURS', async () => {
    const reminderWindowMs = OFFER_EXPIRY_REMINDER_HOURS * HOUR;
    const offerTtlMs = OFFER_TTL_HOURS * HOUR;
    const responseTtlMs = RESPONSE_TTL_HOURS * HOUR;

    // 1. OFFERED: hết hạn đúng now + 2h → TÍNH vào expiringSoon.
    await seedMatch(new Date(NOW.getTime() - offerTtlMs + reminderWindowMs));
    // 2. OFFERED: hết hạn now + 2h + 1ms → KHÔNG tính vào expiringSoon.
    await seedMatch(new Date(NOW.getTime() - offerTtlMs + reminderWindowMs + 1));
    // 3. OFFERED: hết hạn đúng now (expires_at === now) → KHÔNG tính vào expiringSoon.
    await seedMatch(new Date(NOW.getTime() - offerTtlMs));
    // 4. OFFERED: đã quá hạn (expires_at < now) → KHÔNG tính vào expiringSoon.
    await seedMatch(new Date(NOW.getTime() - offerTtlMs - 1_000));

    // 5. AWAITING_RESPONSE: hết hạn trong (now, now + 2h] → TÍNH vào expiringSoon.
    await seedMatch(new Date(NOW.getTime() - 25 * HOUR), (m, a) => {
      const acceptedAt = new Date(NOW.getTime() - responseTtlMs + HOUR);
      if (m.accept(a, acceptedAt).isErr()) throw new Error('accept');
    });
    // 6. AWAITING_RESPONSE: hết hạn now + 2h + 1ms → KHÔNG tính vào expiringSoon.
    await seedMatch(new Date(NOW.getTime() - 25 * HOUR), (m, a) => {
      const acceptedAt = new Date(NOW.getTime() - responseTtlMs + reminderWindowMs + 1);
      if (m.accept(a, acceptedAt).isErr()) throw new Error('accept');
    });

    // 7. DATING có expires_at trong (now, now + 2h] → KHÔNG tính vào expiringSoon, chỉ tính vào dating.
    await seedMatch(new Date(NOW.getTime() - DATING_DAYS * DAY), (m, a, b) => {
      const start = new Date(NOW.getTime() - DATING_DAYS * DAY + HOUR);
      if (m.accept(a, start).isErr() || m.accept(b, start).isErr()) throw new Error('dating');
    });

    // 8. MET → tính vào met.
    await seedMatch(new Date(NOW.getTime() - 5 * DAY), (m, a, b) => {
      const start = new Date(NOW.getTime() - 5 * DAY);
      if (m.accept(a, start).isErr() || m.accept(b, start).isErr() || m.markMet(NOW).isErr()) {
        throw new Error('met');
      }
    });

    // 9. Match đã đóng → bỏ qua hoàn toàn.
    await seedMatch(NOW, (m, a) => void m.decline(a, null, NOW));

    const res = await summary().execute();
    expect(res.isOk() && res.value).toEqual({
      offered: 4,
      awaitingResponse: 2,
      dating: 1,
      met: 1,
      expiringSoon: 2,
    });
  });
});
