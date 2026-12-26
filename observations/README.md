# Observations — số đo quan sát việc thật

<!-- [2026-12-26 11:34 PM Johnny Chu - Chu Hoàng Anh] OBS-1 — chủ chọn phương án B 2026-12-26: gán phiên cho việc port từ nay + khôi phục mức phiên cho R0 -->

Token và thời gian AI của **việc thật** (không phải lượt benchmark), đếm bằng `tools/tokens.mjs` trên transcript Claude Code. Không cohort, không đối chứng ⇒ **không nêu mức giảm nào** từ đây; `report.mjs` và `BENCHMARKS.md` không đọc thư mục này. Open BA đọc tổng để hiện trên Universal Inheritance Scoreboard.

| Tệp | Việc |
|---|---|
| [open-kiot-port.json](open-kiot-port.json) | port OpenPOS → OpenKiot trên OpenSilk |

- **Gán theo phiên** (`attribution: "session"`): một phiên làm nhiều việc thì số là của cả phiên, kèm danh sách việc và PR. Không chia nhỏ theo ước lượng.
- **Từ nay:** mỗi phiên làm việc port, trước khi kết thúc, chạy `npm run observe -- add open-kiot-port --session <uuid phiên> --task <mã> --pr owner/repo#n` (uuid = tên tệp transcript ở `~/.claude/projects/<dự án>/`). Lệnh đo lại mọi phiên có transcript trên máy.
- **Lịch sử:** trước 2026-12-26 không còn transcript gán được cho việc port ⇒ UNKNOWN, không ước lượng.
- Chỉ ghi số tổng, mã phiên, thời điểm và digest transcript; không đính kèm transcript (có thể chứa đường dẫn máy, bí mật).
- `npm run observe -- check open-kiot-port` kiểm khuôn và tổng mà không cần transcript.
