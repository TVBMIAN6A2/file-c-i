// NỘI DUNG ĐỀ: Đề cương Địa lí 7 - HKI (file Dia_li_7_HKI_co_dap_an.docx)
// Đáp án giữ NGUYÊN theo đáp án của Sở. Vị trí các lựa chọn sẽ được xáo trộn khi làm bài.

export type Region = "asia" | "africa" | "world";
export type Level = "Nhận biết" | "Thông hiểu" | "Vận dụng";

export interface MCQ {
  id: string;
  type: "mcq";
  level: Level;
  region: Region;
  q: string;
  /** Thứ tự gốc A, B, C, D theo đề của Sở */
  options: [string, string, string, string];
  /** Chỉ số (0-3) của đáp án đúng theo thứ tự gốc */
  answer: 0 | 1 | 2 | 3;
}

export interface TF {
  id: string;
  type: "tf";
  region: Region;
  q: string;
  answer: boolean;
}

export interface ShortQ {
  id: string;
  type: "short";
  region: Region;
  q: string;
  answer: number;
  /** Cách hiển thị đáp án đúng, ví dụ "0,17%" */
  display: string;
  unit: "%" | "lần";
}

export interface EssayQ {
  id: string;
  type: "essay";
  region: Region;
  q: string;
  maxScore: number;
  rubric: { text: string; score: number }[];
}

export type Question = MCQ | TF | ShortQ;

