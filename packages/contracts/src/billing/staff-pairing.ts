/** Tiền tố nội dung QR ghép thiết bị nhân viên quán (FE-S7-02). Chỉ chứa staffId — KHÔNG bao giờ chứa PIN. */
export const STAFF_PAIRING_QR_PREFIX = 'tamgiao-staff:';

const STAFF_UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function formatStaffPairingCode(staffId: string): string {
  return `${STAFF_PAIRING_QR_PREFIX}${staffId.trim().toLowerCase()}`;
}

/** Trả staffId (viết thường) nếu `raw` (đã trim) đúng `tamgiao-staff:<uuid>` (tiền tố không phân biệt hoa thường), ngược lại null. */
export function parseStaffPairingCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().startsWith(STAFF_PAIRING_QR_PREFIX)) {
    return null;
  }

  const candidate = trimmed.slice(STAFF_PAIRING_QR_PREFIX.length);
  if (!STAFF_UUID_PATTERN.test(candidate)) {
    return null;
  }

  return candidate.toLowerCase();
}
