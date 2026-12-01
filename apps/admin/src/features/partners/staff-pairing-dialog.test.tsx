// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createApiClient } from '@tamgiao/api-client';
import { ApiClientProvider } from '@tamgiao/api-client/react';
import { TEST_API_URL } from '@tamgiao/api-client/mocks';
import { formatStaffPairingCode, type AdminPartnerStaff } from '@tamgiao/contracts/billing';
import { http, HttpResponse } from 'msw';
import { createAdminTokenStore } from '../auth/session-token-store';
import { server } from '../../test-utils/msw-server';
import { PARTNERS_COPY } from './copy';
import { buildQrSvgPath } from './staff-pairing-qr';
import { StaffPairingDialog } from './staff-pairing-dialog';
import { StaffSection } from './staff-section';

const PARTNER_ID = '01890a5d-ac96-774b-bcce-b302099a0010';
const ACTIVE_STAFF_ID = '01890a5d-ac96-774b-bcce-b302099a0001';
const INACTIVE_STAFF_ID = '01890a5d-ac96-774b-bcce-b302099a0002';

function makeStaff(overrides: Partial<AdminPartnerStaff> = {}): AdminPartnerStaff {
  return {
    id: ACTIVE_STAFF_ID,
    partnerId: PARTNER_ID,
    name: 'Nguyễn Văn An',
    deviceId: null,
    active: true,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
    ...overrides,
  };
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

describe('StaffPairingDialog', () => {
  it('mở dialog hiện tên nhân viên, mã QR svg có aria-label và không hiển thị PIN', () => {
    const staff = makeStaff();
    const onClose = vi.fn();

    render(<StaffPairingDialog open={true} staff={staff} onClose={onClose} />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(staff.name)).toBeTruthy();

    const qrImg = screen.getByRole('img', {
      name: PARTNERS_COPY.staff.pairingQrLabel(staff.name),
    });
    expect(qrImg.tagName.toLowerCase()).toBe('svg');

    const expectedQr = buildQrSvgPath(formatStaffPairingCode(staff.id));
    expect(qrImg.getAttribute('viewBox')).toBe(`0 0 ${expectedQr.size} ${expectedQr.size}`);
    const pathEl = qrImg.querySelector('path');
    expect(pathEl?.getAttribute('d')).toBe(expectedQr.d);

    for (const step of PARTNERS_COPY.staff.pairingSteps) {
      expect(screen.getByText(step)).toBeTruthy();
    }
    expect(screen.getByText(PARTNERS_COPY.staff.pairingNote)).toBeTruthy();
    expect(screen.queryByText(/\b\d{6}\b/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: PARTNERS_COPY.staff.pairingClose }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('khi open = false thì không hiển thị dialog', () => {
    render(<StaffPairingDialog open={false} staff={makeStaff()} onClose={vi.fn()} />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('StaffSection pairing action', () => {
  it('hiện nút Mã ghép thiết bị cho nhân viên đang hoạt động, ẩn với nhân viên bị vô hiệu hoá và mở dialog khi bấm', async () => {
    const activeStaff = makeStaff({ id: ACTIVE_STAFF_ID, name: 'Trần Thị Bình', active: true });
    const inactiveStaff = makeStaff({ id: INACTIVE_STAFF_ID, name: 'Lê Văn Cường', active: false });

    server.use(
      http.get(`${TEST_API_URL}/admin/partners/${PARTNER_ID}/staff`, () => {
        return HttpResponse.json({ items: [activeStaff, inactiveStaff] });
      }),
    );

    const tokenStore = createAdminTokenStore(null);
    await tokenStore.setAdminToken('admin-token');
    const apiClient = createApiClient({
      baseUrl: TEST_API_URL,
      tokenStore,
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ApiClientProvider client={apiClient}>
          <StaffSection partnerId={PARTNER_ID} />
        </ApiClientProvider>
      </QueryClientProvider>,
    );

    await screen.findByText(activeStaff.name);
    expect(screen.getByText(inactiveStaff.name)).toBeTruthy();

    const pairingButtons = screen.getAllByRole('button', { name: PARTNERS_COPY.staff.pairingAction });
    expect(pairingButtons).toHaveLength(1);

    const firstPairingButton = pairingButtons[0];
    if (!firstPairingButton) {
      throw new Error('Expected pairing button to be rendered');
    }
    fireEvent.click(firstPairingButton);

    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain(activeStaff.name);
    expect(
      screen.getByRole('img', { name: PARTNERS_COPY.staff.pairingQrLabel(activeStaff.name) }),
    ).toBeTruthy();
  });
});