export const mcqList: MCQ[] = [
  // ===== I. MỨC ĐỘ NHẬN BIẾT =====
  {
    id: "m1", type: "mcq", level: "Nhận biết", region: "asia",
    q: "Châu Á là châu lục",
    options: [
      "Có diện tích nhỏ nhất thế giới.",
      "Có diện tích lớn nhất thế giới.",
      "Có diện tích nhỏ hơn châu Âu.",
      "Có diện tích tương đương châu Đại Dương.",
    ],
    answer: 1,
  },
  {
    id: "m2", type: "mcq", level: "Nhận biết", region: "asia",
    q: "Đặc điểm nổi bật của địa hình châu Á là",
    options: [
      "Chủ yếu là đồng bằng thấp.",
      "Chủ yếu là núi cao và sơn nguyên đồ sộ.",
      "Địa hình bằng phẳng, ít phân hóa.",
      "Chủ yếu là các cao nguyên thấp.",
    ],
    answer: 1,
  },
  {
    id: "m3", type: "mcq", level: "Nhận biết", region: "asia",
    q: "Dãy núi cao và đồ sộ nằm ở châu Á là",
    options: ["An-đét.", "An-pơ.", "Hi-ma-lay-a.", "At-lát."],
    answer: 2,
  },
  {
    id: "m4", type: "mcq", level: "Nhận biết", region: "africa",
    q: "Hoang mạc có diện tích lớn nhất châu Phi là",
    options: ["Gô-bi.", "Xa-ha-ra.", "A-ta-ca-ma.", "Ca-la-ha-ri."],
    answer: 1,
  },
  {
    id: "m5", type: "mcq", level: "Nhận biết", region: "africa",
    q: "Địa hình châu Phi chủ yếu là",
    options: [
      "Núi cao trẻ.",
      "Đồng bằng thấp.",
      "Sơn nguyên và bồn địa.",
      "Các đồng bằng ven biển.",
    ],
    answer: 2,
  },
  {
    id: "m6", type: "mcq", level: "Nhận biết", region: "africa",
    q: "Con sông lớn nổi tiếng của châu Phi là",
    options: ["Sông Hoàng Hà.", "Sông Mê Công.", "Sông Nin.", "Sông Trường Giang."],
    answer: 2,
  },
  {
    id: "m7", type: "mcq", level: "Nhận biết", region: "asia",
    q: "Nhận định đúng về khí hậu châu Á là",
    options: [
      "Khí hậu phân hóa đa dạng.",
      "Khí hậu nóng quanh năm trên toàn lãnh thổ.",
      "Chỉ có đới khí hậu ôn hòa.",
      "Không chịu ảnh hưởng của địa hình.",
    ],
    answer: 0,
  },
  // ===== II. MỨC ĐỘ THÔNG HIỂU =====
  {
    id: "m8", type: "mcq", level: "Thông hiểu", region: "asia",
    q: "Nguyên nhân chủ yếu làm cho khí hậu châu Á phân hóa đa dạng là",
    options: [
      "Lãnh thổ rộng lớn, trải dài trên nhiều vĩ độ và địa hình phức tạp.",
      "Lãnh thổ nhỏ hẹp, địa hình bằng phẳng.",
      "Châu Á nằm hoàn toàn trong vùng nhiệt đới.",
      "Châu Á không tiếp giáp với đại dương.",
    ],
    answer: 0,
  },
  {
    id: "m9", type: "mcq", level: "Thông hiểu", region: "asia",
    q: "Địa hình núi cao và sơn nguyên ở châu Á có tác động",
    options: [
      "Làm cho khí hậu đồng nhất trên toàn lãnh thổ.",
      "Góp phần phân hóa khí hậu theo độ cao.",
      "Làm cho lượng mưa ở mọi nơi đều tăng.",
      "Làm cho châu Á không có đồng bằng.",
    ],
    answer: 1,
  },
  {
    id: "m10", type: "mcq", level: "Thông hiểu", region: "asia",
    q: "Dân cư châu Á thường tập trung đông ở",
    options: [
      "Các vùng núi cao hiểm trở.",
      "Các vùng hoang mạc khô hạn.",
      "Đồng bằng, ven biển và khu vực có điều kiện thuận lợi.",
      "Những khu vực có khí hậu lạnh giá quanh năm.",
    ],
    answer: 2,
  },
  {
    id: "m11", type: "mcq", level: "Thông hiểu", region: "africa",
    q: "Nguyên nhân chủ yếu khiến châu Phi có khí hậu nóng là",
    options: [
      "Phần lớn lãnh thổ nằm giữa hai đường chí tuyến.",
      "Châu Phi nằm hoàn toàn ở vùng ôn đới.",
      "Châu Phi có nhiều núi cao quanh năm lạnh giá.",
      "Châu Phi nằm gần vòng cực Bắc.",
    ],
    answer: 0,
  },
  {
    id: "m12", type: "mcq", level: "Thông hiểu", region: "africa",
    q: "Châu Phi có nhiều hoang mạc rộng lớn chủ yếu do",
    options: [
      "Lượng mưa lớn quanh năm.",
      "Nhiều khu vực nằm trong đới áp cao cận chí tuyến, lượng mưa ít.",
      "Châu Phi có nhiều sông lớn.",
      "Châu Phi có khí hậu lạnh quanh năm.",
    ],
    answer: 1,
  },
  {
    id: "m13", type: "mcq", level: "Thông hiểu", region: "africa",
    q: "Sông Nin có vai trò quan trọng đối với đời sống dân cư ở khu vực khô hạn vì",
    options: [
      "Cung cấp nước cho sinh hoạt và sản xuất.",
      "Làm cho toàn bộ châu Phi có khí hậu lạnh.",
      "Tạo ra các vùng băng tuyết rộng lớn.",
      "Làm giảm hoàn toàn nguy cơ hạn hán.",
    ],
    answer: 0,
  },
  {
    id: "m14", type: "mcq", level: "Thông hiểu", region: "africa",
    q: "Sự phân hóa lượng mưa ở châu Phi có tác động trực tiếp đến",
    options: [
      "Sự phân bố các kiểu thảm thực vật.",
      "Sự thay đổi diện tích châu lục.",
      "Vị trí của các đường chí tuyến.",
      "Hướng chuyển động của Trái Đất.",
    ],
    answer: 0,
  },
  // ===== III. MỨC ĐỘ VẬN DỤNG =====
  {
    id: "m15", type: "mcq", level: "Vận dụng", region: "asia",
    q: "Một khu vực ở châu Á có mùa hạ nóng, mưa nhiều; mùa đông lạnh và ít mưa. Khu vực này phù hợp với kiểu khí hậu",
    options: ["Hoang mạc.", "Xích đạo.", "Ôn đới gió mùa.", "Địa trung hải."],
    answer: 2,
  },
  {
    id: "m16", type: "mcq", level: "Vận dụng", region: "asia",
    q: "Một quốc gia ở châu Á có nhiều núi cao, sông dốc và lượng mưa lớn. Định hướng khai thác tài nguyên phù hợp là",
    options: [
      "Phát triển thủy điện gắn với bảo vệ môi trường.",
      "Phá rừng đầu nguồn để mở rộng đất sản xuất.",
      "Xây dựng công trình chắn toàn bộ dòng chảy tự nhiên.",
      "Không khai thác nguồn năng lượng từ sông ngòi.",
    ],
    answer: 0,
  },
  {
    id: "m17", type: "mcq", level: "Vận dụng", region: "asia",
    q: "Một vùng ở châu Á thường xuyên xảy ra lũ lụt vào mùa mưa. Giải pháp phù hợp để giảm thiểu thiệt hại là",
    options: [
      "Lấn chiếm lòng sông để xây dựng nhà ở.",
      "Bảo vệ rừng đầu nguồn, xây dựng hồ điều tiết và hệ thống thoát nước.",
      "Chặt bỏ cây xanh ven sông.",
      "Tăng diện tích xây dựng trên vùng trũng.",
    ],
    answer: 1,
  },
  {
    id: "m18", type: "mcq", level: "Vận dụng", region: "africa",
    q: "Một khu vực ở châu Phi có lượng mưa rất ít, nhiệt độ cao và thực vật thưa thớt. Môi trường tự nhiên phù hợp nhất là",
    options: [
      "Môi trường xích đạo ẩm.",
      "Môi trường hoang mạc.",
      "Môi trường ôn đới.",
      "Môi trường núi cao.",
    ],
    answer: 1,
  },
  {
    id: "m19", type: "mcq", level: "Vận dụng", region: "africa",
    q: "Người dân ở một vùng khô hạn châu Phi thường xuyên thiếu nước sinh hoạt và sản xuất. Giải pháp phù hợp nhất là",
    options: [
      "Khai thác nước ngầm không giới hạn.",
      "Xây dựng công trình trữ nước và sử dụng phương pháp tưới tiết kiệm.",
      "Tăng diện tích trồng cây cần nhiều nước.",
      "Phá bỏ cây xanh để mở rộng đất canh tác.",
    ],
    answer: 1,
  },
  {
    id: "m20", type: "mcq", level: "Vận dụng", region: "africa",
    q: "Một khu vực ở châu Phi có thảm cỏ rộng, cây bụi và cây gỗ mọc xen kẽ. Môi trường tự nhiên phù hợp nhất là",
    options: [
      "Môi trường xa van.",
      "Môi trường hoang mạc.",
      "Môi trường băng tuyết.",
      "Môi trường ôn đới hải dương.",
    ],
    answer: 0,
  },
  {
    id: "m21", type: "mcq", level: "Vận dụng", region: "africa",
    q: "Một vùng ở châu Phi có nguy cơ hoang mạc hóa do hạn hán và khai thác đất quá mức. Biện pháp phù hợp là",
    options: [
      "Phá rừng để mở rộng chăn nuôi.",
      "Tăng cường trồng cây, bảo vệ đất và sử dụng nước hợp lí.",
      "Đốt thực vật tự nhiên để mở rộng đất trống.",
      "Khai thác đất liên tục, không cần phục hồi.",
    ],
    answer: 1,
  },
];

