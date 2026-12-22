# Thang máy – Northern Emerald

Trang **Vận hành › Sơ đồ thang máy** tách riêng từ T-EstateOne để deploy độc lập.
Chạy hoàn toàn trên trình duyệt, không cần API hay MongoDB: 5 thang (P1–P4, S1) chạy theo lịch mô phỏng như trong app.

## Chạy thử

```
npm install
npm run dev        # http://127.0.0.1:5175
```

## Build và deploy

```
npm run build      # ra thư mục dist/ (trang tĩnh)
```

Đưa nội dung `dist/` lên bất kỳ máy chủ web tĩnh nào (Nginx, IIS, Netlify, Vercel, GitHub Pages…).
Đường dẫn tài nguyên là tương đối nên đặt ở thư mục con cũng chạy.

Hoặc dùng Docker:

```
docker build -t elevator .
docker run -p 8080:80 elevator   # http://localhost:8080
```

## Mini game Tên Lửa Bắn Gà

Nút tròn hình tên lửa ở góc dưới phải (ngay trên nút đổi giao diện) mở game bắn gà dễ thương cho trẻ em, vẽ hoàn toàn bằng canvas, âm thanh tạo bằng Web Audio. Mã nằm trong `src/game/` (`RocketGame.jsx`, `engine.js`, `draw.js`, `sound.js`, `rocket-game.css`), chỉ tải khi bấm nút.

- Mỗi hệ sao có 10 đợt: đàn gà xếp lưới lượn qua lại, gà bay vào theo đường cong, gà bổ nhào, mưa thiên thạch (bắn vỡ thành mảnh nhỏ); đợt 10 là trùm gà đội vương miện. Hạ trùm thì sang hệ sao mới, trời đổi màu và khó hơn.
- Gà thả trứng, trúng trứng mất 1 mạng (trái tim) và đạn giảm 1 cấp, sau đó được bất tử vài giây.
- Vật phẩm: hộp quà đỏ/xanh lá/vàng đổi loại đạn (toả nhiều tia / tia mạnh / tia xuyên), cùng màu thì lên cấp (tối đa 10); năng lượng +1 cấp; đùi gà, gom 50 cái được 1 bom sao dọn sạch màn; đồng xu cộng điểm; quà trái tim +1 mạng.
- Bắn liên tục sẽ nóng, thanh nhiệt đầy thì phải chờ nguội.
- Điều khiển: chuột (tên lửa bay theo con trỏ ở nửa dưới màn hình), giữ chuột trái hoặc Space để bắn, chuột phải hoặc B thả bom; bàn phím mũi tên/WASD; điện thoại kéo ngón tay để lái và tự bắn, nút ✨ để thả bom. Esc hoặc nút X để đóng; nút loa để tắt/bật tiếng.
- Điểm cao nhất lưu trên trình duyệt (localStorage). Để thử nhanh có tham số ẩn `?wave=10` (vào thẳng đợt trùm) và `?sys=2` (chọn hệ sao).

## Nguồn

- `src/pages/ops/` chép nguyên từ `web/src/pages/ops/` của T-EstateOne (OpsLift.jsx, parts.jsx, icons.js và CSS).
- `src/ops/` là bản rút gọn của `web/src/ops/` (ngữ cảnh, tầng, mô phỏng thang).
- `src/data/lifts.json` lấy từ `northern-plan.json` (cao độ các tầng) và `northern-ops.json` (thang, lịch chạy).

Khi sửa trang thang máy trong T-EstateOne, chép lại các file trên để hai bản giống nhau.
