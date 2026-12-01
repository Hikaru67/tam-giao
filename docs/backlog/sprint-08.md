# Sprint 8 — Hỗ trợ UX admin (phát sinh từ review UX/UI 2026-12-01)

**Mục tiêu sprint:** Cung cấp số liệu tổng hợp cho trang Tổng quan và hàng chờ của web admin (FE-S7-05, FE-S7-07).

**Demo cuối sprint:** Admin thấy số hồ sơ chờ duyệt, báo cáo khẩn quá hạn, gợi ý sắp hết hạn mà không phải mở từng màn.

**Nhóm chạy song song:** (01)

---

### BE-S8-01 · Thêm endpoint số liệu tổng hợp cho admin ở từng module

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| verification, matching, safety | application, infrastructure, presentation | P1 | 1.5d | Sprint 7 | — | DONE |

**Mục tiêu:** Trang Tổng quan admin hiện không có số nào; hàng chờ eKYC không có số đếm theo trạng thái (danh sách chỉ
trả `nextCursor`, không có `total`). FE-S7-05 và FE-S7-07 cần số liệu để chuyên viên biết việc gấp.

**Phạm vi**
- Trong: mỗi module tự trả số liệu của mình (không dựng endpoint tổng hợp đọc chéo module — A3):
  - verification: `GET /admin/kyc/summary` → số hồ sơ theo trạng thái (`SUBMITTED`/`UNDER_REVIEW` gộp "chờ duyệt",
    `NEEDS_MORE_INFO`, `APPROVED`, `REJECTED`) + thời điểm nộp của hồ sơ chờ lâu nhất; permission như hàng chờ eKYC.
  - matching: `GET /admin/matches/summary` → số match theo trạng thái mở (`OFFERED`, `AWAITING_RESPONSE`, `DATING`, `MET`)
    + số gợi ý sắp hết hạn trong `OFFER_EXPIRY_REMINDER_HOURS`; permission như bảng theo dõi ghép đôi.
  - safety: `GET /admin/reports/summary` → số báo cáo `OPEN`/`IN_REVIEW`, số báo cáo khẩn đang mở, số báo cáo quá hạn
    (`due_at ≤ now`), `due_at` sớm nhất chưa đóng; permission `safety:ban`.
- Ngoài: Thống kê theo thời gian, tỷ lệ đạt chuẩn, biểu đồ.

**Tiêu chí nghiệm thu**
- [ ] AC1: Given dữ liệu mẫu nhiều trạng thái, When gọi từng endpoint, Then số đếm khớp với danh sách lọc tương ứng.
- [ ] AC2: Given vai trò không có permission của module, Then 403.
- [ ] AC3: Số "sắp hết hạn" / "quá hạn" tính theo `Clock` (A7), ngưỡng lấy từ `constants.ts`.
- [ ] AC4: Không trả PII (chỉ số đếm và mốc thời gian); không ghi audit (không đọc dữ liệu nhạy cảm).

**Test bắt buộc:** query count với repository in-memory + `FakeClock` (biên ngưỡng hết hạn / quá hạn); test tích hợp
Postgres cho từng câu đếm; test route 403 theo vai trò.

**File dự kiến:** `packages/modules/{verification,matching,safety}/src/{application/queries,infrastructure,presentation}/**`,
`packages/contracts/src/{verification/admin,matching,safety}/**` (thêm DTO summary).

**Contract / Event:** DTO mới `KycAdminSummaryDto`, `MatchAdminSummaryDto`, `ReportAdminSummaryDto` (chỉ thêm). Không có
event/migration (dùng index hiện có; thêm index mới nếu EXPLAIN cho thấy cần — ghi trong báo cáo).

**Ghi chú:** Có thể chia 3 subagent song song theo module (vùng sở hữu tách biệt).
