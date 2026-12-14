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
