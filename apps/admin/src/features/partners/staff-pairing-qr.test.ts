import { describe, expect, it } from 'vitest';
import { formatStaffPairingCode } from '@tamgiao/contracts/billing';
import { buildQrSvgPath } from './staff-pairing-qr';

const SAMPLE_STAFF_ID = '01890a5d-ac96-774b-bcce-b302099a0001';

describe('buildQrSvgPath', () => {
  it('trả về size > 0, chuỗi path d không rỗng và ổn định với cùng input', () => {
    const payload = formatStaffPairingCode(SAMPLE_STAFF_ID);
    const first = buildQrSvgPath(payload);
    const second = buildQrSvgPath(payload);

    expect(first.size).toBeGreaterThan(8);
    expect(first.d.length).toBeGreaterThan(0);
    expect(first.d.startsWith('M')).toBe(true);
    expect(first.d.endsWith('z')).toBe(true);
    expect(second).toEqual(first);
  });

  it('tạo path khác nhau cho payload khác nhau', () => {
    const a = buildQrSvgPath(formatStaffPairingCode('01890a5d-ac96-774b-bcce-b302099a0001'));
    const b = buildQrSvgPath(formatStaffPairingCode('01890a5d-ac96-774b-bcce-b302099a0002'));

    expect(a.d).not.toBe(b.d);
  });
});
