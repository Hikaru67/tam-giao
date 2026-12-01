// @vitest-environment jsdom
import { messageFor } from '@tamgiao/api-client';
import { problem, TEST_API_URL } from '@tamgiao/api-client/mocks';
import { OFFER_EXPIRY_REMINDER_HOURS, SAFETY_RESPONSE_SLA_MINUTES } from '@tamgiao/contracts/constants';
import type { MatchAdminSummaryDto } from '@tamgiao/contracts/matching';
import type { ReportAdminSummaryDto } from '@tamgiao/contracts/safety';
import type { KycAdminSummaryDto } from '@tamgiao/contracts/verification';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { formatDateTime } from '../kyc/format';
import { OVERVIEW_COPY } from '../../layout/copy';
import { adminMe } from '../../test-utils/fixtures';
import { meHandler, server } from '../../test-utils/msw-server';
import { renderApp } from '../../test-utils/render-app';

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

function kycSummaryFixture(overrides?: Partial<KycAdminSummaryDto>): KycAdminSummaryDto {
  return {
    pending: 3,
    needsMoreInfo: 1,
    approved: 12,
    rejected: 2,
    oldestPendingSubmittedAt: '2026-11-20T02:00:00.000Z',
    ...overrides,
  };
}

function reportSummaryFixture(overrides?: Partial<ReportAdminSummaryDto>): ReportAdminSummaryDto {
  return {
    open: 2,
    inReview: 1,
    urgentOpen: 1,
    overdue: 0,
    nextDueAt: '2026-11-20T04:00:00.000Z',
    ...overrides,
  };
}

function matchSummaryFixture(overrides?: Partial<MatchAdminSummaryDto>): MatchAdminSummaryDto {
  return {
    offered: 4,
    awaitingResponse: 2,
    dating: 5,
    met: 1,
    expiringSoon: 1,
    ...overrides,
  };
}