// ===== B. NHẬN ĐỊNH ĐÚNG / SAI (dựa vào Hình 1 - bản đồ mật độ dân số và đô thị lớn châu Á, 2020) =====
export const tfList: TF[] = [
  { id: "t1", type: "tf", region: "asia", q: "Khu vực phía Đông Trung Quốc có nhiều vùng mật độ dân số cao hơn khu vực phía Tây.", answer: true },
  { id: "t2", type: "tf", region: "asia", q: "Đô thị Tô-ky-ô của Nhật Bản có quy mô dân số từ 5 triệu người trở lên.", answer: true },
  { id: "t3", type: "tf", region: "asia", q: "Phần lớn lãnh thổ Mông Cổ có mật độ dân số trên 100 người/km².", answer: false },
  { id: "t4", type: "tf", region: "asia", q: "Các đô thị lớn của Ấn Độ phân bố chủ yếu ở khu vực ven biển phía Đông.", answer: false },
  { id: "t5", type: "tf", region: "asia", q: "Thượng Hải và Bắc Kinh là hai đô thị lớn của Trung Quốc được thể hiện trên bản đồ.", answer: true },
  { id: "t6", type: "tf", region: "asia", q: "Khu vực Đông Nam Á có các đô thị lớn phân bố ở cả phần đất liền và hải đảo.", answer: true },
  { id: "t7", type: "tf", region: "asia", q: "Tây Á có mật độ dân số cao đồng đều trên toàn khu vực.", answer: false },
  { id: "t8", type: "tf", region: "asia", q: "Thành phố Mum-bai nằm ở phía Tây Ấn Độ.", answer: true },
  { id: "t9", type: "tf", region: "asia", q: "Bắc Á là khu vực có nhiều đô thị quy mô trên 20 triệu người.", answer: false },
  { id: "t10", type: "tf", region: "asia", q: "Khu vực Nam Á có nhiều vùng mật độ dân số trên 250 người/km².", answer: true },
  { id: "t11", type: "tf", region: "asia", q: "Đô thị Ma-ni-la nằm trên lãnh thổ Phi-líp-pin.", answer: true },
  { id: "t12", type: "tf", region: "asia", q: "Các đô thị lớn của châu Á phân bố tập trung chủ yếu ở khu vực nội địa, xa biển.", answer: false },
];

