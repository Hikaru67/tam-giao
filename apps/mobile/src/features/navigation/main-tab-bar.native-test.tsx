import { createApiClient, createMemoryTokenStore } from '@tamgiao/api-client';
import type { ConversationListResponse, ConversationSummaryDto } from '@tamgiao/contracts/messaging';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { createFakeChatClient } from '../../test-utils/fake-chat-client.js';
import {
  createFakeFetch,
  createTestQueryClient,
  renderWithProviders,
} from '../../test-utils/render-with-providers.js';
import { ChatClientProvider } from '../chat/chat-client-context.js';
import { CONVERSATIONS_QUERY_KEY } from '../match/index.js';
import { NAVIGATION_COPY } from './copy.js';
import { MainTabBar } from './main-tab-bar.js';
import type { MainTabKey } from './main-tabs.js';

const mockNavigate = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    navigate: mockNavigate,
    push: mockPush,
  }),
}));

const mockReceivedListeners: Array<(n: unknown) => void> = [];
jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: (cb: (n: unknown) => void) => {
    mockReceivedListeners.push(cb);
    return {
      remove: () => {
        const i = mockReceivedListeners.indexOf(cb);
        if (i >= 0) mockReceivedListeners.splice(i, 1);
      },
    };
  },
}));

const CONVERSATION_ID_1 = '01890a5d-ac96-774b-bcce-b302099a0001';
const CONVERSATION_ID_2 = '01890a5d-ac96-774b-bcce-b302099a0002';
const PEER_USER_ID_1 = '01890a5d-ac96-774b-bcce-b302099a0011';
const PEER_USER_ID_2 = '01890a5d-ac96-774b-bcce-b302099a0012';

function buildConversation(id: string, peerUserId: string, unreadCount: number): ConversationSummaryDto {
  return {
    conversationId: id,
    peerUserId,
    status: 'OPEN',
    openedAt: '2026-11-20T08:00:00.000Z',
    closesAt: '2026-12-04T08:00:00.000Z',
    datingDay: 4,
    datingDays: 14,
    unreadCount,
    lastReadMessageId: null,
    lastMessage: null,
  };
}

function setupTabBar(active: MainTabKey, conversations: ConversationListResponse) {
  const fakeChatClient = createFakeChatClient();
  const queryClient = createTestQueryClient();
  const client = createApiClient({
    baseUrl: 'http://api.test',
    tokenStore: createMemoryTokenStore(),
    fetch: createFakeFetch((url, init) => {
      const method = init?.method ?? 'GET';
      if (url === 'http://api.test/me/conversations' && method === 'GET') {
        return { status: 200, body: conversations };
      }
      return { status: 404, body: { error: 'Not found' } };
    }),
  });

  return renderWithProviders(
    <ChatClientProvider client={fakeChatClient}>
      <MainTabBar active={active} />
    </ChatClientProvider>,
    { client, queryClient },
  );
}

describe('MainTabBar (FE-S7-01)', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockPush.mockClear();
    mockReceivedListeners.length = 0;
  });

  it('hiện đủ 4 tab và đánh dấu đúng tab đang active', async () => {
    const screen = await setupTabBar('dates', { items: [] });

    await waitFor(() => {
      expect(screen.queryClient.getQueryData(CONVERSATIONS_QUERY_KEY)).toBeDefined();
    });

    const homeTab = screen.getByTestId('tab-home');
    const datesTab = screen.getByTestId('tab-dates');
    const inboxTab = screen.getByTestId('tab-inbox');
    const settingsTab = screen.getByTestId('tab-settings');

    expect(homeTab.props.accessibilityState).toEqual({ selected: false });
    expect(datesTab.props.accessibilityState).toEqual({ selected: true });
    expect(inboxTab.props.accessibilityState).toEqual({ selected: false });
    expect(settingsTab.props.accessibilityState).toEqual({ selected: false });

    expect(screen.getByText(NAVIGATION_COPY.tabs.home)).toBeTruthy();
    expect(screen.getByText(NAVIGATION_COPY.tabs.dates)).toBeTruthy();
    expect(screen.getByText(NAVIGATION_COPY.tabs.inbox)).toBeTruthy();
    expect(screen.getByText(NAVIGATION_COPY.tabs.settings)).toBeTruthy();

    await screen.unmount();
  });

  it('bấm tab khác gọi router.navigate với href đúng; bấm tab đang active không gọi', async () => {
    const screen = await setupTabBar('home', { items: [] });

    await act(async () => {
      await fireEvent.press(screen.getByTestId('tab-home'));
    });
    expect(mockNavigate).not.toHaveBeenCalled();

    await act(async () => {
      await fireEvent.press(screen.getByTestId('tab-dates'));
    });
    expect(mockNavigate).toHaveBeenCalledWith('/(main)/dates');

    await act(async () => {
      await fireEvent.press(screen.getByTestId('tab-inbox'));
    });
    expect(mockNavigate).toHaveBeenCalledWith('/(main)/inbox');

    await act(async () => {
      await fireEvent.press(screen.getByTestId('tab-settings'));
    });
    expect(mockNavigate).toHaveBeenCalledWith('/(main)/settings');
    expect(mockNavigate).toHaveBeenCalledTimes(3);

    await screen.unmount();
  });

  it('badge Hộp thư hiện tổng unreadCount (3 + 4 -> "7")', async () => {
    const screen = await setupTabBar('home', {
      items: [
        buildConversation(CONVERSATION_ID_1, PEER_USER_ID_1, 3),
        buildConversation(CONVERSATION_ID_2, PEER_USER_ID_2, 4),
      ],
    });

    await waitFor(() => {
      expect(screen.getByTestId('tab-inbox-badge')).toBeTruthy();
      expect(screen.getByText('7')).toBeTruthy();
    });

    expect(screen.getByTestId('tab-inbox').props.accessibilityLabel).toBe(
      NAVIGATION_COPY.tabA11y(NAVIGATION_COPY.tabs.inbox, 7),
    );

    await screen.unmount();
  });

  it('badge Hộp thư hiện "9+" khi tổng unreadCount > 9', async () => {
    const screen = await setupTabBar('home', {
      items: [
        buildConversation(CONVERSATION_ID_1, PEER_USER_ID_1, 6),
        buildConversation(CONVERSATION_ID_2, PEER_USER_ID_2, 5),
      ],
    });

    await waitFor(() => {
      expect(screen.getByTestId('tab-inbox-badge')).toBeTruthy();
      expect(screen.getByText('9+')).toBeTruthy();
    });

    await screen.unmount();
  });

  it('badge Hộp thư ẩn khi tổng unreadCount bằng 0 sau khi query hoàn tất', async () => {
    const screen = await setupTabBar('home', {
      items: [buildConversation(CONVERSATION_ID_1, PEER_USER_ID_1, 0)],
    });

    await waitFor(() => {
      expect(screen.queryClient.getQueryData(CONVERSATIONS_QUERY_KEY)).toBeDefined();
    });

    expect(screen.queryByTestId('tab-inbox-badge')).toBeNull();

    await screen.unmount();
  });
});
