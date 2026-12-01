import { createApiClient, createMemoryTokenStore } from '@tamgiao/api-client';
import type { CurrentDatePlanResponse, DatePlanDto } from '@tamgiao/contracts/dating';
import type { CurrentMatchDto, CurrentMatchResponse } from '@tamgiao/contracts/matching';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import {
  createFakeFetch,
  createTestQueryClient,
  renderWithProviders,
} from '../../test-utils/render-with-providers.js';
import { CURRENT_DATE_QUERY_KEY, createFixedClock } from '../dates/index.js';
import { CURRENT_MATCH_QUERY_KEY } from '../match/index.js';
import { NAVIGATION_COPY } from './copy.js';
import { SafetyFab } from './safety-fab.js';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

const MATCH_ID = '01890a5d-ac96-774b-bcce-b302099a0031';
const PLAN_ID = '01890a5d-ac96-774b-bcce-b302099a0021';
const PARTNER_ID = '01890a5d-ac96-774b-bcce-b302099a0011';
const USER_A_ID = '01890a5d-ac96-774b-bcce-b302099a0041';
const USER_B_ID = '01890a5d-ac96-774b-bcce-b302099a0042';

// 2026-11-24T10:00:00+07:00 = 2026-11-24T03:00:00.000Z
const DEFAULT_NOW_ISO = '2026-11-24T03:00:00.000Z';

function buildMatch(overrides: Partial<CurrentMatchDto> = {}): CurrentMatchDto {
  return {
    matchId: MATCH_ID,
    status: 'DATING',
    phase: 'DATING',
    expiresAt: '2026-12-05T03:00:00.000Z',
    offeredAt: '2026-11-20T03:00:00.000Z',
    datingStartedAt: '2026-11-21T03:00:00.000Z',
    score: null,
    commonPoints: ['SAME_CITY'],
    staffNote: null,
    counterpart: {
      userId: USER_B_ID,
      displayName: 'Minh Trang',
      age: 28,
      currentCity: 'TP. Hồ Chí Minh',
      occupation: 'Kiểm toán',
      education: 'bachelor',
      avatar: null,
    },
    ...overrides,
  };
}

function buildDatePlan(overrides: Partial<DatePlanDto> = {}): DatePlanDto {
  return {
    id: PLAN_ID,
    matchId: MATCH_ID,
    inviterId: USER_A_ID,
    inviteeId: USER_B_ID,
    myRole: 'INVITER',
    partnerId: PARTNER_ID,
    // 2026-11-24T19:00:00+07:00 = 2026-11-24T12:00:00.000Z
    startsAt: '2026-11-24T12:00:00.000Z',
    endsAt: '2026-11-24T14:00:00.000Z',
    staffBookingRequested: false,
    status: 'CONFIRMED',
    expiresAt: '2026-11-24T08:00:00.000Z',
    proposedAt: '2026-11-23T08:00:00.000Z',
    respondedAt: '2026-11-23T09:00:00.000Z',
    cancelledAt: null,
    cancelledBy: null,
    cancelDeadline: '2026-11-24T08:00:00.000Z',
    ...overrides,
  };
}

function setupSafetyFab(options: {
  match: CurrentMatchDto | null;
  datePlan: DatePlanDto | null;
  nowIso?: string;
}) {
  const queryClient = createTestQueryClient();
  const client = createApiClient({
    baseUrl: 'http://api.test',
    tokenStore: createMemoryTokenStore(),
    fetch: createFakeFetch((url, init) => {
      const method = init?.method ?? 'GET';
      if (url === 'http://api.test/me/match' && method === 'GET') {
        const body: CurrentMatchResponse = { match: options.match };
        return { status: 200, body };
      }
      if (url === 'http://api.test/me/dates/current' && method === 'GET') {
        const body: CurrentDatePlanResponse = { datePlan: options.datePlan };
        return { status: 200, body };
      }
      return { status: 404, body: { error: 'Not found' } };
    }),
  });

  const clock = createFixedClock(options.nowIso ?? DEFAULT_NOW_ISO);
  return renderWithProviders(<SafetyFab clock={clock} />, { client, queryClient });
}

