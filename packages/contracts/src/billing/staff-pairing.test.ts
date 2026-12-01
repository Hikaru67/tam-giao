import { describe, expect, it } from 'vitest';
import { STAFF_PAIRING_QR_PREFIX, formatStaffPairingCode, parseStaffPairingCode } from './staff-pairing.js';

const SAMPLE_STAFF_ID = '01890a5d-ac96-774b-bcce-b302099a0001';

describe('staff-pairing', () => {
  it('format rồi parse trả về đúng staffId viết thường', () => {
    const encoded = formatStaffPairingCode(SAMPLE_STAFF_ID.toUpperCase());
    expect(encoded).toBe(`${STAFF_PAIRING_QR_PREFIX}${SAMPLE_STAFF_ID}`);
    expect(parseStaffPairingCode(encoded)).toBe(SAMPLE_STAFF_ID);
  });

  it('parse chấp nhận tiền tố hoa/thường và khoảng trắng hai đầu', () => {
    expect(parseStaffPairingCode(`  TAMGIAO-STAFF:${SAMPLE_STAFF_ID.toUpperCase()}  `)).toBe(SAMPLE_STAFF_ID);
    expect(parseStaffPairingCode(`\tTamGiao-Staff:${SAMPLE_STAFF_ID}\n`)).toBe(SAMPLE_STAFF_ID);
  });

  it('trả null cho chuỗi rỗng, UUID trần, sai UUID, mã voucher hoặc tiền tố khác', () => {
    expect(parseStaffPairingCode('')).toBeNull();
    expect(parseStaffPairingCode('   ')).toBeNull();
    expect(parseStaffPairingCode(SAMPLE_STAFF_ID)).toBeNull();
    expect(parseStaffPairingCode('tamgiao-staff:not-a-uuid')).toBeNull();
    expect(parseStaffPairingCode('tamgiao-staff:')).toBeNull();
    expect(parseStaffPairingCode(`tamgiao-staff: ${SAMPLE_STAFF_ID}`)).toBeNull();
    expect(parseStaffPairingCode('voucher-v1.eyJpZCI6IjAxODkwYTVkIn0.sig')).toBeNull();
    expect(parseStaffPairingCode(`tamgiao-voucher:${SAMPLE_STAFF_ID}`)).toBeNull();
  });
});
