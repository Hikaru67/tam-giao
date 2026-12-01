import { InboxScreen } from '../../../src/features/inbox/index.js';
import { MainTabScreen } from '../../../src/features/navigation/index.js';

export default function InboxRoute() {
  return (
    <MainTabScreen active="inbox">
      <InboxScreen />
    </MainTabScreen>
  );
}
