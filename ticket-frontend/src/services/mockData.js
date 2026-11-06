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
  {
    id: 1,
    name: "Cinem Cineplex",
    addr: "72 Lê Thánh Tôn, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    phone: "1900-CINEM",
    hours: "08:00 - 24:00"
  }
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

// ---- UC09 Verified Reviews Mock Data ----
export const MOCK_MOVIE_REVIEWS = {
  1: [
    {
      id: 101,
      movieId: 1,
      userId: 4,
      userName: "Phan Hữu Danh",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Trải nghiệm IMAX Laser đỉnh cao thực sự! Phần âm thanh của Hans Zimmer rung chuyển cả phòng chiếu, hình ảnh đại cảnh sa mạc Arrakis quá hoành tráng. Xứng đáng là siêu phẩm sci-fi thế kỷ.",
      isVerifiedBuyer: true,
      sentimentScore: 0.95,
      createdAt: "2026-11-05T14:30:00Z"
    },
    {
      id: 102,
      movieId: 1,
      userId: 5,
      userName: "Nguyễn Thị Mai",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Diễn xuất của Timothée Chalamet và Zendaya quá đỉnh, chemistry bùng nổ. Nhịp phim dồn dập hơn hẳn phần 1, trường đoạn cưỡi sâu cát mãn nhãn 10/10!",
      isVerifiedBuyer: true,
      sentimentScore: 0.92,
      createdAt: "2026-11-05T16:15:00Z"
    },
    {
      id: 103,
      movieId: 1,
      userId: 6,
      userName: "Trần Bảo Anh",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Phim quá hay, xem 166 phút mà cảm giác trôi qua như 30 phút. Rạp Cinem điều hòa mát mẻ, âm thanh vòm Dolby Atmos cực nét.",
      isVerifiedBuyer: true,
      sentimentScore: 0.88,
      createdAt: "2026-11-05T18:00:00Z"
    },
    {
      id: 104,
      movieId: 1,
      userId: 3,
      userName: "Lê Hoàng Nam",
      userAvatar: null,
      ratingStars: 4,
      reviewText: "Hình ảnh và âm thanh 10/10 không có điểm gì để chê. Trừ 1 sao vì cái kết hơi gấp gáp đối với những ai chưa từng đọc qua nguyên tác tiểu thuyết.",
      isVerifiedBuyer: true,
      sentimentScore: 0.75,
      createdAt: "2026-11-05T19:45:00Z"
    },
    {
      id: 105,
      movieId: 1,
      userId: 8,
      userName: "Đặng Minh Triết",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Must-watch trên màn hình IMAX! Xem lại lần 2 vẫn sởn gai ốc ở phân cảnh đại chiến cuối phim. Bắp phô mai tại rạp cũng rất giòn ngon.",
      isVerifiedBuyer: true,
      sentimentScore: 0.96,
      createdAt: "2026-11-05T21:10:00Z"
    }
  ],
  2: [
    {
      id: 201,
      movieId: 2,
      userId: 10,
      userName: "Lê Thu Trang",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Màn kết hợp giữa Kaito Kid và Heiji đỉnh nóc kịch trần! Pha hành động kiếm đạo ở Hakodate vẽ siêu mượt, plot twist thân thế Kid cuối phim làm cả rạp ồ lên.",
      isVerifiedBuyer: true,
      sentimentScore: 0.94,
      createdAt: "2026-11-05T13:20:00Z"
    },
    {
      id: 202,
      movieId: 2,
      userId: 9,
      userName: "Hoàng Gia Bảo",
      userAvatar: null,
      ratingStars: 4,
      reviewText: "Yếu tố phá án hơi ít hơn các phần movie trước nhưng bù lại hành động mãn nhãn và nhạc phim của Aiko siêu bắt tai. Rất đáng tiền vé!",
      isVerifiedBuyer: true,
      sentimentScore: 0.81,
      createdAt: "2026-11-05T15:40:00Z"
    },
    {
      id: 203,
      movieId: 2,
      userId: 7,
      userName: "Võ Quốc Huy",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Fan Conan 15 năm không hề thất vọng. Rạp Cinem soát vé QR rất nhanh gọn, không phải xếp hàng chờ đợi.",
      isVerifiedBuyer: true,
      sentimentScore: 0.9,
      createdAt: "2026-11-05T17:15:00Z"
    },
    {
      id: 204,
      movieId: 2,
      userId: 4,
      userName: "Phan Hữu Danh",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Phim giải trí cực đã cho fan anime trinh thám. Cảnh rượt đuổi máy bay trực thăng và khinh khí cầu căng như dây đàn!",
      isVerifiedBuyer: true,
      sentimentScore: 0.89,
      createdAt: "2026-11-05T20:30:00Z"
    }
  ],
  3: [
    {
      id: 301,
      movieId: 3,
      userId: 5,
      userName: "Nguyễn Thị Mai",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Phương Anh Đào diễn xuất thần, ánh mắt chất chứa bao nhiêu nỗi đau và uất ức. Phim chạm đến góc khuất sâu sắc của người phụ nữ, rạp ai cũng sụt sùi.",
      isVerifiedBuyer: true,
      sentimentScore: 0.92,
      createdAt: "2026-11-05T11:00:00Z"
    },
    {
      id: 302,
      movieId: 3,
      userId: 6,
      userName: "Trần Bảo Anh",
      userAvatar: null,
      ratingStars: 4,
      reviewText: "Hình ảnh và góc quay chung cư cổ kính chỉn chu vượt bậc của đạo diễn Trấn Thành. Ca khúc của Phan Mạnh Quỳnh cất lên đúng đoạn cao trào rất thấm.",
      isVerifiedBuyer: true,
      sentimentScore: 0.83,
      createdAt: "2026-11-05T14:10:00Z"
    },
    {
      id: 303,
      movieId: 3,
      userId: 10,
      userName: "Lê Thu Trang",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Câu thoại 'Cảm ơn vì đã không đợi' làm mình day dứt mãi. Một bộ phim lắng đọng về tình yêu, số phận và sự hi sinh.",
      isVerifiedBuyer: true,
      sentimentScore: 0.9,
      createdAt: "2026-11-05T16:50:00Z"
    },
    {
      id: 304,
      movieId: 3,
      userId: 8,
      userName: "Đặng Minh Triết",
      userAvatar: null,
      ratingStars: 3,
      reviewText: "Nửa đầu phim duyên dáng và hài hước vừa vặn, nửa sau cảm giác hơi bi kịch hóa quá đà. Dù vậy diễn xuất của dàn diễn viên chính phụ đều rất tròn vai.",
      isVerifiedBuyer: true,
      sentimentScore: 0.6,
      createdAt: "2026-11-05T19:20:00Z"
    },
    {
      id: 305,
      movieId: 3,
      userId: 7,
      userName: "Võ Quốc Huy",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Ghế ngồi phòng chiếu êm, âm thanh ấm rõ lời thoại. Một tác phẩm đáng xem cùng người thương.",
      isVerifiedBuyer: true,
      sentimentScore: 0.87,
      createdAt: "2026-11-05T21:30:00Z"
    }
  ],
  4: [
    {
      id: 401,
      movieId: 4,
      userId: 7,
      userName: "Võ Quốc Huy",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Không khí kinh dị tâm linh phương Đông ngột ngạt và lôi cuốn đến nghẹt thở! Kim Go Eun lên đồng đỉnh thực sự, Lee Do Hyun ngầu đét với các hình xăm kinh chú.",
      isVerifiedBuyer: true,
      sentimentScore: 0.95,
      createdAt: "2026-11-05T10:15:00Z"
    },
    {
      id: 402,
      movieId: 4,
      userId: 4,
      userName: "Phan Hữu Danh",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Âm thanh tiếng trống và tụng kinh dồn dập rợn tóc gáy trên hệ thống loa vòm của Cinem. Cốt truyện phong thủy lồng ghép lịch sử rất sâu sắc.",
      isVerifiedBuyer: true,
      sentimentScore: 0.91,
      createdAt: "2026-11-05T13:40:00Z"
    },
    {
      id: 403,
      movieId: 4,
      userId: 8,
      userName: "Đặng Minh Triết",
      userAvatar: null,
      ratingStars: 4,
      reviewText: "Nửa đầu 10/10 thuần kinh dị phong thủy, nửa sau chuyển hướng quái vật hơi đột ngột nhưng kỹ xảo và bầu không khí vẫn xử lý rất chắc tay.",
      isVerifiedBuyer: true,
      sentimentScore: 0.8,
      createdAt: "2026-11-05T17:05:00Z"
    },
    {
      id: 404,
      movieId: 4,
      userId: 6,
      userName: "Trần Bảo Anh",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Phim xuất sắc nhất thể loại kinh dị bí ẩn đầu năm nay. Ghế Sweetbox ngồi êm ru, coi phim rùng rợn ôm người yêu bao đã!",
      isVerifiedBuyer: true,
      sentimentScore: 0.93,
      createdAt: "2026-11-05T20:45:00Z"
    }
  ],
  5: [
    {
      id: 501,
      movieId: 5,
      userId: 9,
      userName: "Hoàng Gia Bảo",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Bé nhà mình thích mê! Gấu Po vẫn giữ phong độ hài hước, tạo hình mụ phù thủy biến hình Tắc Kè Hoa rất ấn tượng.",
      isVerifiedBuyer: true,
      sentimentScore: 0.9,
      createdAt: "2026-11-05T09:30:00Z"
    },
    {
      id: 502,
      movieId: 5,
      userId: 5,
      userName: "Nguyễn Thị Mai",
      userAvatar: null,
      ratingStars: 4,
      reviewText: "Phim hoạt hình giải trí cuối tuần nhẹ nhàng cho cả gia đình. Bắp nước combo ngọt ngon lành, rạp sạch đẹp.",
      isVerifiedBuyer: true,
      sentimentScore: 0.82,
      createdAt: "2026-11-05T14:00:00Z"
    },
    {
      id: 503,
      movieId: 5,
      userId: 10,
      userName: "Lê Thu Trang",
      userAvatar: null,
      ratingStars: 5,
      reviewText: "Kỹ xảo DreamWorks chưa bao giờ làm thất vọng, màn chiến đấu võ thuật kung fu uyển chuyển và mãn nhãn!",
      isVerifiedBuyer: true,
      sentimentScore: 0.92,
      createdAt: "2026-11-05T18:25:00Z"
    }
  ]
};

export function getMockReviewsResponse(movieId, page = 1, limit = 10) {
  const reviews = MOCK_MOVIE_REVIEWS[movieId] || [];
  const total = reviews.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const items = reviews.slice(start, start + limit);

  const starDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  reviews.forEach((r) => {
    if (starDistribution[r.ratingStars] !== undefined) {
      starDistribution[r.ratingStars]++;
    }
    sum += r.ratingStars;
  });
  const averageRating = total > 0 ? Number((sum / total).toFixed(1)) : 0;

  return {
    summary: {
      averageRating,
      totalReviews: total,
      starDistribution
    },
    reviews: {
      items,
      page,
      limit,
      totalItems: total,
      totalPages
    }
  };
}