describe('SafetyFab (FE-S7-01)', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('hiện khi match ở phase DATING và bấm mở /(main)/safety', async () => {
    const screen = await setupSafetyFab({
      match: buildMatch({ status: 'DATING', phase: 'DATING' }),
      datePlan: null,
    });

    const fab = await screen.findByTestId('safety-fab');
    expect(fab.props.accessibilityLabel).toBe(NAVIGATION_COPY.safety.a11y);
    expect(screen.getByText(NAVIGATION_COPY.safety.label)).toBeTruthy();

    await act(async () => {
      await fireEvent.press(fab);
    });
    expect(mockPush).toHaveBeenCalledWith('/(main)/safety');

    await screen.unmount();
  });

  it('hiện khi match ở phase MET', async () => {
    const screen = await setupSafetyFab({
      match: buildMatch({ status: 'MET', phase: 'MET', expiresAt: null }),
      datePlan: null,
    });

    expect(await screen.findByTestId('safety-fab')).toBeTruthy();

    await screen.unmount();
  });

  it('không có match nhưng có lịch hẹn CONFIRMED hôm nay (giờ VN) -> hiện', async () => {
    const screen = await setupSafetyFab({
      match: null,
      datePlan: buildDatePlan({
        status: 'CONFIRMED',
        startsAt: '2026-11-24T12:00:00.000Z', // 19:00 ngày 24/11 UTC+7
        endsAt: '2026-11-24T14:00:00.000Z',
      }),
      nowIso: DEFAULT_NOW_ISO, // 10:00 ngày 24/11 UTC+7
    });

    expect(await screen.findByTestId('safety-fab')).toBeTruthy();

    await screen.unmount();
  });

  it('không có match nhưng có lịch hẹn CHECKED_IN hôm nay (giờ VN) -> hiện', async () => {
    const screen = await setupSafetyFab({
      match: null,
      datePlan: buildDatePlan({
        status: 'CHECKED_IN',
        startsAt: '2026-11-24T12:00:00.000Z',
        endsAt: '2026-11-24T14:00:00.000Z',
      }),
      nowIso: DEFAULT_NOW_ISO,
    });

    expect(await screen.findByTestId('safety-fab')).toBeTruthy();

    await screen.unmount();
  });

  it('không có match, lịch hẹn CONFIRMED ngày mai -> ẩn sau khi query xong', async () => {
    const screen = await setupSafetyFab({
      match: null,
      datePlan: buildDatePlan({
        status: 'CONFIRMED',
        startsAt: '2026-11-25T12:00:00.000Z', // 19:00 ngày 25/11 UTC+7
        endsAt: '2026-11-25T14:00:00.000Z',
      }),
      nowIso: DEFAULT_NOW_ISO, // 10:00 ngày 24/11 UTC+7
    });

    await waitFor(() => {
      expect(screen.queryClient.getQueryData(CURRENT_MATCH_QUERY_KEY)).toBeDefined();
      expect(screen.queryClient.getQueryData(CURRENT_DATE_QUERY_KEY)).toBeDefined();
    });

    expect(screen.queryByTestId('safety-fab')).toBeNull();

    await screen.unmount();
  });

  it('không có match, lịch hẹn PROPOSED hôm nay -> ẩn sau khi query xong', async () => {
    const screen = await setupSafetyFab({
      match: null,
      datePlan: buildDatePlan({
        status: 'PROPOSED',
        startsAt: '2026-11-24T12:00:00.000Z',
        endsAt: '2026-11-24T14:00:00.000Z',
      }),
      nowIso: DEFAULT_NOW_ISO,
    });

    await waitFor(() => {
      expect(screen.queryClient.getQueryData(CURRENT_MATCH_QUERY_KEY)).toBeDefined();
      expect(screen.queryClient.getQueryData(CURRENT_DATE_QUERY_KEY)).toBeDefined();
    });

    expect(screen.queryByTestId('safety-fab')).toBeNull();

    await screen.unmount();
  });

  it('không có match và không có lịch hẹn -> ẩn sau khi query xong', async () => {
    const screen = await setupSafetyFab({
      match: null,
      datePlan: null,
    });

    await waitFor(() => {
      expect(screen.queryClient.getQueryData(CURRENT_MATCH_QUERY_KEY)).toBeDefined();
      expect(screen.queryClient.getQueryData(CURRENT_DATE_QUERY_KEY)).toBeDefined();
    });

    expect(screen.queryByTestId('safety-fab')).toBeNull();

    await screen.unmount();
  });

  it('biên ngày giờ VN: now 23:30 ngày D (UTC+7), startsAt 00:30 ngày D+1 (UTC+7) -> ẩn', async () => {
    const screen = await setupSafetyFab({
      match: null,
      datePlan: buildDatePlan({
        status: 'CONFIRMED',
        // 2026-11-25 00:30 UTC+7 = 2026-11-24T17:30:00.000Z (cùng ngày 24/11 nếu tính UTC!)
        startsAt: '2026-11-24T17:30:00.000Z',
        endsAt: '2026-11-24T19:30:00.000Z',
      }),
      // 2026-11-24 23:30 UTC+7 = 2026-11-24T16:30:00.000Z
      nowIso: '2026-11-24T16:30:00.000Z',
    });

    await waitFor(() => {
      expect(screen.queryClient.getQueryData(CURRENT_MATCH_QUERY_KEY)).toBeDefined();
      expect(screen.queryClient.getQueryData(CURRENT_DATE_QUERY_KEY)).toBeDefined();
    });

    expect(screen.queryByTestId('safety-fab')).toBeNull();

    await screen.unmount();
  });
});
