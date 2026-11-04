const U = (id, w) => `https://images.unsplash.com/photo-${id}?q=80&w=${w}&auto=format&fit=crop`;

export const MOVIES = [
  {
    id: 1,
    title: "Dune: Hành Tinh Cát - Phần Hai",
    genres: ["Khoa học viễn tưởng", "Hành động"],
    duration: 166,
    age: "T16",
    formats: ["2D", "IMAX"],
    rating: 8.9,
    poster: U("1534447677768-be436bb09401", 600),
    backdrop: U("1509316785289-025f5b846b35", 1920),
    yt: "Way9Dexny3w",
    status: "NOW_SHOWING",
    release: "2026-10-15",
    synopsis: "Paul Atreides hợp tác với Chani và người Fremen trong khi tìm cách trả thù những kẻ đã hủy diệt gia đình anh."
  },
  {
    id: 2,
    title: "Thám Tử Conan: Ngôi Sao 5 Cánh 1 Triệu Đô",
    genres: ["Hoạt hình", "Trinh thám"],
    duration: 110,
    age: "K",
    formats: ["2D"],
    rating: 8.2,
    poster: U("1578632767115-351597cf2477", 600),
    backdrop: U("1489599849927-2ee91cede3ba", 1920),
    yt: "kR2w5eMhK8g",
    status: "NOW_SHOWING",
    release: "2026-10-20",
    synopsis: "Cuộc đối đầu kịch tính tại Hakodate giữa siêu trộm Kaito Kid và thám tử miền Tây Hattori Heiji."
  },
  {
    id: 3,
    title: "Mai",
    genres: ["Tâm lý", "Tình cảm"],
    duration: 131,
    age: "T18",
    formats: ["2D"],
    rating: 8.4,
    poster: U("1485846234645-a62644f84728", 600),
    backdrop: U("1536440136628-849c177e76a1", 1920),
    yt: "8ZpZ2q6U04w",
    status: "NOW_SHOWING",
    release: "2026-10-24",
    synopsis: "Cuộc đời người phụ nữ tên Mai đảo lộn khi chàng trai đào hoa Dương bước vào."
  },
  {
    id: 4,
    title: "Quật Mộ Trùng Ma",
    genres: ["Kinh dị", "Bí ẩn"],
    duration: 134,
    age: "T18",
    formats: ["2D"],
    rating: 8.5,
    poster: U("1509281373149-e957c6296406", 600),
    backdrop: U("1509281373149-e957c6296406", 1920),
    yt: "E3hT_i9n_O8",
    status: "NOW_SHOWING",
    release: "2026-10-30",
    synopsis: "Bốn người khai quật một ngôi mộ bí ẩn và vô tình giải thoát một thế lực tà ác cổ xưa."
  },
  {
    id: 5,
    title: "Kung Fu Panda 4",
    genres: ["Hoạt hình", "Hài hước"],
    duration: 94,
    age: "P",
    formats: ["2D", "3D"],
    rating: 7.9,
    poster: U("1578632767115-351597cf2477", 600),
    backdrop: U("1489599849927-2ee91cede3ba", 1920),
    yt: "_inKs4eeHiI",
    status: "NOW_SHOWING",
    release: "2026-10-31",
    synopsis: "Po phải tìm người kế vị Thần Long Đại Hiệp và đối mặt với mụ phù thủy biến hình."
  },
  {
    id: 6,
    title: "Spider-Man: Beyond the Spider-Verse",
    genres: ["Hoạt hình", "Hành động"],
    duration: 140,
    age: "P",
    formats: ["2D", "3D", "IMAX"],
    rating: null,
    poster: U("1635805737707-575885ab0820", 600),
    backdrop: U("1635805737707-575885ab0820", 1920),
    yt: "cqGjhVJWtEg",
    status: "COMING_SOON",
    release: "2026-11-20",
    synopsis: "Phần tiếp theo của hành trình du hành đa vũ trụ của Người Nhện Miles Morales."
  },
  {
    id: 7,
    title: "Godzilla x Kong: Đế Chế Mới",
    genres: ["Hành động", "Khoa học viễn tưởng"],
    duration: 115,
    age: "T13",
    formats: ["2D", "3D", "IMAX"],
    rating: null,
    poster: U("1563089145-599997674d42", 600),
    backdrop: U("1563089145-599997674d42", 1920),
    yt: "lV1OOlGwExg",
    status: "COMING_SOON",
    release: "2026-11-27",
    synopsis: "Kong và Godzilla buộc phải liên thủ chống lại Skar King, mối đe dọa trỗi dậy từ lòng Trái Đất rỗng."
  },
  {
    id: 8,
    title: "Lật Mặt 7: Một Điều Ước",
    genres: ["Gia đình", "Tâm lý"],
    duration: 138,
    age: "K",
    formats: ["2D"],
    rating: null,
    poster: U("1517604931442-7e0c8ed2963c", 600),
    backdrop: U("1517604931442-7e0c8ed2963c", 1920),
    yt: "73_1biulkYk",
    status: "COMING_SOON",
    release: "2026-12-12",
    synopsis: "Người mẹ 73 tuổi gặp nạn, và năm người con phải trả lời: ai sẽ ở lại chăm mẹ?"
  }
];

