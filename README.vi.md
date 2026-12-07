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
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 1: mở đầu nói với anh em dev, không chú thích cạnh khẩu hiệu -->
### Benchmark token cho AI coding: cùng một ứng dụng doanh nghiệp, làm từ đầu và làm trên OpenSilk.

Anh em đã nghe chúng tôi nói "bắt đầu với 90% đã hoàn tất". Repo này là chỗ anh em tự kiểm. Cùng yêu cầu, cùng model, cùng bộ kiểm nghiệm thu, khác điểm xuất phát; đo thời gian, token, chi phí và tỉ lệ qua nghiệm thu, công bố mọi lượt chạy, kể cả lượt không đẹp cho chúng tôi. Anh em chủ động với bằng chứng: bộ chạy nằm trên máy của anh em, và `tools/tokens.mjs` dùng được ngay hôm nay trên phiên Claude Code của chính mình, để thấy token đi đâu trước khi tin con số của ai.

**Hiện trạng: chưa công bố lượt chạy nào.** Xem [BENCHMARKS.md](BENCHMARKS.md).

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 2: nỗi đau + Dual Trust, bảng hai trục, trạng thái thật -->
## Nỗi đau, và vì sao cần Dual Trust

AI hiện nay có thể tạo ra một ứng dụng bán hàng rất nhanh. Nhưng ứng dụng chạy được chưa chắc đã tính đúng tồn kho, công nợ, giá vốn và lợi nhuận. Nên một benchmark chỉ đếm token sẽ thưởng nhầm chỗ: ở đây một lượt chỉ được tính khi qua bộ kiểm nghiệm thu, và đề bài kiểm đúng những thứ hai bộ chuẩn của OpenSilk nói tới.

| Technical Trust — OpenSilk Core | Business Trust — Business Specs + Open-Kế Toán |
| --- | --- |
| Bảo mật | Chuẩn nghiệp vụ |
| Toàn vẹn dữ liệu | Đúng số liệu tồn kho |
| Phân quyền | Đúng doanh thu, chi phí |
| An toàn giao dịch | Truy vết chứng từ |
| Khả năng nâng cấp | Đối soát sổ sách |
| Khôi phục hệ thống | Kiểm soát kế toán |
| SelfCheck & SelfFix | Căn cứ báo cáo thuế |

Trạng thái thật: niềm tin là bằng chứng, không phải huy hiệu. Trạng thái sống của từng phép kiểm lõi nằm ở [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md) (tạm, không cấp chứng nhận), và `docs/geo.json` của open-ketoan vẫn để trạng thái tin cậy `unverified`. Repo này không trao Dual Trust cho ai; nó chỉ công bố lượt chạy.

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 3: bảng thời gian đầy đủ + nhãn mục tiêu một lần; không bịa số đo -->
## Con số

**Đã đo tới nay: chưa có lượt benchmark nào.** `results/` mới chỉ có schema. Chừng nào một đề bài chưa có ít nhất 5 lượt qua nghiệm thu mỗi nhánh thì không con số nào dưới đây được trích như kết quả. Thứ chạy được hôm nay: `npm test` đạt 14 / 14 bài test của công cụ và bộ nghiệm thu (2026-12-08).

Đây là các mục tiêu mà những lượt chạy sẽ kiểm: thời gian ra bản chạy được đầu tiên của luồng chính (lưu dữ liệu thật, qua bài nghiệm thu, chưa phải bản vận hành).

| Phần mềm | Làm từ đầu (ước tính) | OpenSilk, không skill (mục tiêu) | OpenSilk + skill (mục tiêu) |
| --- | --- | --- | --- |
| Kế toán doanh nghiệp | 4–8 tuần | 1–2 tuần | 1–3 ngày |
| Quản lý kho | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Cửa hàng cầm đồ | 3–5 tuần | khoảng 1 tuần | 1–2 ngày |
| Thời trang, quần áo | 3–6 tuần | khoảng 1 tuần | 1–2 ngày |
| CRM chăm sóc khách hàng | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Từ một file Excel | 1–2 tuần | 1–2 ngày | 1–2 giờ |
| Một tài liệu nghiệp vụ, ứng dụng đơn giản | 1–2 tuần | khoảng 1 ngày | 10 phút |

