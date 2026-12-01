import { FakeClock, newId, type Tx } from '@tamgiao/kernel';
import { beforeEach, describe, expect, it } from 'vitest';
import { GetKycAdminSummary } from '../application/admin/get-kyc-admin-summary.js';
import { CccdNumber } from '../domain/cccd-number.js';
import { KYC_STEPS, KycSubmission, type KycStatus, type KycSubmissionId } from '../domain/kyc-submission.js';
import { RejectionReason } from '../domain/rejection-reason.js';
import { FakeUnitOfWork, InMemoryKycReviewQueue, InMemoryKycSubmissionRepository } from './fakes.js';

const T0 = new Date('2026-11-18T03:00:00.000Z');
const tx = {} as Tx;
const reviewerId = newId<'AdminUser'>();

let clock: FakeClock;
let repo: InMemoryKycSubmissionRepository;
let uow: FakeUnitOfWork;
let seq: number;

beforeEach(() => {
  clock = new FakeClock(T0);
  repo = new InMemoryKycSubmissionRepository();
  uow = new FakeUnitOfWork(repo);
  seq = 0;
});

async function seedWithStatus(status: KycStatus, submittedAt: Date): Promise<KycSubmissionId> {
  const userId = newId<'User'>();
  const s = KycSubmission.start({ id: newId<'KycSubmission'>(), userId }, submittedAt);
  s.attachDocuments(
    {
      cccdFrontKey: `kyc_doc/${userId}/front.jpg`,
      cccdBackKey: `kyc_doc/${userId}/back.jpg`,
      selfieKey: `kyc_selfie/${userId}/selfie.jpg`,
      maritalStatusCertificateKey: `kyc_doc/${userId}/marital.jpg`,
    },
    submittedAt,
  );
  const cccd = CccdNumber.parse(`0790${String(++seq).padStart(8, '0')}`);
  if (cccd.isErr()) throw new Error(cccd.error.code);
  s.recordCccdNumber(cccd.value, submittedAt);

  if (status !== 'DRAFT') {
    s.submit(submittedAt);
  }
  if (
    status === 'UNDER_REVIEW' ||
    status === 'NEEDS_MORE_INFO' ||
    status === 'APPROVED' ||
    status === 'REJECTED'
  ) {
    s.assignReviewer(reviewerId, submittedAt);
  }
  if (status === 'NEEDS_MORE_INFO') {
    const r = s.requestMoreInfo({ items: ['SELFIE'], note: 'Chụp lại selfie' }, submittedAt);
    if (r.isErr()) throw new Error(r.error.code);
  } else if (status === 'APPROVED') {
    for (const step of KYC_STEPS) {
      const m = s.markStep(step, 'PASSED', submittedAt);
      if (m.isErr()) throw new Error(m.error.code);
    }
    const a = s.approve(reviewerId, submittedAt);
    if (a.isErr()) throw new Error(a.error.code);
  } else if (status === 'REJECTED') {
    const reason = RejectionReason.create({ code: 'FACE_MISMATCH', note: null });
    if (reason.isErr()) throw new Error(reason.error.code);
    const rej = s.reject(reason.value, reviewerId, submittedAt);
    if (rej.isErr()) throw new Error(rej.error.code);
  }

  const saved = await repo.save(tx, s);
  if (saved.isErr()) throw new Error(saved.error.code);
  return s.id;
}

describe('GetKycAdminSummary', () => {
  const summary = () => new GetKycAdminSummary({ uow, clock, queue: new InMemoryKycReviewQueue(repo) });

  it('rỗng hoặc chỉ có DRAFT → mọi số đếm = 0, oldestPendingSubmittedAt = null', async () => {
    const empty = await summary().execute();
    expect(empty.isOk() && empty.value).toEqual({
      pending: 0,
      needsMoreInfo: 0,
      approved: 0,
      rejected: 0,
      oldestPendingSubmittedAt: null,
    });

    await seedWithStatus('DRAFT', new Date('2026-11-10T00:00:00.000Z'));
    const onlyDraft = await summary().execute();
    expect(onlyDraft.isOk() && onlyDraft.value).toEqual({
      pending: 0,
      needsMoreInfo: 0,
      approved: 0,
      rejected: 0,
      oldestPendingSubmittedAt: null,
    });
    expect(uow.runs).toBe(2);
  });

  it('bỏ qua DRAFT; gộp SUBMITTED + UNDER_REVIEW vào pending; oldestPendingSubmittedAt = min của pending', async () => {
    const earliestPending = new Date('2026-11-15T08:00:00.000Z');
    const laterSubmitted = new Date('2026-11-17T08:00:00.000Z');
    const olderApproved = new Date('2026-11-12T08:00:00.000Z');

    await seedWithStatus('DRAFT', new Date('2026-11-11T08:00:00.000Z'));
    await seedWithStatus('APPROVED', olderApproved);
    await seedWithStatus('REJECTED', new Date('2026-11-13T08:00:00.000Z'));
    await seedWithStatus('NEEDS_MORE_INFO', new Date('2026-11-14T08:00:00.000Z'));
    await seedWithStatus('UNDER_REVIEW', earliestPending);
    await seedWithStatus('SUBMITTED', laterSubmitted);

    const res = await summary().execute();
    expect(res.isOk() && res.value).toEqual({
      pending: 2,
      needsMoreInfo: 1,
      approved: 1,
      rejected: 1,
      oldestPendingSubmittedAt: earliestPending,
    });
  });

  it('không có SUBMITTED/UNDER_REVIEW (chỉ có NEEDS_MORE_INFO/APPROVED/REJECTED) → oldestPendingSubmittedAt = null', async () => {
    await seedWithStatus('NEEDS_MORE_INFO', new Date('2026-11-14T08:00:00.000Z'));
    await seedWithStatus('APPROVED', new Date('2026-11-15T08:00:00.000Z'));
    await seedWithStatus('REJECTED', new Date('2026-11-16T08:00:00.000Z'));

    const res = await summary().execute();
    expect(res.isOk() && res.value).toEqual({
      pending: 0,
      needsMoreInfo: 1,
      approved: 1,
      rejected: 1,
      oldestPendingSubmittedAt: null,
    });
  });
});
