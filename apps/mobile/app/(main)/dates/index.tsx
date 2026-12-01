import { DatesScreen, renderDateActions } from '../../../src/features/dates/index.js';
import { MainTabScreen, VouchersShortcut } from '../../../src/features/navigation/index.js';

export default function DatesIndexRoute() {
  return (
    <MainTabScreen active="dates" footer={<VouchersShortcut />}>
      <DatesScreen renderActions={renderDateActions} />
    </MainTabScreen>
  );
}
