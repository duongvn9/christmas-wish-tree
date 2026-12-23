# Kinh nghiệm cho Claude: web quà tặng / lời chúc bằng Next.js + three.js

Chép file này sang repo mới và nhắc tới nó trong `CLAUDE.md` hoặc `AGENTS.md`. Rút ra từ một web thật: mỗi người có một cây thông 3D, bạn bè mở link và treo lời chúc lên cây (Next.js 16.5 App Router, React 19.3, three.js 0.187, Postgres, Vercel).

Phần 1–7 là điều đã đo, đã chạy thử hoặc đang dùng trong dự án đó. Phần 8 là điều **chưa** kiểm chứng, đừng coi là sự thật.

## 1. Đo trước, sửa sau

- Tìm đúng thứ đang nghẽn. Ở dự án này luồng chính chỉ tốn ~13 ms/khung, JavaScript ~1,7 ms, nhưng web vẫn 15 fps. Nghẽn nằm ở GPU, không phải React.
- Cách tìm nhanh nhất: tắt từng thứ bằng CSS hoặc chặn hẳn một phần (ví dụ cho `getContext('webgl2')` trả `null`), rồi so fps. Một dòng `filter: none` đã chỉ ra thủ phạm.
- Mỗi phép đo dùng một trình duyệt mới, đóng các tab 3D khác, đo xen kẽ cũ/mới ít nhất hai vòng. Các lượt đo đầu từng sai vì trang cũ vẫn render ngầm.
- Laptop chạy pin và máy cloud không GPU cho số tuyệt đối sai. Chỉ tin chênh lệch giữa hai bản đo cùng điều kiện.
- Kịch bản đo cũng có lỗi. Thấy số vô lý (màn chờ hiện *sau* khi trang đã xong) thì nghi kịch bản trước.

## 2. `filter: drop-shadow` trên vật chuyển động là bẫy lớn nhất

Mỗi phần tử có `filter` đang di chuyển sẽ bị làm mờ lại ở mọi khung hình.

| Laptop, GPU tích hợp, chạy pin | Có `drop-shadow` từng món | Bóng vẽ sẵn (bản thử, vẽ cả món thành ảnh tĩnh) |
| --- | --- | --- |
| 60 món | 40–42 fps | 60 fps |
| 150 món | 15–17 fps | 60 fps |

Cách đang dùng: tạo trước ảnh bóng cho mỗi loại món, đặt làm `background` của chính thẻ `<img>`, dùng `padding` + `margin` âm để có chỗ cho bóng mà bố cục không đổi. Bản này mới đo trên máy không GPU, đã tắt WebGL, 150 món: 25–37 fps lên 49–54 fps.

- **Xem file ảnh có hoạt ảnh không trước khi biến nó thành ảnh tĩnh**: `grep -lE '<animate|@keyframes' *.svg`. Ở đây cả 43 SVG đều động (chuông lắc, nến cháy). Vẽ cả món vào canvas cho fps đẹp nhưng làm chúng đứng hình. Lỗi này chỉ lộ ra khi so ảnh trước/sau.
- Bóng của hình động: lấy trung bình nhiều thời điểm trong chu kỳ, không chụp một khung.
- Dự án mới: vẽ bóng thẳng vào ảnh gốc ngay từ đầu, hoặc đưa món trang trí vào cảnh three.js.

Đã thử và **không** nhanh hơn: chuyển vị trí từ React state sang ref + `transform` + `will-change` (15 so với 18 fps); viết lại vòng lặp sinh 90.000 hạt lá (24 so với 32 ms).

## 3. Chuyển trang mượt (App Router)

- Trang động không có `loading.js` thì bấm link xong màn hình đứng yên cho tới khi máy chủ trả lời (đo được 140–295 ms, có lần 2,6 s). Có `loading.js` thì màn chờ được tải trước và hiện ngay.
- **Cái giá:** React giữ màn chờ tối thiểu khoảng 300 ms. Khi máy chủ nhanh, nội dung đến muộn hơn một chút: với độ trễ giả lập 250 ms, trang mới hiện sau khoảng 280–590 ms nếu không có màn chờ, 370–730 ms nếu có (một lần 930 ms). Với độ trễ 1,5 s thì không chậm thêm.
- `loading.js` ở `/t/[id]` bọc cả các trang con. Trang con có giao diện khác thì cần `loading.js` riêng.
- Màn chờ phải mang cùng class mà CSS toàn cục dựa vào. Ví dụ `body:has(.wizard)` ẩn nút nhạc: thiếu class thì nút nháy lên rồi mất.
- Mờ chuyển cảnh: `<ViewTransition enter="page" exit="page" default="none">` của React, không cần thư viện hay cờ cấu hình. Đặt ở **từng trang và từng `loading.js`**, không đặt ở layout. Thêm `::view-transition { pointer-events: none }` và tắt khi `prefers-reduced-motion`.
- Nút Back/Forward của trình duyệt không có hiệu ứng. React cố ý bỏ qua.
- `prefetch={false}` cho nhóm link trỏ về cùng một trang chỉ khác query. Màn chờ của trang đó vẫn hiện ngay nếu có một link khác đã tải trước.