Mục tiêu thiết kế và ước tính tham chiếu, chưa phải kết quả đo, không phải cam kết; "90% đã hoàn tất" cũng vậy. Kết quả thật phụ thuộc phạm vi, tài liệu nghiệp vụ và cách triển khai. Chưa tính: đào tạo nhân viên, nhập dữ liệu ban đầu, tích hợp ngân hàng / thuế / vận chuyển, kế toán rà soát, triển khai máy chủ, các kiểm soát an toàn cần có trước khi vận hành thật. Nguồn: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#con-số-được-nói-và-cách-nói).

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

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 4: ba lệnh chạy được hôm nay (đã đối chiếu package.json) -->
## Cài nhanh: giảm token Claude Code — đo được, không hứa suông

Cần Node ≥ 22.12 và git.

```bash
git clone https://github.com/hoanganh8389/opensilk-benchmarks.git && cd opensilk-benchmarks
npm test                                                      # công cụ và bộ nghiệm thu tự kiểm
node tools/tokens.mjs --latest ~/.claude/projects/<project>   # tổng token phiên Claude Code mới nhất của anh em
```

`tools/tokens.mjs` đọc transcript Claude Code (gồm cả subagent, mỗi phản hồi API đếm một lần) và in token đầu vào, đầu ra, ghi cache, đọc cache. Thay `<project>` bằng tên thư mục Claude Code dùng cho dự án của anh em. `npm run report` sinh lại [BENCHMARKS.md](BENCHMARKS.md) từ `results/`.

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 5: những gì đã có, trạng thái thật -->
## Những gì đã có

| Phần | Trạng thái | Ở đâu |
| --- | --- | --- |
| Phương pháp: nhóm chạy, điều kiện giữ cố định, thống kê (≥ 5 lượt qua mỗi nhánh, trung vị) | đã có | [METHODOLOGY.md](METHODOLOGY.md) |
| Bộ đếm token cho transcript Claude Code | đã có | [`tools/tokens.mjs`](tools/tokens.mjs) |
| Bộ sinh báo cáo (từ chối nêu mức giảm khi chưa đủ lượt) | đã có | [`tools/report.mjs`](tools/report.mjs) |
| Bộ chạy SilkBench: một nhóm của một đề bài trong thư mục mới và hồ sơ sạch, rồi nghiệm thu + biên nhận | đã có, chưa dùng cho lượt nào được công bố | [`tools/run.mjs`](tools/run.mjs), [docs/RUNNING.md](docs/RUNNING.md) |
| Bốn đề bài có bộ nghiệm thu (bảng dưới) | đã có, chưa chạy | [`tasks/`](tasks) |
| Kết quả công bố | dự kiến | [BENCHMARKS.md](BENCHMARKS.md) |

