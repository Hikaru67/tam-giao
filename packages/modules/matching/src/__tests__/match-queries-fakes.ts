import type { Tx } from '@tamgiao/kernel';
import type { ApplicantSummary, MatchDisplayProfile } from '@tamgiao/module-profile/facade';
import type {
  MatchBoardCursor,
  MatchBoardFilter,
  MatchBoardQuery,
  MatchBoardRow,
  MatchBoardSummaryRow,
} from '../application/ports/match-board-query.js';
import type { MatchDisplayDirectory } from '../application/queries/match-query-support.js';
import type { InMemoryMatchRepository } from './match-fakes.js';

/** Hồ sơ hiển thị mẫu (facade profile giả) — `photos` là URL giả theo `userId`. */
export function displayProfile(
  userId: string,
  over: Partial<Omit<MatchDisplayProfile, 'userId'>> = {},
): MatchDisplayProfile {
  return {
    userId,
    fullName: 'Nguyễn Minh Trang',
    gender: 'female',
    birthDate: '1998-03-02',
    currentCity: 'TP. Hồ Chí Minh',
    education: 'master',
    occupation: 'Kiểm toán viên',
    bio: 'Tự bạch',
    interests: ['chạy bộ'],
    photos: [
      { url: `https://storage.test/${userId}/1.jpg`, expiresAt: new Date('2026-11-18T01:05:00.000Z') },
      { url: `https://storage.test/${userId}/2.jpg`, expiresAt: new Date('2026-11-18T01:05:00.000Z') },
    ],
    ...over,
  };
}

/** Facade profile giả cho query matching: trả hồ sơ đã nạp, tôn trọng `photos: 'primary'`, ghi lại lời gọi. */
export class FakeMatchDisplayDirectory implements MatchDisplayDirectory {
  readonly profiles = new Map<string, MatchDisplayProfile>();
  readonly displayCalls: { userIds: readonly string[]; photos: 'all' | 'primary' | undefined }[] = [];

  add(profile: MatchDisplayProfile): void {
    this.profiles.set(profile.userId, profile);
  }

  async getMatchDisplayProfiles(
    userIds: readonly string[],
    options?: { readonly photos?: 'all' | 'primary' },
  ): Promise<readonly MatchDisplayProfile[]> {
    this.displayCalls.push({ userIds: [...userIds], photos: options?.photos });
    return [...new Set(userIds)].flatMap((id) => {
      const p = this.profiles.get(id);
      if (!p) return [];
      return [options?.photos === 'primary' ? { ...p, photos: p.photos.slice(0, 1) } : p];
    });
  }

  async getApplicantSummaries(userIds: readonly string[]): Promise<readonly ApplicantSummary[]> {
    return [...new Set(userIds)].flatMap((id) => {
      const p = this.profiles.get(id);
      return p ? [{ userId: id, fullName: p.fullName, occupation: p.occupation }] : [];
    });
  }
}

/** `MatchBoardQuery` in-memory đọc từ `InMemoryMatchRepository` (list + summarize). */
export class InMemoryMatchBoardQuery implements MatchBoardQuery {
  constructor(private readonly repo: InMemoryMatchRepository) {}

  async list(
    _tx: Tx,
    filter: MatchBoardFilter,
    cursor: MatchBoardCursor | null,
    limit: number,
  ): Promise<readonly MatchBoardRow[]> {
    if (filter.statuses.length === 0) return [];
    const cmp = (
      a: { expiresAt: Date | null; id: string },
      b: { expiresAt: Date | null; id: string },
    ): number => {
      if (a.expiresAt === null && b.expiresAt !== null) return 1;
      if (a.expiresAt !== null && b.expiresAt === null) return -1;
      if (a.expiresAt !== null && b.expiresAt !== null) {
        const diff = a.expiresAt.getTime() - b.expiresAt.getTime();
        if (diff !== 0) return diff;
      }
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    };
    return [...this.repo.states.values()]
      .filter((s) => filter.statuses.includes(s.status))
      .map((s): MatchBoardRow => ({
        id: s.id,
        participants: s.participants,
        status: s.status,
        acceptedBy: s.acceptedBy,
        scoreSnapshot: s.scoreSnapshot,
        expiresAt: s.expiresAt,
        offeredAt: s.offeredAt,
        updatedAt: s.updatedAt,
        createdBy: s.createdBy,
      }))
      .sort(cmp)
      .filter((r) => cursor === null || cmp(r, cursor) > 0)
      .slice(0, limit);
  }

  async summarize(_tx: Tx, expiringBefore: Date, now: Date): Promise<MatchBoardSummaryRow> {
    let offered = 0;
    let awaitingResponse = 0;
    let dating = 0;
    let met = 0;
    let expiringSoon = 0;
    const nowMs = now.getTime();
    const limitMs = expiringBefore.getTime();

    for (const s of this.repo.states.values()) {
      if (s.status === 'OFFERED') offered += 1;
      else if (s.status === 'AWAITING_RESPONSE') awaitingResponse += 1;
      else if (s.status === 'DATING') dating += 1;
      else if (s.status === 'MET') met += 1;

      if (
        (s.status === 'OFFERED' || s.status === 'AWAITING_RESPONSE') &&
        s.expiresAt !== null &&
        s.expiresAt.getTime() > nowMs &&
        s.expiresAt.getTime() <= limitMs
      ) {
        expiringSoon += 1;
      }
    }
    return { offered, awaitingResponse, dating, met, expiringSoon };
  }
}
