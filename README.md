# Lịch Âm Dương – Lịch Vạn Niên  
# Solar–Lunar Calendar – Perpetual Calendar

<p align="center">
  <img src="icons/preview-512.png" alt="App icon" width="120" style="border-radius:28px"/>
</p>

---

## Tiếng Việt

### Giới thiệu

**Lịch Âm Dương – Lịch Vạn Niên** là ứng dụng web lịch âm dương dành cho người Việt, được xây dựng theo phong cách **Material Design 3** của Google. Ứng dụng có thể cài đặt như một Progressive Web App (PWA) và hoạt động hoàn toàn ngoại tuyến sau lần đầu tải về.

### Tính năng

| Tính năng | Mô tả |
|-----------|-------|
| **Lịch âm dương** | Quy đổi chính xác giữa dương lịch (Gregorian) và âm lịch Việt Nam, hỗ trợ tháng nhuận |
| **Can Chi** | Hiển thị can chi của năm, tháng và ngày (Giáp Tý, Ất Sửu, …) kèm con giáp |
| **24 Tiết khí** | Xác định tiết khí trong ngày (Xuân phân, Thanh minh, Cốc vũ, …) |
| **Giờ Hoàng đạo** | 12 khung giờ Chi trong ngày, đánh dấu rõ giờ tốt / xấu |
| **Ngày ăn chay** | Hỗ trợ lịch 2 ngày/tháng (Nhị trai) và 10 ngày/tháng (Thập trai); chấm xanh trên lịch; nhắc ngày chay tiếp theo |
| **Đếm ngược Tết** | Đếm ngược realtime đến Tết Nguyên Đán năm sau kèm tên năm Can Chi |
| **Đồng hồ realtime** | Giờ hiện tại cập nhật từng giây, tự làm mới vào nửa đêm |
| **Lịch tháng** | Lưới lịch 6 tuần, click vào ngày để xem chi tiết; hỗ trợ điều hướng tháng/năm bằng picker |
| **Tìm ngày** | Picker tháng + năm với nút nhảy về hôm nay |
| **Nhắc nhở** | Thông báo cục bộ (Local Notification) khi đến ngày ăn chay (yêu cầu cho phép) |
| **In lịch** | Bố cục in được tối ưu riêng (A4) |
| **PWA** | Cài đặt như app native, chạy offline; service worker cache toàn bộ app shell và font |

### Giao diện

- **Material Design 3** (M3) — color scheme, typography, shape, elevation, motion theo spec mới nhất của Google
- **Theme sáng / tối / hệ thống** — tự động theo hệ điều hành hoặc chọn thủ công
- **2 ngôn ngữ** — Tiếng Việt và English, chuyển đổi tức thì
- **Responsive** — tương thích điện thoại (360 px+), tablet, iPad, laptop và màn hình lớn
- **Loading skeleton** — hiệu ứng shimmer trong lúc chờ khởi động
- **Font Inter** — typeface hiện đại, đọc tốt ở mọi kích thước
- **Icon One UI 8** — favicon và app icon theo phong cách squircle của Samsung One UI 8, hỗ trợ maskable (adaptive icon Android)

### Cài đặt & sử dụng

#### Trên trình duyệt (không cần cài đặt)
Mở file `index.html` qua một web server bất kỳ, hoặc triển khai lên hosting tĩnh (Vercel, Netlify, GitHub Pages, …).

#### Chạy local
```bash
# Python 3
python3 -m http.server 8080
# Node.js
npx serve .
```
Mở `http://localhost:8080` trên trình duyệt.

#### Cài đặt như PWA
Sau khi mở trên Chrome / Edge / Safari (iOS 16.4+), nhấn nút **"Cài đặt ứng dụng"** xuất hiện trên thanh địa chỉ hoặc trong menu Settings của app. Ứng dụng sẽ hoạt động offline hoàn toàn.

### Cấu trúc thư mục

```
lich-am-duong/
├── index.html          # Shell HTML + icon SVG sprite
├── manifest.json       # PWA manifest
├── service-worker.js   # Offline-first service worker
├── css/
│   ├── tokens.css      # MD3 design tokens (màu, shape, motion)
│   ├── styles.css      # Component & layout styles
│   └── print.css       # Print stylesheet (A4)
├── js/
│   ├── lunar.js        # Engine âm lịch (Meeus, Can Chi, tiết khí, …)
│   ├── i18n.js         # Từ điển song ngữ VI / EN
│   └── app.js          # Logic ứng dụng, rendering, settings
└── icons/
    ├── favicon.svg             # Favicon SVG (vector)
    ├── favicon-16.png          # Favicon 16×16
    ├── favicon-32.png          # Favicon 32×32
    ├── apple-touch-icon-180.png
    ├── icon-48.png … icon-512.png   # PWA icons (any purpose)
    ├── icon-maskable-192.png         # Maskable (Android adaptive)
    └── icon-maskable-512.png
```

### Thông số kỹ thuật