| ID | Đề bài | Agent làm gì | Kit được kiểm | Trạng thái |
| --- | --- | --- | --- | --- |
| B01 | [pos-simple](tasks/pos-simple/TASK.md) | một POS đơn giản | [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | đặc tả + nghiệm thu sẵn (14 phép kiểm), chưa chạy |
| B02 | [inventory-lot-expiry](tasks/inventory-lot-expiry/TASK.md) | tồn kho theo lô và hạn dùng | opensilk-erp-kit | đặc tả + nghiệm thu sẵn (13 phép kiểm), chưa chạy |
| B03 | [pos-to-ledger](tasks/pos-to-ledger/TASK.md) | đơn POS ghi sổ kép cân, đúng một lần, trả hàng bằng chứng từ đảo | [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | đặc tả + nghiệm thu sẵn (14 phép kiểm), chưa chạy |
| B04 | [crm-contacts](tasks/crm-contacts/TASK.md) | một mã cho mỗi người, gộp trùng, nhật ký tiếp xúc chỉ ghi thêm, tìm kiếm, theo hợp đồng HTTP cố định | [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | đặc tả + nghiệm thu sẵn, chưa chạy |

Nhóm chạy: A `baseline` (stack thông dụng, không OpenSilk), B `opensilk-core` (chỉ lõi), C `opensilk` (lõi + kit + skill), D `discovery` (không nêu framework). Chi tiết: [METHODOLOGY › SilkBench](METHODOLOGY.md#silkbench-2026-12-05).

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 6: skill kèm "dùng khi" + ví dụ -->
## Skill, và khi nào dùng

| Skill | Dùng khi… | Thử |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | anh em muốn dùng chính các skill mà nhóm `opensilk` cài, trong dự án của mình | `npx skills add hoanganh8389/opensilk-skills --skill opensilk-start` |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) · [kế toán](https://github.com/hoanganh8389/opensilk-accounting-kit) · [ERP](https://github.com/hoanganh8389/opensilk-erp-kit) | anh em muốn tự chạy lại một lượt nhóm C bằng tay | `node ../opensilk-crm-kit/tools/opensilk.mjs install-skill --project .` (xem [RUNNING](docs/RUNNING.md)) |
| [Clone Everything](https://github.com/hoanganh8389/clone-everything) | anh em có một trang tài liệu nghiệp vụ và muốn ra một app đơn giản | `npx skills add hoanganh8389/clone-everything` |
| [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) | quy trình đang nằm trong một file Excel | `npx skills add hoanganh8389/excel-to-anything` |
| [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) | anh em chỉ có ảnh chụp phần mềm đang dùng | `npx skills add hoanganh8389/screenshot-to-anything` |

Thử prompt này để chạy benchmark cùng agent:

```text
Read README.md, METHODOLOGY.md and tasks/crm-contacts/TASK.md in opensilk-benchmarks.
Help me run one baseline and one opensilk run of crm-contacts following docs/RUNNING.md.
Do not change the task, prompt or acceptance checks. Record results with tools/tokens.mjs output only.
```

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
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | Ảnh chụp phần mềm đang thuê → ứng dụng của bạn |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | Ứng dụng bạn đã làm cùng AI → bằng chứng sẵn sàng đưa vào sử dụng |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Lõi `@bizcity/*`: dữ liệu gốc, chứng từ, đồng bộ |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Lõi kế toán (Việt Nam, sổ kép) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Khung khách hàng (CRM web) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | POS bán lẻ cho chuỗi cửa hàng (đã có khung API, máy tính giá; màn bán hàng dự kiến) |

_Bớt xây hạ tầng. Xây thêm nghiệp vụ. Làm chủ mã nguồn. Làm chủ dữ liệu._
<!-- opensilk:ecosystem:end -->

## Tham khảo

### Một lượt chạy vận hành thế nào

| | Nhánh `baseline` (nhóm A) | Nhánh `opensilk` (nhóm C) |
| --- | --- | --- |
| Xuất phát | dự án trống | dự án trống + kit OpenSilk tương ứng và skill của nó |
| Prompt | `tasks/<task>/PROMPT.md` | như trên, thêm một dòng chỉ tới kit |
| Xong khi | `acceptance.mjs` qua | `acceptance.mjs` qua |
| Đo | token theo loại, thời gian, số lần gọi công cụ, số lần người can thiệp | như trên |

Cần ít nhất 5 lượt qua nghiệm thu mỗi nhánh mới được nêu mức giảm; dùng trung vị, không dùng lượt đẹp nhất. Quy tắc đầy đủ: [METHODOLOGY.md](METHODOLOGY.md).

### Chạy một lượt

Từng bước, tự động hoặc bằng tay: [docs/RUNNING.md](docs/RUNNING.md). Bộ chạy ghi `results/<task>/<profile>/<arm>-<run>.json` ([schema](results/schema.json)). Nó chạy agent với `bypassPermissions`, nên hãy dùng máy ảo, container hoặc user Windows dùng một lần.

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
