import { MatchHomeScreen } from '../../src/features/match/index.js';
import { MainTabScreen } from '../../src/features/navigation/index.js';

export default function HomeRoute() {
  return (
    <MainTabScreen active="home">
      <MatchHomeScreen />
    </MainTabScreen>
  );
}