describe('SummaryCards', () => {
  it('vai trò đủ quyền: hiện 4 thẻ với đúng số, link tới màn tương ứng và không gọi trùng API', async () => {
    let kycCalls = 0;
    let matchCalls = 0;
    let reportCalls = 0;

    const kycDto = kycSummaryFixture();
    const reportDto = reportSummaryFixture();
    const matchDto = matchSummaryFixture();

    server.use(
      meHandler(adminMe('SUPERVISOR')),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, () => {
        kycCalls++;
        return HttpResponse.json(kycDto);
      }),
      http.get(`${TEST_API_URL}/admin/reports/summary`, () => {
        reportCalls++;
        return HttpResponse.json(reportDto);
      }),
      http.get(`${TEST_API_URL}/admin/matches/summary`, () => {
        matchCalls++;
        return HttpResponse.json(matchDto);
      }),
    );

    await renderApp('/', { token: 'valid-token' });

    const section = await screen.findByRole('region', { name: OVERVIEW_COPY.cards.sectionLabel });

    const kycCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.kyc.title),
    });
    expect(kycCard.getAttribute('href')).toBe('/kyc');
    expect(kycCard.textContent).toContain('3');
    expect(kycCard.textContent).toContain(
      OVERVIEW_COPY.cards.kyc.oldestPending(formatDateTime('2026-11-20T02:00:00.000Z')),
    );

    const reportsCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.reports.title),
    });
    expect(reportsCard.getAttribute('href')).toBe('/moderation');
    expect(reportsCard.textContent).toContain('3');
    expect(reportsCard.textContent).toContain(OVERVIEW_COPY.cards.reports.urgent(1));

    const expiringCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.expiringOffers.title),
    });
    expect(expiringCard.getAttribute('href')).toBe('/matching');
    expect(expiringCard.textContent).toContain('1');
    expect(expiringCard.textContent).toContain(
      OVERVIEW_COPY.cards.expiringOffers.withinHours(OFFER_EXPIRY_REMINDER_HOURS),
    );

    const datingCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.datingPairs.title),
    });
    expect(datingCard.getAttribute('href')).toBe('/matching');
    expect(datingCard.textContent).toContain('5');

    expect(kycCalls).toBe(1);
    expect(matchCalls).toBe(1);
    expect(reportCalls).toBe(1);
  });

  it('overdue > 0 → thẻ báo cáo có class text-error và dòng quá hạn kèm SLA', async () => {
    server.use(
      meHandler(adminMe('SUPERVISOR')),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, () => HttpResponse.json(kycSummaryFixture())),
      http.get(`${TEST_API_URL}/admin/matches/summary`, () => HttpResponse.json(matchSummaryFixture())),
      http.get(`${TEST_API_URL}/admin/reports/summary`, () =>
        HttpResponse.json(reportSummaryFixture({ overdue: 2, urgentOpen: 2 })),
      ),
    );

    await renderApp('/', { token: 'valid-token' });

    const section = await screen.findByRole('region', { name: OVERVIEW_COPY.cards.sectionLabel });
    const reportsCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.reports.title),
    });

    await waitFor(() => {
      expect(reportsCard.className).toContain('text-error');
    });
    expect(reportsCard.textContent).toContain('quá hạn');
    expect(reportsCard.textContent).toContain(
      OVERVIEW_COPY.cards.reports.overdue(2, SAFETY_RESPONSE_SLA_MINUTES),
    );
  });

  it('vai trò thiếu safety:ban → không có thẻ báo cáo và không gọi /admin/reports/summary', async () => {
    let reportCalls = 0;

    server.use(
      meHandler({ ...adminMe('REVIEWER'), permissions: ['kyc:review', 'match:propose'] }),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, () => HttpResponse.json(kycSummaryFixture())),
      http.get(`${TEST_API_URL}/admin/matches/summary`, () => HttpResponse.json(matchSummaryFixture())),
      http.get(`${TEST_API_URL}/admin/reports/summary`, () => {
        reportCalls++;
        return HttpResponse.json(reportSummaryFixture());
      }),
    );

    await renderApp('/', { token: 'valid-token' });

    const section = await screen.findByRole('region', { name: OVERVIEW_COPY.cards.sectionLabel });
    await within(section).findByRole('link', { name: new RegExp(OVERVIEW_COPY.cards.kyc.title) });
    await within(section).findByRole('link', { name: new RegExp(OVERVIEW_COPY.cards.datingPairs.title) });

    expect(
      within(section).queryByRole('link', { name: new RegExp(OVERVIEW_COPY.cards.reports.title) }),
    ).toBeNull();
    expect(reportCalls).toBe(0);
  });

  it('lỗi API một summary → thẻ đó hiện "—" với title từ messageFor, các thẻ khác vẫn hiện', async () => {
    server.use(
      meHandler(adminMe('SUPERVISOR')),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, () => HttpResponse.json(kycSummaryFixture())),
      http.get(`${TEST_API_URL}/admin/matches/summary`, () => HttpResponse.json(matchSummaryFixture())),
      http.get(`${TEST_API_URL}/admin/reports/summary`, () => problem(500, 'INTERNAL')),
    );

    await renderApp('/', { token: 'valid-token' });

    const section = await screen.findByRole('region', { name: OVERVIEW_COPY.cards.sectionLabel });

    const reportsCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.reports.title),
    });
    expect(reportsCard.textContent).toContain(OVERVIEW_COPY.cards.errorValue);
    expect(reportsCard.getAttribute('title')).toBe(messageFor({ code: 'INTERNAL', status: 500 }).title);

    const kycCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.kyc.title),
    });
    expect(kycCard.textContent).toContain('3');

    const datingCard = await within(section).findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.datingPairs.title),
    });
    expect(datingCard.textContent).toContain('5');
  });

  it('đang tải → hiện khung skeleton animate-pulse trước khi có dữ liệu', async () => {
    let resolvePending: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      resolvePending = resolve;
    });

    server.use(
      meHandler(adminMe('REVIEWER')),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, async () => {
        await gate;
        return HttpResponse.json(kycSummaryFixture());
      }),
    );

    await renderApp('/', { token: 'valid-token' });

    const skeleton = await screen.findByLabelText(OVERVIEW_COPY.cards.loadingLabel);
    expect(skeleton.querySelector('.animate-pulse')).not.toBeNull();

    resolvePending?.();
    const kycCard = await screen.findByRole('link', {
      name: new RegExp(OVERVIEW_COPY.cards.kyc.title),
    });
    expect(kycCard.textContent).toContain('3');
  });
});