### Tác dụng phụ của `loading.js` phải kiểm tra

- `notFound()` trả mã 200 kèm `noindex` thay vì 404. Ném `notFound()` trong `generateMetadata` cũng không lấy lại được 404 (đã thử).
- `redirect()` khi mở thẳng link chạy ở trình duyệt thay vì trả 307.
- Thẻ `<title>` bị chuyển ra ngoài `<head>` với bot không có trong danh sách của Next. Web sống nhờ chia sẻ link nên đặt `htmlLimitedBots: /.*/` trong `next.config` để luôn gửi metadata trong `<head>`. Kiểm tra bằng `curl -A 'BotLa/1.0'`.

## 4. three.js

- `await import()` nối đuôi nhau làm cây hiện chậm. Gộp vào `Promise.all`, kể cả addon và file model. Mạng giả lập trễ 200 ms: cây thông từ ~3,9–4,5 s xuống ~3,5–3,9 s; người tuyết (nặng ở model) không khác.
- Nếu có bước trước khi cần 3D (nhập tên, viết thư), tải trước bằng `requestIdleCallback`. Safari có thể không có hàm này, cần `setTimeout` thay thế.
- Dừng `setAnimationLoop` bằng `IntersectionObserver` khi canvas ra khỏi màn hình (đã kiểm tra: số lệnh vẽ về 0).
- Tính chuyển động theo đồng hồ thì chạy lại không bị nhảy. Mô phỏng vật lý (con lắc) phải bỏ qua khoảng dừng dài, nếu không sẽ bị "đá" mạnh.
- `renderer.dispose()` không giải phóng geometry, material, texture. Phải tự duyệt và dispose khi gỡ component.
- Không có WebGL thì vẫn phải hiện lời chúc.
- Hàng chục nghìn hạt: dùng `Points` với `alphaTest` để khỏi sắp xếp hạt trong suốt.

## 5. Nhạc nền

- Trình duyệt chặn tự phát. Bắt đầu ở lần chạm đầu tiên, nhớ lựa chọn tắt trong `localStorage`, dùng `preload="none"`.
- Tắt nhạc khi rời màn hình **ngay từ bản đầu**: `visibilitychange` + `pagehide`, phát tiếp khi quay lại nếu trước đó đang phát. Tự dừng thì không ghi vào lựa chọn của người dùng.
- Cho nút bám theo sự kiện `playing`/`pause` của thẻ `<audio>`, đừng tự đoán trạng thái. Nhờ vậy khi `play()` bị từ chối nút vẫn đúng.
- Đặt trình phát ở layout gốc để nhạc không ngắt khi chuyển trang.

## 6. Dữ liệu và riêng tư

- Không gửi nội dung thư riêng tư xuống trình duyệt rồi mới ẩn. Lọc ở máy chủ.
- Đặt máy chủ hàm cùng vùng với database, gộp truy vấn bằng `Promise.all`, dùng `cache()` để metadata và trang chung một truy vấn.
- File trong `public/` không có hash: đặt `Cache-Control` có `stale-while-revalidate`.

## 7. Quy trình kiểm tra đã bắt được lỗi thật

1. Dựng bản gốc và bản mới chạy song song hai cổng, dùng chung một Postgres tạm với dữ liệu giả (5, 60, 150 lời chúc). Tự ký cookie phiên để khỏi cần đăng nhập Google.
2. So ảnh chụp, so toạ độ từng phần tử, và so vùng bấm (`elementFromPoint` theo lưới).
3. Giả lập độ trễ mạng 250 ms **và** 1,5 s. Máy cục bộ quá nhanh nên không thấy vấn đề chuyển trang.
4. Chạy hết luồng: tạo, sửa, gửi lời chúc, đăng xuất, vào trang cấm, link không tồn tại, nút Back.
5. Tự nhìn ảnh chụp màn chờ. Lỗi icon lệch chỗ không làm kiểm thử nào đỏ.
6. Nhánh `main` tự deploy thì làm trên nhánh riêng.
7. Đọc `node_modules/next/dist/docs/` trước khi viết. Next.js đổi API nhanh hơn trí nhớ của mô hình.

## 8. Suy đoán, chưa kiểm chứng

- Điện thoại thật và Safari/iOS: chưa chạy thử. Trên iOS nhạc có thể không tự phát lại khi quay lại, khi đó người dùng bấm nút.
- fps của bản cuối (bóng vẽ sẵn + SVG vẫn động) trên GPU thật: chưa đo. Bảng ở mục 2 đo với bản thử vẽ cả món thành ảnh tĩnh.
- Lần chờ 2,6 s có thể do hàm hoặc database vừa "ngủ dậy".
- Bot của Zalo có đọc được tiêu đề nằm ngoài `<head>` hay không: chưa rõ, nên chọn cách an toàn.
- Cache Components: `<Activity>` giữ trang cũ ẩn trong DOM, nên luật kiểu `body:has(.wizard)` có thể vẫn khớp với trang đã rời. Chưa bật, cần thử trước.
- Bóng `drop-shadow` lớn trên cả canvas 3D cũng bị tính lại mỗi khung. Chưa đo riêng; có thể là chỗ tối ưu tiếp theo.