// ===== C. TRẢ LỜI NGẮN (dựa vào bảng tỉ lệ tăng tự nhiên dân số) =====
export const popTable = {
  title: "TỈ LỆ TĂNG TỰ NHIÊN DÂN SỐ CỦA THẾ GIỚI VÀ CHÂU PHI GIAI ĐOẠN 1950 – 2020 (%)",
  header: ["Khu vực", "1950 – 1955", "1970 – 1975", "1990 – 1995", "2015 – 2020"],
  rows: [
    ["Thế giới", "1,78", "1,95", "1,51", "1,09"],
    ["Châu Phi", "2,13", "2,73", "2,62", "2,54"],
  ],
};

export const shortList: ShortQ[] = [
  { id: "s1", type: "short", region: "world", q: "Tỉ lệ tăng tự nhiên dân số thế giới năm 1970 – 1975 cao hơn năm 1950 – 1955 bao nhiêu %?", answer: 0.17, display: "0,17%", unit: "%" },
  { id: "s2", type: "short", region: "africa", q: "Tỉ lệ tăng tự nhiên dân số châu Phi năm 1970 – 1975 cao hơn năm 1950 – 1955 bao nhiêu %?", answer: 0.6, display: "0,6%", unit: "%" },
  { id: "s3", type: "short", region: "world", q: "Tỉ lệ tăng tự nhiên dân số thế giới giảm bao nhiêu % trong giai đoạn 1970 – 1975 đến 2015 – 2020?", answer: 0.86, display: "0,86%", unit: "%" },
  { id: "s4", type: "short", region: "africa", q: "Tỉ lệ tăng tự nhiên dân số châu Phi giảm bao nhiêu % trong giai đoạn 1970 – 1975 đến 2015 – 2020?", answer: 0.19, display: "0,19%", unit: "%" },
  { id: "s5", type: "short", region: "africa", q: "Tỉ lệ tăng tự nhiên dân số châu Phi năm 2015 – 2020 cao hơn thế giới bao nhiêu %?", answer: 1.45, display: "1,45%", unit: "%" },
  { id: "s6", type: "short", region: "africa", q: "Tỉ lệ tăng tự nhiên dân số châu Phi năm 1990 – 1995 gấp bao nhiêu lần thế giới? (Làm tròn đến một chữ số thập phân)", answer: 1.7, display: "1,7 lần", unit: "lần" },
  { id: "s7", type: "short", region: "world", q: "Tính mức giảm tỉ lệ tăng tự nhiên dân số thế giới từ năm 1990 – 1995 đến 2015 – 2020.", answer: 0.42, display: "0,42%", unit: "%" },
  { id: "s8", type: "short", region: "africa", q: "Tính tỉ lệ tăng tự nhiên dân số trung bình của châu Phi trong 4 giai đoạn được thể hiện trong bảng. (Làm tròn đến hai chữ số thập phân)", answer: 2.51, display: "2,51%", unit: "%" },
];