export const CINEMAS = [
  { id: 1, name: "Cinem Quận 1", addr: "72 Lê Thánh Tôn, Q.1, TP.HCM" },
  { id: 2, name: "Cinem Thủ Đức", addr: "216 Võ Văn Ngân, TP. Thủ Đức" },
  { id: 3, name: "Cinem Gò Vấp", addr: "242 Nguyễn Văn Lượng, Gò Vấp" },
  { id: 4, name: "Cinem Hà Nội Center", addr: "191 Bà Triệu, Hai Bà Trưng, Hà Nội" }
];

export const ROOMS = [
  { name: "Phòng 01", type: "IMAX" },
  { name: "Phòng 02", type: "2D" },
  { name: "Phòng 03", type: "3D" }
];

export const FNB = [
  { id: 1, name: "Bắp Rang Bơ (Ngọt)", price: 55000, img: U("1578849278619-e73505e9610f", 300) },
  { id: 2, name: "Bắp Rang Bơ (Phô Mai)", price: 65000, img: U("1505686994434-e3cc5abf1330", 300) },
  { id: 3, name: "Coca-Cola Lạnh (Size L)", price: 35000, img: U("1622483767028-3f66f32aef97", 300) },
  { id: 4, name: "Combo Solo (1 Bắp Ngọt + 1 Nước)", price: 80000, img: U("1585647347384-2593bc35786b", 300) },
  { id: 5, name: "Combo Couple (1 Bắp Lớn + 2 Nước)", price: 115000, img: U("1585647347384-2593bc35786b", 300) }
];

export const OFFERS = [
  {
    big: true,
    when: "20 – 25.12.2026",
    title: "Giáng sinh ở rạp",
    desc: "Combo Couple giảm 30% cho mọi suất chiếu từ 18h. Áp dụng khi đặt vé kèm bắp nước online.",
    code: "NOEL30",
    img: U("1512389142860-9c449e58a543", 1200)
  },
  {
    when: "Thứ Sáu 27.11.2026",
    title: "Black Friday IMAX",
    desc: "Giảm 40% vé phòng IMAX Laser, áp dụng cả giờ vàng.",
    code: "BFIMAX40",
    img: U("1517604931442-7e0c8ed2963c", 800)
  },
  {
    when: "Mùng 1 – mùng 5 Tết Đinh Mùi",
    title: "Lì xì vé Tết",
    desc: "Mỗi hóa đơn từ 2 vé được lì xì voucher 50.000đ cho lần xem sau.",
    code: "TET2027",
    img: U("1546593064-053d21199be1", 800)
  },
  {
    when: "Mỗi thứ Tư",
    title: "Thứ Tư đồng giá",
    desc: "Đồng giá 60.000đ mọi suất 2D, ghế Standard.",
    code: "T4VUIVE",
    img: U("1489599849927-2ee91cede3ba", 800)
  },
  {
    when: "Thành viên Gold trở lên",
    title: "Sweetbox cho hai",
    desc: "Miễn phụ thu 35.000đ ghế Sweetbox vào cuối tuần.",
    code: "SWEET2",
    img: U("1536440136628-849c177e76a1", 800)
  }
];

export const SLIDES = [
  { kind: "Phim hot nhất tuần", movie: 1 },
  { kind: "Ưu đãi Black Friday", offer: 1 },
  { kind: "Đang chiếu", movie: 3 },
  { kind: "Sắp chiếu 20.11", movie: 6 },
  { kind: "Ưu đãi Giáng sinh", offer: 0 },
  { kind: "Đang chiếu", movie: 4 }
];

export const vnd = (n) => n.toLocaleString("vi-VN") + "đ";

export const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);

export const dayDiff = (iso) => Math.round((new Date(iso + "T00:00:00") - TODAY) / 864e5);

export const fmtDate = (d, opt) => d.toLocaleDateString("vi-VN", opt);