- **Thuật toán âm lịch** — dựa trên phương pháp thiên văn của Jean Meeus (*Astronomical Algorithms*), được hiệu chỉnh theo múi giờ UTC+7 (Việt Nam)
- **Phạm vi chính xác** — năm 1900 – 2100 (đã kiểm tra với lịch vạn niên chuẩn)
- **Không phụ thuộc thư viện** — toàn bộ viết bằng Vanilla JS (ES5 tương thích), không cần build tool
- **Offline** — PWA service worker cache-first; Google Fonts được cache stale-while-revalidate

### Tác giả & bản quyền

- **Tác giả**: trongsigmaprovip  
- **Thực hiện với sự hỗ trợ của**: Claude AI (Anthropic)  
- **License**: MIT — tự do sử dụng, chỉnh sửa và phân phối, giữ nguyên ghi chú tác giả

---

## English

### Introduction

**Solar–Lunar Calendar – Perpetual Calendar** is a Vietnamese solar-lunar calendar web app built with **Material Design 3**. It can be installed as a Progressive Web App (PWA) and works fully offline after the first load.

### Features

| Feature | Description |
|---------|-------------|
| **Solar–Lunar Conversion** | Accurate bidirectional conversion between Gregorian and Vietnamese Lunar calendar, including leap months |
| **Can-Chi (Stems & Branches)** | Year, month, and day in the traditional 60-cycle system with zodiac animal |
| **24 Solar Terms** | Identifies the current solar term (Grain in Ear, Summer Solstice, etc.) for any date |
| **Auspicious Hours** | All 12 two-hour periods colour-coded auspicious / inauspicious per the day's branch |
| **Vegetarian Days** | 2-day/month (Nhi trai) or 10-day/month (Thap trai) schedules; green dot on calendar; "next veg day" reminder |
| **Tết Countdown** | Real-time countdown to the next Lunar New Year with Can-Chi year name |
| **Real-time Clock** | Live HH:MM:SS clock; auto-refreshes at midnight |
| **Monthly Calendar** | 6-week grid; click any day for full details; month/year picker |
| **Notifications** | Local browser notification on vegetarian days (permission required) |
| **Print** | Dedicated A4 print layout |
| **PWA** | Install as a native app; full offline support via service worker |

### UI & Design

- **Material Design 3** — latest Google M3 spec: color scheme, typography, shape scale, elevation, motion
- **Light / Dark / System theme** — follows OS preference or manual override
- **Bilingual** — Vietnamese and English, instant switch
- **Responsive** — phones (360 px+), tablets, iPads, laptops, wide screens
- **Loading skeleton** — shimmer effect on first paint
- **Inter font** — clean, highly legible at all sizes
- **One UI 8 icon** — squircle app icon + maskable variant for Android adaptive icons

### Installation & Usage

#### Browser (no install needed)
Open `index.html` via any static web server or deploy to Vercel, Netlify, GitHub Pages, etc.

#### Run locally
```bash
# Python 3
python3 -m http.server 8080
# Node.js
npx serve .
```
Open `http://localhost:8080`.

#### Install as PWA
After opening in Chrome / Edge / Safari (iOS 16.4+), tap **"Install app"** from the address bar prompt or the in-app Settings menu. The app works fully offline once installed.

### Project Structure

```
lich-am-duong/
├── index.html          # App shell HTML + SVG icon sprite
├── manifest.json       # PWA manifest
├── service-worker.js   # Offline-first service worker
├── css/
│   ├── tokens.css      # MD3 design tokens (colors, shapes, motion)
│   ├── styles.css      # Component & layout styles
│   └── print.css       # Print stylesheet (A4)
├── js/
│   ├── lunar.js        # Lunar engine (Meeus, Can-Chi, solar terms …)
│   ├── i18n.js         # Bilingual dictionary VI / EN
│   └── app.js          # App logic, rendering, settings persistence
└── icons/
    ├── favicon.svg             # SVG favicon
    ├── favicon-16.png          # 16×16 PNG favicon
    ├── favicon-32.png          # 32×32 PNG favicon
    ├── apple-touch-icon-180.png
    ├── icon-48.png … icon-512.png   # PWA icons (any purpose)
    ├── icon-maskable-192.png         # Maskable (Android adaptive)
    └── icon-maskable-512.png
```

### Technical Notes

- **Lunar algorithm** — Jean Meeus (*Astronomical Algorithms*) astronomical method, adjusted for UTC+7 (Vietnam)
- **Accuracy range** — 1900–2100 (verified against standard perpetual calendars)
- **Zero dependencies** — pure Vanilla JS (ES5 compatible), no build tools required
- **Offline** — PWA service worker cache-first strategy; Google Fonts cached stale-while-revalidate

### Author & License

- **Author**: trongsigmaprovip  
- **Built with the help of**: Claude AI (Anthropic)  
- **License**: MIT — free to use, modify and distribute, keep author attribution

---

*Made with ❤️ for Vietnamese culture and tradition.*
