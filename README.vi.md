# Open Backend Benchmarks

[English](README.md) · **Tiếng Việt**

<!-- opensilk:campaign:start -->
<p align="center"><a href="https://github.com/hoanganh8389/awesome-kill-saas"><img src="https://raw.githubusercontent.com/hoanganh8389/opensilk-growth/main/brand/kill-saas-now.vi.svg" alt="Bỏ SaaS chỉ trong 10 phút, 90% đã xong, nếu bạn muốn." width="720"></a></p>

**Bỏ SaaS chỉ trong 10 phút, 90% đã xong, nếu bạn muốn.**

**Bỏ một SaaS. Làm chủ doanh nghiệp của bạn.**

- **Sở hữu khách hàng** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Sở hữu bán hàng** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Sở hữu số liệu** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Sở hữu công nghệ** — [Open Backend](https://github.com/hoanganh8389/open-backend).

**Repo này: Chứng minh đi.**

<sub>Bỏ nghĩa là tự chọn dừng thuê bao, sau khi đã chuyển dữ liệu, sao lưu và nghiệm thu. Thấy SaaS vẫn hợp thì cứ giữ.</sub>
<!-- opensilk:campaign:end -->

<!-- opensilk:value:start -->
> **AI có trí thông minh. Silks trao cho AI kinh nghiệm.**
>
> **Agent Less. Build More.** Tại sao phải trả tiền cho AI để giải quyết lại một vấn đề đã được giải quyết?
>
> - **Less Rebuilding:** dùng lại nền tảng Open Backend.
> - **Less Rewriting:** dùng lại năng lực đã có trong Open BA.
> - **Less Rediscovery:** dùng lại tri thức nghiệp vụ qua Silk Thread.
>
> **Repo này — Less Rediscovery:** bằng chứng dùng lại tiết kiệm được gì.
>
> [Thử AgentLess Skill](https://github.com/hoanganh8389/agentless-skill#quick-start) · [Open Backend](https://github.com/hoanganh8389/open-backend) · [Open BA](https://bizcity.vn/open-library/) · [Xem benchmark](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md)
>
> **Open Backend — Nền tảng backend mã nguồn mở, tự host được, dẫn dắt bằng kinh nghiệm, cho lập trình viên và AI Agent.** Open Neuralese, chuẩn ngữ nghĩa mở giúp agent AI tìm và dùng lại tri thức, năng lực nghiệp vụ, hiện là bản nháp. Sổ đúng. Dữ liệu của mình.
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 1: mở đầu nói với anh em dev, không chú thích cạnh khẩu hiệu -->
### Benchmark token cho AI coding: cùng một ứng dụng doanh nghiệp, làm từ đầu và làm trên Open Backend.

Anh em đã nghe chúng tôi nói "bắt đầu với 90% đã hoàn tất". Repo này là chỗ anh em tự kiểm. Cùng yêu cầu, cùng model, cùng bộ kiểm nghiệm thu, khác điểm xuất phát; đo thời gian, token, chi phí và tỉ lệ qua nghiệm thu, công bố mọi lượt chạy, kể cả lượt không đẹp cho chúng tôi. Anh em chủ động với bằng chứng: bộ chạy nằm trên máy của anh em, và `tools/tokens.mjs` dùng được ngay hôm nay trên phiên Claude Code của chính mình, để thấy token đi đâu trước khi tin con số của ai.

Mọi lượt chạy được công bố ở [BENCHMARKS.md](BENCHMARKS.md).

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 2: nỗi đau + Dual Trust, bảng hai trục, trạng thái thật -->
## Nỗi đau, và vì sao cần Dual Trust

AI hiện nay có thể tạo ra một ứng dụng bán hàng rất nhanh. Nhưng ứng dụng chạy được chưa chắc đã tính đúng tồn kho, công nợ, giá vốn và lợi nhuận. Nên một benchmark chỉ đếm token sẽ thưởng nhầm chỗ: ở đây một lượt chỉ được tính khi qua bộ kiểm nghiệm thu, và đề bài kiểm đúng những thứ hai bộ chuẩn của Open Backend nói tới.

| Technical Trust — Open Backend Core | Business Trust — Business Specs + Open-Kế Toán |
| --- | --- |
| Bảo mật | Chuẩn nghiệp vụ |
| Toàn vẹn dữ liệu | Đúng số liệu tồn kho |
| Phân quyền | Đúng doanh thu, chi phí |
| An toàn giao dịch | Truy vết chứng từ |
| Khả năng nâng cấp | Đối soát sổ sách |
| Khôi phục hệ thống | Kiểm soát kế toán |
| SelfCheck & SelfFix | Căn cứ báo cáo thuế |

<!-- [2026-12-08 12:19 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — bỏ ghi chú nội bộ khỏi README (chủ 2026-12-08) -->
Mọi phép kiểm đều chạy công khai, anh em xem từng cái trên [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md). Repo này công bố các lượt chạy.

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 3: bảng thời gian đầy đủ + nhãn mục tiêu một lần; không bịa số đo -->
## Con số

**Kết quả về [BENCHMARKS.md](BENCHMARKS.md) khi các lượt chạy hoàn tất.** Một kết quả được công bố khi đề bài có ít nhất 5 lượt qua nghiệm thu mỗi nhánh. `npm test` đạt 14 / 14 bài test của công cụ và bộ nghiệm thu (2026-12-08).

Đây là các mục tiêu mà những lượt chạy sẽ kiểm: thời gian ra bản chạy được đầu tiên của luồng chính (lưu dữ liệu thật, qua bài nghiệm thu).

| Phần mềm | Làm từ đầu (ước tính) | Open Backend, không skill (mục tiêu) | Open Backend + skill (mục tiêu) |
| --- | --- | --- | --- |
| Kế toán doanh nghiệp | 4–8 tuần | 1–2 tuần | 1–3 ngày |
| Quản lý kho | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Cửa hàng cầm đồ | 3–5 tuần | khoảng 1 tuần | 1–2 ngày |
| Thời trang, quần áo | 3–6 tuần | khoảng 1 tuần | 1–2 ngày |
| CRM chăm sóc khách hàng | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Từ một file Excel | 1–2 tuần | 1–2 ngày | 1–2 giờ |
| Một tài liệu nghiệp vụ, ứng dụng đơn giản | 1–2 tuần | khoảng 1 ngày | 10 phút |

Mục tiêu cho bản chạy được đầu tiên của luồng chính, kể cả "90% đã hoàn tất". Chưa tính: đào tạo nhân viên, nhập dữ liệu ban đầu, tích hợp ngân hàng / thuế / vận chuyển, kế toán rà soát, triển khai máy chủ, các kiểm soát an toàn cần có trước khi vận hành thật. Nguồn: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#con-số-được-nói-và-cách-nói).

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

<sub>Mục tiêu D90 và D365. Trạng thái sống, bằng chứng và cả 59 chỉ số: [Bảng chỉ số áp dụng Open Backend](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.vi.md) · chiến lược: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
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
## Hệ sinh thái Open Backend

| Repo | Vai trò | Giảm việc gì |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Danh mục Agent Skills và plugin marketplace cho Claude Code | Less Rewriting |
| **opensilk-benchmarks** (repo này) | Bằng chứng: benchmark token và chi phí tái lập được | Less Rediscovery |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Phân phối: tuyên bố giá trị, từ khoá, audit SEO | Less Rewriting |
| [open-agent](https://github.com/hoanganh8389/open-agent) | Cầu nối mỏng cho agent AI: danh tính trên máy và biên nhận có chữ ký, không tài khoản, không gửi dữ liệu (thử nghiệm) | Less Rewriting |
| [awesome-ke-toan](https://github.com/hoanganh8389/awesome-ke-toan) | AI skill cho kế toán Việt Nam (trọng tâm bán lẻ), có kiểm thử và bằng chứng | — |
| [awesome-kill-saas](https://github.com/hoanganh8389/awesome-kill-saas) | Danh sách chạy được: phần mềm mã nguồn mở thay thế và công thức để tự làm chủ một quy trình SaaS | Less Rediscovery |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Bắt đầu ở đây: skill + lõi ghim + công cụ `plan/fetch/verify` | Less Rebuilding |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: bán hàng, mua hàng, kho, kế toán, khách hàng | Less Rebuilding |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Phần mềm kế toán, hoặc ghi sổ mọi ứng dụng vào sổ cái thật | Less Rediscovery |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: một contact_id xuyên kênh, hộp thư | Less Rebuilding |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | Một tài liệu nghiệp vụ → một ứng dụng trong 10 phút | Less Rebuilding |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | Một file Excel → một ứng dụng chạy được | Less Rediscovery |
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | Ảnh chụp phần mềm đang thuê → ứng dụng của bạn | Less Rebuilding |
| [html-to-anything](https://github.com/hoanganh8389/html-to-anything) | Link artifact Claude → trang web nhớ dữ liệu, gửi được bạn bè | Less Rewriting |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | Ứng dụng bạn đã làm cùng AI → bằng chứng sẵn sàng đưa vào sử dụng | Less Rebuilding |
| [agentless-skill](https://github.com/hoanganh8389/agentless-skill) | Skill ra quyết định: chọn đường đơn giản mà an toàn trước, cần mới dùng Open Backend (thử nghiệm) | — |
| [open-backend](https://github.com/hoanganh8389/open-backend) | Open Backend: backend tự host được cho lập trình viên và AI Agent, kèm business framework cho phần mềm liên thông kế toán (`@bizcity/*`) | Less Rebuilding |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Lõi kế toán (Việt Nam, sổ kép) | Less Rediscovery |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Khung khách hàng (CRM web) | Less Rediscovery |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | POS bán lẻ cho chuỗi cửa hàng (đã có khung API, máy tính giá; màn bán hàng dự kiến) | Less Rediscovery |
| [open-ba](https://github.com/hoanganh8389/open-ba) | Open BA: thư viện BA mã nguồn mở (bản đồ nghiệp vụ, playbook, tra Silk, scoreboard hằng ngày) | Less Rediscovery |
| [tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) | Website Open BA: plugin WordPress cho bizcity.vn (nhận chỉ đọc, đồng bộ có kiểm, API cho agent) | Less Rewriting |
| [opensilk-pilot](https://github.com/hoanganh8389/opensilk-pilot) | Pilot: điều chuyển hàng giữa hai cửa hàng, dựng bằng Business App Starter | Less Rebuilding |

_Càng nhiều dự án. Càng nhiều Silk. Càng nhiều kinh nghiệm để kế thừa._
<!-- opensilk:ecosystem:end -->

## Tham khảo

### Một lượt chạy vận hành thế nào

| | Nhánh `baseline` (nhóm A) | Nhánh `opensilk` (nhóm C) |
| --- | --- | --- |
| Xuất phát | dự án trống | dự án trống + kit Open Backend tương ứng và skill của nó |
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

## [Bỏ SaaS chỉ trong 10 phút](https://github.com/hoanganh8389/awesome-kill-saas)

**90% đã xong, nếu bạn muốn.**

Bỏ một SaaS. Làm chủ doanh nghiệp của bạn.

- **Sở hữu khách hàng** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Sở hữu bán hàng** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Sở hữu số liệu** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Sở hữu công nghệ** — [Open Backend](https://github.com/hoanganh8389/open-backend).

Bắt đầu với 90% đã làm sẵn. Hướng tới giảm đến 90% token AI.

Công cụ của chiến dịch: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend trên GitHub](https://github.com/hoanganh8389/open-backend) · [Báo lỗi](https://github.com/hoanganh8389/opensilk-benchmarks/issues) — Được xây dựng công khai bởi nhóm Open Backend.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
