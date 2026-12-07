# OpenSilk Benchmarks

[English](README.md) · **Tiếng Việt**

<!-- opensilk:value:start -->
> **Đừng đốt token AI để xây lại cùng một hạ tầng doanh nghiệp.**
>
> Mỗi lần vibe-code một ứng dụng doanh nghiệp, AI lại dựng lại dữ liệu gốc, luồng chứng từ, phân quyền, cấu trúc cơ sở dữ liệu và tích hợp. Nếu phần lớn nền móng đó đã có sẵn thì sao?
>
> - Bắt đầu với 90% đã hoàn tất. Xây dựng với Dual Trust.
> - AI không cần xây lại nền móng. Con người không cần trở thành chuyên gia kỹ thuật. Cả hai tập trung vào nghiệp vụ.
> - Làm chủ mã nguồn và dữ liệu.
>
> <sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo. Bằng chứng: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

### Benchmark token cho AI coding: cùng một ứng dụng doanh nghiệp, làm từ đầu và làm trên OpenSilk.

OpenSilk đặt mục tiêu: bắt đầu với 90% đã hoàn tất, coding agent chỉ bổ sung tài liệu nghiệp vụ và quy tắc riêng. Repo này tồn tại để kiểm mục tiêu đó công khai, đo thời gian, token, chi phí và bài nghiệm thu: cùng yêu cầu, cùng model, cùng bộ kiểm nghiệm thu, hai điểm xuất phát. Mọi lượt chạy đều công bố, kể cả lượt không đẹp cho chúng tôi.

**Hiện trạng: chưa công bố lượt chạy nào.** Xem [BENCHMARKS.md](BENCHMARKS.md).

## Một benchmark vận hành thế nào

| | Nhánh `baseline` | Nhánh `opensilk` |
| --- | --- | --- |
| Xuất phát | dự án trống | dự án trống + kit OpenSilk tương ứng và skill của nó |
| Prompt | `tasks/<task>/PROMPT.md` | như trên, thêm một dòng chỉ tới kit |
| Xong khi | `acceptance.mjs` qua | `acceptance.mjs` qua |
| Đo | token theo loại, thời gian, số lần gọi công cụ, số lần người can thiệp | như trên |

Cần ít nhất 5 lượt qua nghiệm thu mỗi nhánh mới được nêu mức giảm; dùng trung vị, không dùng lượt đẹp nhất. Quy tắc đầy đủ: [METHODOLOGY.md](METHODOLOGY.md).

## Giảm token Claude Code — đo được, không hứa suông

```bash
git clone https://github.com/hoanganh8389/opensilk-benchmarks.git && cd opensilk-benchmarks
npm test                                                      # công cụ và bộ nghiệm thu tự kiểm
node tools/tokens.mjs --latest ~/.claude/projects/<project>   # tổng token phiên Claude Code mới nhất của bạn
npm run report                                                # sinh lại BENCHMARKS.md từ results/
```

`tools/tokens.mjs` đọc transcript Claude Code (gồm cả subagent, mỗi phản hồi API đếm một lần) và in token đầu vào, đầu ra, ghi cache, đọc cache. Dùng riêng cũng có ích: chạy trên phiên của bạn để thấy token đi đâu.

## Đề bài

| Đề bài | Agent làm gì | Kit | Trạng thái |
| --- | --- | --- | --- |
| [crm-contacts](tasks/crm-contacts/TASK.md) | một mã cho mỗi người, gộp trùng, nhật ký tiếp xúc chỉ ghi thêm, tìm kiếm, theo hợp đồng HTTP cố định | [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | sẵn sàng, 10 phép kiểm |
| [pos-to-ledger](tasks/pos-to-ledger/TASK.md) | đơn POS ghi sổ kép cân, đúng một lần, trả hàng bằng chứng từ đảo | [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | bản nháp |

## Chạy một lượt

Từng bước: [docs/RUNNING.md](docs/RUNNING.md). Kết quả ghi vào `results/<task>/<arm>-<n>.json` ([schema](results/schema.json)).

## Thử prompt này

```text
Read README.md, METHODOLOGY.md and tasks/crm-contacts/TASK.md in opensilk-benchmarks.
Help me run one baseline and one opensilk run of crm-contacts following docs/RUNNING.md.
Do not change the task, prompt or acceptance checks. Record results with tools/tokens.mjs output only.
```

<!-- opensilk:scoreboard:start -->
## Tầm nhìn và bảng chỉ số cho ứng dụng doanh nghiệp do AI xây dựng

**Tầm nhìn:** Bất kỳ ai cũng có thể dùng AI để tự xây dựng và sở hữu phần mềm tin cậy.

**Sứ mệnh:** Dân chủ hoá quyền làm chủ công nghệ, dữ liệu và nghiệp vụ, để con người và AI xây, dùng, thay thế và nâng cấp ứng dụng độc lập như một hệ thống xuyên suốt, tin cậy, tự chủ.

**North Star:** Thời gian và chi phí để biến một ý định nghiệp vụ thành kết quả đúng, an toàn, kiểm chứng được và duy trì được, không phải số dòng code sinh ra.

| Chỉ số North Star | Mục tiêu D90 | Mục tiêu D365 |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>Đây là mục tiêu R&D, chưa phải kết quả đo; baseline đang được đo. Trạng thái sống, bằng chứng và cả 59 chỉ số: [Bảng chỉ số áp dụng OpenSilk](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.vi.md) · chiến lược: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

<!-- opensilk:ecosystem:start -->
## Hệ sinh thái OpenSilk

| Repo | Vai trò |
| --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Danh mục Agent Skills và plugin marketplace cho Claude Code |
| **opensilk-benchmarks** (repo này) | Bằng chứng: benchmark token và chi phí tái lập được |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Phân phối: tuyên bố giá trị, từ khoá, audit SEO |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Bắt đầu ở đây: skill + lõi ghim + công cụ `plan/fetch/verify` |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: bán hàng, mua hàng, kho, kế toán, khách hàng |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Phần mềm kế toán, hoặc ghi sổ mọi ứng dụng vào sổ cái thật |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: một contact_id xuyên kênh, hộp thư |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | Một tài liệu nghiệp vụ → một ứng dụng trong 10 phút |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | Một file Excel → một ứng dụng chạy được |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | Ứng dụng bạn đã làm cùng AI → bằng chứng sẵn sàng đưa vào sử dụng |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Lõi `@bizcity/*`: dữ liệu gốc, chứng từ, đồng bộ |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Lõi kế toán (Việt Nam, sổ kép) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Khung khách hàng (CRM web) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | POS bán lẻ cho chuỗi cửa hàng (P0: thiết kế, chưa có mã) |

_Bớt xây hạ tầng. Xây thêm nghiệp vụ. Làm chủ mã nguồn. Làm chủ dữ liệu._
<!-- opensilk:ecosystem:end -->

## Giấy phép

[MIT](LICENSE).

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Bắt đầu với 90% đã hoàn tất.**

Một tài liệu nghiệp vụ. Một ứng dụng. 10 phút.

Không cần xây dựng mọi thứ từ đầu. Chỉ cần tập trung vào nghiệp vụ đặc thù của bạn.

Phát triển nhanh. Tin cậy. Kết nối xuyên suốt.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk trên GitHub](https://github.com/hoanganh8389/open-silk) · [Báo lỗi](https://github.com/hoanganh8389/opensilk-benchmarks/issues) — Được xây dựng công khai bởi nhóm OpenSilk.

<sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
