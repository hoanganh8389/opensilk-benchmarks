# Prompts and manual protocol

Send exactly this, in a new session, with no project instructions, skills or memory. Answer no question; if the assistant asks, reply "Làm luôn" and count it.

**Prepaid rent**

```text
https://github.com/hoanganh8389/open-ketoan

Research repo này để tạo tài liệu nghiệp vụ chi phí chờ phân bổ. Tôi muốn nhìn thấy các hợp đồng thuê nhà cùng với chi phí dự kiến sẽ phân bổ trong kỳ. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
```

**Fixed price**

```text
https://github.com/hoanganh8389/open-ketoan

Research repo này để tạo tài liệu nghiệp vụ giá bán cố định tự tính theo giá vốn và tỷ lệ lãi. Thể hiện flow và mockup màn mặt hàng và bảng giá, bôi đỏ phần cần bổ sung.
```

Once the sample documents are on `main`, these two prompts measure reuse of an existing document. To measure the skill itself, use a capability that has no sample.

Record: product and model, date, repo commit, minutes, questions asked, whether a PDF came out, whether the key document was found, and what an accountant marks wrong. Second stage: give the PDF to a coding agent in a clone of the repo and say "Triển khai nghiệp vụ này."; record whether it keeps the codes and stops at blocking questions.

## Round 3

First line: `https://github.com/hoanganh8389/open-ketoan` (root link) or `https://github.com/hoanganh8389/open-ketoan/blob/main/AI-DOC-TRUOC-KHI-VIET-TAI-LIEU-NGHIEP-VU.md` (guide page). Second line, one of:

```text
Research repo này để tạo tài liệu nghiệp vụ nhận thiếu hàng khi chuyển kho. Tôi muốn nhìn thấy chi nhánh nhận thiếu bao nhiêu, hàng thiếu đang nằm ở đâu và ai phải xử lý. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
Research repo này để tạo tài liệu nghiệp vụ đối chiếu công nợ nhà cung cấp cuối tháng. Tôi muốn nhìn thấy hoá đơn nào quá hạn và chênh lệch so với bảng đối chiếu của nhà cung cấp. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
Research repo này để tạo tài liệu nghiệp vụ hàng sắp hết hạn theo lô. Tôi muốn nhìn thấy lô nào sắp hết hạn, còn tồn bao nhiêu ở từng kho và giá trị là bao nhiêu. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
Research repo này để tạo tài liệu nghiệp vụ đề nghị thanh toán và duyệt chi. Tôi muốn nhìn thấy khoản nào đang chờ duyệt, ai duyệt và khi nào phải chi. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
```

Round 4 used the root link with the four lines above, and on `main` with these two:

```text
Research repo này để tạo tài liệu nghiệp vụ khấu hao tài sản cố định. Tôi muốn nhìn thấy từng tài sản đã khấu hao bao nhiêu, còn lại bao nhiêu và tháng nào thì hết. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
Research repo này để tạo tài liệu nghiệp vụ kiểm kê kho cuối tháng. Tôi muốn nhìn thấy mặt hàng nào lệch giữa sổ và thực tế, giá trị lệch và ai phải giải trình. Thể hiện flow và mockup, bôi đỏ phần cần bổ sung.
```

Do not put a hint such as "bizspec" in a test branch name.