// ===== D. TỰ LUẬN (Màn BOSS) =====
export const essayList: EssayQ[] = [
  {
    id: "e1", type: "essay", region: "asia", maxScore: 1.5,
    q: "Trình bày đặc điểm địa hình chủ yếu của châu Á và phân tích ảnh hưởng của địa hình đến sự phân hóa khí hậu châu lục.",
    rubric: [
      { text: "Địa hình châu Á đa dạng, gồm núi, sơn nguyên, đồng bằng và bồn địa.", score: 0.5 },
      { text: "Núi và sơn nguyên cao, đồ sộ tập trung chủ yếu ở khu vực trung tâm; các đồng bằng rộng lớn phân bố ở ven biển và hạ lưu các sông.", score: 0.5 },
      { text: "Địa hình cao làm khí hậu phân hóa theo độ cao; các dãy núi lớn còn ảnh hưởng đến hướng gió và sự phân bố lượng mưa.", score: 0.5 },
    ],
  },
  {
    id: "e2", type: "essay", region: "asia", maxScore: 1.5,
    q: "Giải thích nguyên nhân làm cho khí hậu châu Á phân hóa đa dạng. Nêu một ảnh hưởng của sự phân hóa khí hậu đến hoạt động sản xuất hoặc đời sống dân cư.",
    rubric: [
      { text: "Châu Á có lãnh thổ rộng lớn, trải dài từ vùng cực Bắc đến gần xích đạo nên nhận lượng nhiệt và ánh sáng khác nhau.", score: 0.5 },
      { text: "Địa hình phức tạp, có nhiều núi cao, sơn nguyên; đồng thời chịu ảnh hưởng của vị trí gần biển, xa biển và các loại gió.", score: 0.5 },
      { text: "Khí hậu phân hóa tạo điều kiện phát triển nhiều loại cây trồng, vật nuôi khác nhau; tuy nhiên cũng gây khó khăn do thiên tai như bão, lũ lụt, hạn hán hoặc rét đậm.", score: 0.5 },
    ],
  },
  {
    id: "e3", type: "essay", region: "africa", maxScore: 1.5,
    q: "Phân tích nguyên nhân khiến châu Phi có khí hậu nóng và nhiều hoang mạc rộng lớn.",
    rubric: [
      { text: "Phần lớn lãnh thổ châu Phi nằm giữa hai đường chí tuyến, nhận được lượng nhiệt lớn quanh năm nên có khí hậu nóng.", score: 0.5 },
      { text: "Nhiều khu vực nằm trong đới áp cao cận chí tuyến, không khí khô, khó hình thành mưa.", score: 0.5 },
      { text: "Một số khu vực chịu ảnh hưởng của dòng biển lạnh ven bờ, làm giảm lượng mưa; kết hợp với lượng mưa ít khiến các hoang mạc có diện tích rộng lớn.", score: 0.5 },
    ],
  },
];
