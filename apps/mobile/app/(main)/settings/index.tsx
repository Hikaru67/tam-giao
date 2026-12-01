import { MainTabScreen } from '../../../src/features/navigation/index.js';
import { SettingsScreen } from '../../../src/features/settings/index.js';

export default function SettingsRoute() {
  return (
    <MainTabScreen active="settings">
      <SettingsScreen />
    </MainTabScreen>
  );
}
