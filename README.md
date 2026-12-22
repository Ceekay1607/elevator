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

## Nguồn

- `src/pages/ops/` chép nguyên từ `web/src/pages/ops/` của T-EstateOne (OpsLift.jsx, parts.jsx, icons.js và CSS).
- `src/ops/` là bản rút gọn của `web/src/ops/` (ngữ cảnh, tầng, mô phỏng thang).
- `src/data/lifts.json` lấy từ `northern-plan.json` (cao độ các tầng) và `northern-ops.json` (thang, lịch chạy).

Khi sửa trang thang máy trong T-EstateOne, chép lại các file trên để hai bản giống nhau.
