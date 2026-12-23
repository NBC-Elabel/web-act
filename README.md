# web-act

Bản công khai của trang web ACT trên GitHub Pages: https://nbc-elabel.github.io/web-act/

Kho này không chứa bài viết. `chep.mjs` chép trang từ máy chủ của ACT, `.github/workflows/dang.yml` chạy mỗi 15 phút từ 7 giờ đến 23 giờ (giờ Việt Nam). Không có gì đổi thì bỏ qua; máy chủ không trả lời thì giữ nguyên bản đang chạy.

- Cập nhật ngay: thẻ **Actions** → **Cập nhật trang web** → **Run workflow**.
- Gắn tên miền riêng: **Settings** → **Pages** → **Custom domain**, trỏ DNS về GitHub Pages, rồi đổi `goc` trong `config/web.json` của kho chính sang tên miền mới.
