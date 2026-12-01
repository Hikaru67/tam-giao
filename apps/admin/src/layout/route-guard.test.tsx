// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { act, screen, fireEvent, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { TEST_API_URL } from '@tamgiao/api-client/mocks';
import type { MatchAdminSummaryDto } from '@tamgiao/contracts/matching';
import type { ReportAdminSummaryDto } from '@tamgiao/contracts/safety';
import type { KycAdminSummaryDto } from '@tamgiao/contracts/verification';
import { server, meHandler, meUnauthorizedHandler, logoutHandler } from '../test-utils/msw-server';
import { adminMe } from '../test-utils/fixtures';
import { renderApp } from '../test-utils/render-app';
import { emptyKycQueueHandler } from '../features/kyc/kyc-test-fixtures';
import { LOGIN_COPY } from '../features/auth/copy';
import { FORBIDDEN_COPY, NAV_COPY, OVERVIEW_COPY, SHELL_COPY } from './copy';

function emptySummaryHandlers() {
  const kyc: KycAdminSummaryDto = {
    pending: 0,
    needsMoreInfo: 0,
    approved: 0,
    rejected: 0,
    oldestPendingSubmittedAt: null,
  };
  const match: MatchAdminSummaryDto = {
    offered: 0,
    awaitingResponse: 0,
    dating: 0,
    met: 0,
    expiringSoon: 0,
  };
  const report: ReportAdminSummaryDto = {
    open: 0,
    inReview: 0,
    urgentOpen: 0,
    overdue: 0,
    nextDueAt: null,
  };
  return [
    http.get(`${TEST_API_URL}/admin/kyc/summary`, () => HttpResponse.json(kyc)),
    http.get(`${TEST_API_URL}/admin/matches/summary`, () => HttpResponse.json(match)),
    http.get(`${TEST_API_URL}/admin/reports/summary`, () => HttpResponse.json(report)),
  ];
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe('route-guard', () => {
  it('chưa đăng nhập vào URL được bảo vệ → màn login', async () => {
    const { history } = await renderApp('/kyc');

    await screen.findByRole('heading', { name: LOGIN_COPY.title });
    expect(history.location.pathname).toBe('/login');
    expect(new URLSearchParams(history.location.search).get('redirect')).toBe('/kyc');
  });

  it('401 từ /admin/auth/me → về đăng nhập + xoá token', async () => {
    server.use(meUnauthorizedHandler());

    const { tokenStore } = await renderApp('/kyc', { token: 'invalid-token' });

    await screen.findByRole('heading', { name: LOGIN_COPY.title });
    expect(await tokenStore.getAccessToken()).toBeNull();
  });

  it('AC1: role không có kyc:review không thấy menu thẩm định và vào URL trực tiếp thấy 403', async () => {
    server.use(meHandler(adminMe('MATCHMAKER')), ...emptySummaryHandlers());

    await renderApp('/kyc', { token: 'valid-token' });

    await screen.findByRole('heading', { name: FORBIDDEN_COPY.title });
    const nav = await screen.findByRole('navigation', { name: SHELL_COPY.navLabel });
    expect(within(nav).queryByRole('link', { name: NAV_COPY.kyc })).toBeNull();
    expect(within(nav).getByRole('link', { name: NAV_COPY.overview })).toBeTruthy();
  });

  it('REVIEWER thấy menu thẩm định và vào được', async () => {
    server.use(meHandler(adminMe('REVIEWER')), emptyKycQueueHandler(), ...emptySummaryHandlers());

    const { history } = await renderApp('/kyc', { token: 'valid-token' });

    await screen.findByRole('heading', { name: NAV_COPY.kyc, level: 1 });
    const nav = await screen.findByRole('navigation', { name: SHELL_COPY.navLabel });
    expect(within(nav).getByRole('link', { name: NAV_COPY.kyc })).toBeTruthy();
    expect(within(nav).queryByRole('link', { name: NAV_COPY.audit })).toBeNull();

    history.push('/audit');
    await screen.findByRole('heading', { name: FORBIDDEN_COPY.title });
  });

  it('đã đăng nhập mở /login → về trang tổng quan', async () => {
    server.use(meHandler(adminMe('REVIEWER')), ...emptySummaryHandlers());

    const { history } = await renderApp('/login', { token: 'valid-token' });

    await screen.findByRole('heading', { name: OVERVIEW_COPY.title });
    expect(history.location.pathname).toBe('/');
  });

  it('phiên hết hạn giữa chừng (api-client báo đăng xuất) → về đăng nhập, giữ trang đang mở để quay lại', async () => {
    server.use(meHandler(adminMe('REVIEWER')), emptyKycQueueHandler(), ...emptySummaryHandlers());

    const { history, sessionEvents, tokenStore } = await renderApp('/kyc', {
      token: 'admin-session-token',
    });
    await screen.findByRole('heading', { name: NAV_COPY.kyc, level: 1 });

    // Như api-client khi gặp 401: xoá token rồi phát onSignedOut.
    await tokenStore.clear();

    act(() => {
      sessionEvents.emitSignedOut();
    });

    await screen.findByRole('heading', { name: LOGIN_COPY.title });
    expect(history.location.pathname).toBe('/login');
    expect(new URLSearchParams(history.location.search).get('redirect')).toBe('/kyc');
  });

  it('đăng xuất', async () => {
    let authHeader: string | null = null;
    server.use(
      meHandler(adminMe('REVIEWER')),
      ...emptySummaryHandlers(),
      logoutHandler((req) => {
        authHeader = req.headers.get('authorization');
      }),
    );

    const { tokenStore } = await renderApp('/', { token: 'admin-session-token' });

    await screen.findByRole('heading', { name: OVERVIEW_COPY.title });
    const logoutBtn = screen.getByRole('button', { name: SHELL_COPY.logout });
    fireEvent.click(logoutBtn);

    await screen.findByRole('heading', { name: LOGIN_COPY.title });
    expect(authHeader).toBe('Bearer admin-session-token');
    expect(await tokenStore.getAccessToken()).toBeNull();
  });

  it('badge sidebar: hiện số pending eKYC và ẩn khi bằng 0', async () => {
    const kyc: KycAdminSummaryDto = {
      pending: 4,
      needsMoreInfo: 0,
      approved: 0,
      rejected: 0,
      oldestPendingSubmittedAt: null,
    };
    server.use(
      meHandler(adminMe('REVIEWER')),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, () => HttpResponse.json(kyc)),
    );

    await renderApp('/', { token: 'valid-token' });

    const nav = await screen.findByRole('navigation', { name: SHELL_COPY.navLabel });
    const badge = await within(nav).findByLabelText(SHELL_COPY.navBadges.kyc(4));
    expect(badge.textContent).toBe('4');
    expect(within(nav).queryByLabelText(SHELL_COPY.navBadges.moderation(0))).toBeNull();
  });

  it('badge sidebar: hiện 99+ khi > 99 và tông danger khi báo cáo quá hạn', async () => {
    const kyc: KycAdminSummaryDto = {
      pending: 120,
      needsMoreInfo: 0,
      approved: 0,
      rejected: 0,
      oldestPendingSubmittedAt: null,
    };
    const match: MatchAdminSummaryDto = {
      offered: 0,
      awaitingResponse: 0,
      dating: 0,
      met: 0,
      expiringSoon: 0,
    };
    const report: ReportAdminSummaryDto = {
      open: 2,
      inReview: 3,
      urgentOpen: 1,
      overdue: 1,
      nextDueAt: null,
    };
    server.use(
      meHandler(adminMe('SUPERVISOR')),
      http.get(`${TEST_API_URL}/admin/kyc/summary`, () => HttpResponse.json(kyc)),
      http.get(`${TEST_API_URL}/admin/matches/summary`, () => HttpResponse.json(match)),
      http.get(`${TEST_API_URL}/admin/reports/summary`, () => HttpResponse.json(report)),
    );

    await renderApp('/', { token: 'valid-token' });

    const nav = await screen.findByRole('navigation', { name: SHELL_COPY.navLabel });
    const kycBadge = await within(nav).findByLabelText(SHELL_COPY.navBadges.kyc(120));
    expect(kycBadge.textContent).toBe(SHELL_COPY.navBadges.overflow);

    const modBadge = await within(nav).findByLabelText(SHELL_COPY.navBadges.moderationOverdue(5, 1));
    expect(modBadge.textContent).toBe('5');
    expect(modBadge.className).toContain('bg-error-container');
  });
});
