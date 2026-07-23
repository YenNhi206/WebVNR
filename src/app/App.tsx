import { useState, useEffect, useMemo, useRef } from "react";
import type { ComponentType, CSSProperties } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { X, ChevronLeft, ChevronRight, ChevronDown, Play, Pause, Menu, Percent, Clock, Trophy, Mountain, Users, Code2 } from "lucide-react";
import VN_GEO from "./data/vietnam-provinces.geo.json";

// Real administrative boundaries for all 63 provinces/cities (pre-2025 merger),
// simplified from the Free-GIS-Data dataset — see ATTRIBUTIONS.md.
// Each feature's properties carry { id, name, cx, cy } (cx/cy = polygon centroid).
interface GeoProps { id: string; name: string; cx: number; cy: number }

const PROVINCE_META: Record<string, GeoProps> = Object.fromEntries(
  (VN_GEO as { features: { properties: GeoProps }[] }).features.map((f) => [f.properties.id, f.properties])
);

// ── Province Data ─────────────────────────────────────────────────────────────

interface PartyCell {
  district: string;
  location: string;
  date: string;
  founders: string[];
  members: string;
  keyEvent: string;
}

interface Province {
  id: string;
  name: string;
  month: string;
  order: number;
  year: number; // year the first chi bộ/Đảng bộ was founded — drives the era color
  lon: number;
  lat: number;
  image: string;
  cell: PartyCell;
  story: { opening: string; bullets: string[] };
}

// Founding wave (1929–1930, around the Party's own founding) renders red;
// everything organized later renders gold.
const ERA_COLORS = {
  early: { solid: "#C41E3A", mid: "rgba(196,30,58,0.62)", low: "rgba(196,30,58,0.35)", glow: "rgba(196,30,58,0.18)" },
  later: { solid: "#C9A84C", mid: "rgba(201,168,76,0.62)", low: "rgba(201,168,76,0.35)", glow: "rgba(201,168,76,0.18)" },
} as const;
function eraColors(year: number) {
  return year <= 1930 ? ERA_COLORS.early : ERA_COLORS.later;
}

const PROVINCES: Province[] = [
  {
    id: "ha-noi", name: "Hà Nội", month: "Tháng 3, 1930", order: 17, year: 1930,
    lon: 105.85, lat: 21.03,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSesuJu63OPB9ySgkh__hQ5uWSFqI6p2xk4oD8Ik-U7Zg&s=10",
    cell: {
      district: "Huyện Gia Lâm",
      location: "Nhà máy Xe lửa Gia Lâm",
      date: "Tháng 3 năm 1930",
      founders: ["Nguyễn Văn Cừ", "Hoàng Văn Thụ", "Nguyễn Phong Sắc"],
      members: "7 đảng viên đầu tiên",
      keyEvent: "Đình công Nhà máy xe lửa Gia Lâm (5/1930) — hơn 200 công nhân bãi công 3 ngày",
    },
    story: {
      opening: "Thủ đô ngàn năm văn hiến — trái tim đập của phong trào cách mạng.",
      bullets: [
        "Báo Búa Liềm truyền tay trong các xưởng thợ, dưới lớp than và dầu máy",
        "Tháng 5/1930: 200 công nhân đình công 3 ngày, buộc chủ Pháp nhượng bộ",
        "Cuối 1930: hơn 30 đảng viên, chi bộ lan ra nhà máy điện Yên Phụ",
      ],
    },
  },
  {
    id: "quang-ninh", name: "Quảng Ninh", month: "23/2/1930", order: 16, year: 1930,
    lon: 107.21, lat: 21.06,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTDtjHVfYcBNI6aD5wNJ1vgvGaVAyKu-hJ-Rjv9HdKP8A&s=10",
    cell: {
      district: "Vùng mỏ Đông Triều",
      location: "Mỏ than Mạo Khê",
      date: "23 tháng 2 năm 1930",
      founders: ["Đặng Châu Tuệ", "Nguyễn Văn Cừ"],
      members: "5 đảng viên đầu tiên",
      keyEvent: "Nguyễn Văn Cừ trực tiếp gây dựng cơ sở trong công nhân mỏ — chi bộ vùng mỏ đầu tiên của Đảng",
    },
    story: {
      opening: "Vùng than đen Đông Bắc — ngọn lửa cách mạng bén trong lòng đất mỏ.",
      bullets: [
        "20 ngày sau khi Đảng ra đời, Nguyễn Văn Cừ về Mạo Khê gây dựng cơ sở trong thợ mỏ",
        "23/2/1930: 5 đảng viên họp tại xóm thợ nam mỏ, bầu Đặng Châu Tuệ làm Bí thư",
        "Chi bộ Mạo Khê trở thành hạt nhân lan tỏa phong trào công nhân toàn vùng mỏ Quảng Ninh",
      ],
    },
  },
  {
    id: "hung-yen", name: "Hưng Yên", month: "Cuối 1929", order: 20, year: 1929,
    lon: 106.06, lat: 20.82,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQvyKbKrdQMmHoZmBlFQpRqO0KAMvD3mSnFaYzCmAM4Qw&s=10",
    cell: {
      district: "Huyện Khoái Châu",
      location: "Làng Sài Thị",
      date: "Cuối tháng 12 năm 1929",
      founders: ["Đào Văn Đoán", "Trịnh Đình Ấn", "Nguyễn Ngọc Cửu"],
      members: "7 đảng viên đầu tiên",
      keyEvent: "Chi bộ Thanh niên Cách mạng Sài Thị chuyển thành chi bộ Đông Dương Cộng sản Đảng — chi bộ cộng sản đầu tiên của tỉnh",
    },
    story: {
      opening: "Đất Bãi Sậy quật cường — nơi phong trào yêu nước nối tiếp qua nhiều thế hệ.",
      bullets: [
        "7 đồng chí ở Sài Thị, Thuần Lễ, Đại Quan họp bí mật cuối tháng 12/1929",
        "Đào Văn Đoán được bầu làm Bí thư chi bộ Sài Thị đầu tiên của tỉnh",
        "Từ hạt nhân Sài Thị, cơ sở Đảng lan ra khắp huyện Khoái Châu đầu năm 1930",
      ],
    },
  },
  {
    id: "hai-phong", name: "Hải Phòng", month: "Tháng 4, 1930", order: 19, year: 1930,
    lon: 106.68, lat: 20.87,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS-jZp8ZfeC0BWUFNtG_cRbCKhhDUSy-LBFe_HAk155Nw&s=10",
    cell: {
      district: "Quận Ngô Quyền",
      location: "Nhà máy Xi măng Hải Phòng",
      date: "Tháng 4 năm 1930",
      founders: ["Lương Khánh Thiện", "Trần Quốc Bình"],
      members: "5 đảng viên đầu tiên",
      keyEvent: "600 công nhân Xi măng bãi công 5 ngày (5/1930) — chủ Pháp phải tăng lương",
    },
    story: {
      opening: "Cảng biển nhộn nhịp — nơi tư tưởng cách mạng theo chuyến tàu cập bến.",
      bullets: [
        "Tài liệu từ Hồng Kông về đất liền qua cảng nhờ các thủy thủ yêu nước",
        "Lương Khánh Thiện — về sau Bí thư Thành ủy — là người sáng lập chủ chốt",
        "Cuộc bãi công 5 ngày của 600 công nhân xi măng là một trong những đình công lớn nhất miền Bắc",
      ],
    },
  },
  {
    id: "thanh-hoa", name: "Thanh Hóa", month: "Tháng 7, 1930", order: 26, year: 1930,
    lon: 105.78, lat: 19.81,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQd7Zd6VN3DmK_IfhV4pBXkxoXzxkOKEHTDjfJZXBcbAQ&s=10",
    cell: {
      district: "Huyện Thọ Xuân",
      location: "Làng Xuân Lập, tổng Thọ Diên",
      date: "Tháng 7 năm 1930",
      founders: ["Lê Thế Long", "Ngô Đức Mậu"],
      members: "3 đảng viên ban đầu",
      keyEvent: "Chi bộ Thọ Xuân là hạt nhân để Đảng lan ra 6 huyện ven sông Mã cuối năm 1930",
    },
    story: {
      opening: "Cửa ngõ nối Bắc - Trung — dòng cách mạng tuôn về phương Nam.",
      bullets: [
        "3 đảng viên họp bí mật trong đêm, tuyên truyền qua các buổi đọc sách dân dã",
        "Cuối 1930: Đảng có cơ sở ở Đông Sơn, Nông Cống, Thiệu Hóa, Hoằng Hóa",
        "Thanh Hóa là cầu nối chuyển tài liệu, người giữa phong trào Bắc và Trung",
      ],
    },
  },
  {
    id: "nghe-an", name: "Nghệ An", month: "Tháng 3, 1930", order: 27, year: 1930,
    lon: 104.92, lat: 19.23,
    image: "https://booking.muongthanh.com/images/news/2025/09/original/dia-diem-du-lich-nghe-an_1758075946.jpg",
    cell: {
      district: "Huyện Nam Đàn",
      location: "Làng Kim Liên, quê Chủ tịch Hồ Chí Minh",
      date: "Tháng 3 năm 1930",
      founders: ["Nguyễn Phong Sắc", "Lê Mao", "Nguyễn Lợi"],
      members: "9 đảng viên — đông nhất các chi bộ đầu tiên",
      keyEvent: "12/9/1930: 8.000 nông dân Hưng Nguyên tuần hành, bị máy bay Pháp ném bom — 217 người hy sinh",
    },
    story: {
      opening: "Quê hương Bác Hồ — cái nôi của phong trào Xô viết Nghệ-Tĩnh.",
      bullets: [
        "Ủy viên TW Nguyễn Phong Sắc trực tiếp về xây dựng cơ sở, bí danh \"Thịnh\"",
        "1/5/1930: hàng nghìn công nhân Diêm Bến Thủy mít tinh ngày Quốc tế Lao động",
        "12/9/1930 trở thành Ngày truyền thống Xô viết Nghệ-Tĩnh — mốc son lịch sử",
      ],
    },
  },
  {
    id: "ha-tinh", name: "Hà Tĩnh", month: "Tháng 4, 1930", order: 28, year: 1930,
    lon: 105.68, lat: 18.35,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR5yqhEiwDB242KzRAXK65fkbjZKKEkdpIfL128ErLSKQ&s=10",
    cell: {
      district: "Huyện Can Lộc",
      location: "Trường Tiểu học Pháp - Việt Can Lộc",
      date: "Tháng 4 năm 1930",
      founders: ["Trần Hữu Thiều", "Nguyễn Châu", "Phan Thúc Định"],
      members: "5 đảng viên, phần lớn giáo viên",
      keyEvent: "9/1930: nhân dân Can Lộc lập chính quyền Xô viết — lần đầu tiên trong lịch sử Việt Nam",
    },
    story: {
      opening: "Cùng Nghệ An dựng ngọn lửa Xô viết — biểu tượng ý chí quật cường.",
      bullets: [
        "Trần Hữu Thiều bí mật vận động nông dân lập Nông hội Đỏ từng thôn làng",
        "Tháng 9/1930: Can Lộc lập Xô viết xã, tự quản thuế, đất đai, trật tự",
        "Pháp đàn áp bằng lính lê-dương; phong trào để lại bài học lịch sử bất hủ",
      ],
    },
  },
  {
    id: "hue", name: "Huế — Thừa Thiên", month: "Tháng 4, 1930", order: 31, year: 1930,
    lon: 107.59, lat: 16.46,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTJ3-QwR08C0wrPS7BvOtBI3LYXU8q1NbgelUiSsx1wIQ&s=10",
    cell: {
      district: "Thành phố Huế",
      location: "Trường Quốc Học Huế & Nhà máy Điện",
      date: "Tháng 4 năm 1930",
      founders: ["Nguyễn Chí Diểu", "Bùi San", "Lê Viết Lượng"],
      members: "6 đảng viên — học sinh và thợ điện",
      keyEvent: "5/1930: học sinh Quốc Học bãi khóa, treo băng đỏ từ cổng trường ra phố Lê Lợi",
    },
    story: {
      opening: "Kinh đô xưa — văn hóa nghìn năm gặp khát vọng tự do thế hệ mới.",
      bullets: [
        "Nguyễn Chí Diểu — Bí thư đầu tiên, nhà giáo trẻ — bị Pháp tra tấn đến chết",
        "Truyền đơn in tay phát bí mật ở chợ Đông Ba, bến đò Thừa Phủ trong bóng đêm",
        "Học sinh bãi khóa nhiều ngày, biến trường thành trung tâm tuyên truyền cách mạng",
      ],
    },
  },
  {
    id: "quang-nam", name: "Quảng Nam", month: "28/3/1930", order: 33, year: 1930,
    lon: 108.12, lat: 15.57,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQgKIh58P7n_6c6txl-Tiv3wxogopr-fYDJdkyAiYpaXw&s=10",
    cell: {
      district: "Huyện Điện Bàn",
      location: "Làng Bảo An, tổng Đa Hòa",
      date: "28 tháng 3 năm 1930",
      founders: ["Phan Văn Định", "Đỗ Quang", "Nguyễn Thái"],
      members: "7 đảng viên — nông dân và thợ dệt",
      keyEvent: "Chi bộ Bảo An ra đời 25 ngày sau khi Đảng thành lập — chi bộ nông thôn đầu tiên miền Trung",
    },
    story: {
      opening: "Đất không chịu khuất — Quảng Nam kiêu hùng, bất khuất từ ngàn đời.",
      bullets: [
        "Phan Văn Định dùng nghề thuốc nam đi vận động dân mà không bị nghi ngờ",
        "Cuối 1930: hơn 20 chi bộ trải khắp Điện Bàn, Duy Xuyên, Đại Lộc",
        "Quảng Nam trở thành tỉnh có phong trào cách mạng mạnh nhất miền Trung",
      ],
    },
  },
  {
    id: "quang-ngai", name: "Quảng Ngãi", month: "Tháng 3, 1930", order: 34, year: 1930,
    lon: 108.65, lat: 14.99,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSy6klBz9vvwyhd1N0HH4-cEnOZfinscwsfcIG_Y21VHw&s=10 ",
    cell: {
      district: "Tỉnh Quảng Ngãi",
      location: "Làng Tân Hội",
      date: "Tháng 3 năm 1930",
      founders: ["Nguyễn Nghiêm"],
      members: "Bí thư đầu tiên: Nguyễn Nghiêm",
      keyEvent: "Nguyễn Nghiêm triệu tập đại biểu các phủ huyện về Tân Hội, chính thức lập Đảng bộ tỉnh",
    },
    story: {
      opening: "Núi Ấn sông Trà — đất học, đất cách mạng miền Trung.",
      bullets: [
        "Sau khi bắt liên lạc với Xứ ủy Trung Kỳ, Nguyễn Nghiêm về quê gây dựng tổ chức",
        "Tháng 3/1930: đại biểu các phủ huyện họp tại Tân Hội, chính thức lập Đảng bộ tỉnh",
        "Nguyễn Nghiêm trở thành Bí thư đầu tiên của Đảng bộ tỉnh Quảng Ngãi",
      ],
    },
  },
  {
    id: "binh-dinh", name: "Bình Định", month: "Cuối tháng 3, 1930", order: 36, year: 1930,
    lon: 108.92, lat: 14.17,
    image: "https://www.icisequynhon.com/wp-content/uploads/2020/05/ICISE.jpg",
    cell: {
      district: "Thành phố Quy Nhơn",
      location: "Nhà máy Đèn Quy Nhơn",
      date: "Cuối tháng 3 năm 1930",
      founders: ["Lê Xuân Trữ"],
      members: "Bí thư đầu tiên: Lê Xuân Trữ",
      keyEvent: "Chi bộ Nhà máy Đèn Quy Nhơn — chi bộ Đảng Cộng sản đầu tiên của tỉnh Bình Định",
    },
    story: {
      opening: "Đất võ trời văn — tinh thần thượng võ hòa quyện ý chí cách mạng.",
      bullets: [
        "Cuối tháng 3/1930, chi bộ ra đời ngay trong công nhân Nhà máy Đèn Quy Nhơn",
        "Lê Xuân Trữ được bầu làm Bí thư chi bộ đầu tiên của tỉnh",
        "Từ Quy Nhơn, cơ sở Đảng lan về An Nhơn, Phù Cát, Hoài Ân trong năm 1930",
      ],
    },
  },
  {
    id: "sai-gon", name: "Sài Gòn — Gia Định", month: "Tháng 3, 1930", order: 49, year: 1930,
    lon: 106.66, lat: 10.78,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQyssg1sscn_wp1zfACm9CACzLIYrkBNYsICJIaMJoJ7A&s=10",
    cell: {
      district: "Khu Ba Son — bến Nhà Rồng",
      location: "Xưởng Ba Son (đóng và sửa tàu biển)",
      date: "Tháng 3 năm 1930",
      founders: ["Ngô Gia Tự", "Trần Văn Giàu", "Lê Hồng Phong"],
      members: "8 đảng viên — công nhân đóng tàu",
      keyEvent: "1/5/1930: hàng chục nghìn công nhân biểu tình, treo cờ đỏ búa liềm khắp Sài Gòn - Chợ Lớn",
    },
    story: {
      opening: "Hòn ngọc Viễn Đông rực lửa — phương Nam thức dậy trong đêm dài thuộc địa.",
      bullets: [
        "Ngô Gia Tự — Ủy viên TW phụ trách Nam Kỳ — trực tiếp chỉ đạo xây dựng tổ chức",
        "Biểu tình 1/5/1930: hàng chục nghìn người — sự kiện chấn động toàn Nam Kỳ",
        "Cuối 1930: hơn 30 chi bộ ở các nhà máy, trường học — đầu não cách mạng miền Nam",
      ],
    },
  },
  {
    id: "long-an", name: "Long An", month: "6/3/1930", order: 50, year: 1930,
    lon: 106.17, lat: 10.73,
    image: "https://image.plo.vn/Uploaded/2026/yqxwpmrnw/2025_05_27/tinh-long-an-48-1424.jpg",
    cell: {
      district: "Làng Đức Hòa (tỉnh Chợ Lớn xưa)",
      location: "Nhà Hương bộ Nguyễn Văn Thỏ",
      date: "6 tháng 3 năm 1930",
      founders: ["Võ Văn Tần"],
      members: "Chi bộ đầu tiên của tỉnh Chợ Lớn",
      keyEvent: "Võ Văn Tần triệu tập họp bí mật lập chi bộ Đảng làng Đức Hòa — nền móng phong trào cách mạng Long An",
    },
    story: {
      opening: "Vùng đất giáp ranh Sài Gòn — nơi Võ Văn Tần gieo hạt cách mạng đầu tiên.",
      bullets: [
        "6/3/1930: Võ Văn Tần họp bí mật tại nhà Hương bộ Nguyễn Văn Thỏ, lập chi bộ Đức Hòa",
        "Đây là chi bộ Đảng đầu tiên của tỉnh Chợ Lớn (nay thuộc Long An)",
        "Đức Hòa về sau trở thành một trong những căn cứ cách mạng vững chắc nhất Nam Kỳ",
      ],
    },
  },
  {
    id: "my-tho", name: "Tiền Giang", month: "Tháng 4, 1930", order: 54, year: 1930,
    lon: 106.35, lat: 10.45,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_65ardwUmsCHkeqWSuNen0RGEevfgaeOHGDzT7FfOIQ&s=10",
    cell: {
      district: "Huyện Châu Thành",
      location: "Làng Thạnh Phú, huyện Châu Thành",
      date: "Tháng 4 năm 1930",
      founders: ["Nguyễn Văn Tiếp", "Lê Văn Phẩm"],
      members: "5 đảng viên — tá điền và tiểu thương",
      keyEvent: "10/1930: bãi công của 3.000 thợ gặt lúa — chủ điền phải tăng công từ 1 hào lên 1 hào 5",
    },
    story: {
      opening: "Đồng bằng sông nước phương Nam — cách mạng len lỏi từng làng quê.",
      bullets: [
        "Họp bí mật ban đêm trong vườn cây ăn trái ven sông Tiền",
        "Tháng 10/1930: 3.000 thợ gặt bãi công thắng lợi — cú đấm đầu tiên ở Mekong Delta",
        "Tỉnh Nam Bộ ngoài Sài Gòn đầu tiên có tổ chức Đảng bài bản và liên tục",
      ],
    },
  },
  {
    id: "dong-thap", name: "Đồng Tháp — Sa Đéc", month: "Cuối 1929", order: 52, year: 1929,
    lon: 105.60, lat: 10.57,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSKW5xSYtKnEv-_aGuDSXlF5mdlQCFoUwMMYGxUUzFEXA&s=10",
    cell: {
      district: "Thị xã Sa Đéc",
      location: "Vườn nhà ông Đặng Văn Thân",
      date: "Cuối tháng 11 năm 1929",
      founders: ["Đặng Văn Thân", "Nguyễn Duy Hanh"],
      members: "7 hội viên chuyển thành đảng viên, Bí thư: Nguyễn Duy Hanh",
      keyEvent: "Lưu Kim Phong kết nạp 7 hội viên Thanh niên vào Đảng, lập Chi bộ An Nam Cộng sản Đảng Sa Đéc — tiền thân Đảng bộ Đồng Tháp",
    },
    story: {
      opening: "Bên dòng Sa Giang hiền hòa — hạt giống cách mạng nảy mầm sớm nhất Nam Kỳ.",
      bullets: [
        "Cuối tháng 11/1929, cuộc họp bí mật trong vườn nhà ông Đặng Văn Thân kết nạp 7 hội viên",
        "Nguyễn Duy Hanh làm Bí thư Chi bộ An Nam Cộng sản Đảng đầu tiên của Sa Đéc",
        "Chi bộ hợp nhất vào Đảng Cộng sản Việt Nam đầu năm 1930, trở thành nền móng Đảng bộ Đồng Tháp",
      ],
    },
  },
  {
    id: "an-giang", name: "An Giang", month: "Tháng 4, 1930", order: 53, year: 1930,
    lon: 105.18, lat: 10.51,
    image: "https://media-cdn-v2.laodong.vn/storage/newsportal/2024/9/24/1398782/Hoi-Thi-Anh-Dep-Than-01.jpg",
    cell: {
      district: "Huyện Chợ Mới",
      location: "Làng Long Điền",
      date: "Tháng 4 năm 1930",
      founders: ["Lưu Kim Phong", "Bùi Trung Phẩm", "Đoàn Thanh Thủy"],
      members: "3 đảng viên đầu tiên",
      keyEvent: "Chi bộ Long Điền — chi bộ Đảng Cộng sản đầu tiên của vùng Long Xuyên, Châu Đốc (nay An Giang)",
    },
    story: {
      opening: "Miền biên viễn sông nước — nơi cách mạng vượt sông Tiền, sông Hậu.",
      bullets: [
        "Đầu tháng 4/1930, 3 đảng viên họp bí mật tại Long Điền, huyện Chợ Mới",
        "Lưu Kim Phong — người từng gây dựng cơ sở ở Sa Đéc — tiếp tục vun đắp tổ chức tại đây",
        "Từ Long Điền, cơ sở Đảng lan rộng khắp vùng Long Xuyên - Châu Đốc trong năm 1930",
      ],
    },
  },
  {
    id: "vinh-long", name: "Vĩnh Long", month: "Tháng 3, 1930", order: 57, year: 1930,
    lon: 105.99, lat: 10.10,
    image: "https://mediacdn.vinhlong.dcs.vn/media/2025/06/19/6853d52c413552648aaa114d_anh1_637540615279965735.jpg",
    cell: {
      district: "Ngã Tư Long Hồ",
      location: "Chi bộ Ngã Tư Long Hồ",
      date: "Tháng 3 năm 1930",
      founders: ["Châu Văn Liêm", "Nguyễn Văn Thiệt"],
      members: "Bí thư đầu tiên: Nguyễn Văn Thiệt",
      keyEvent: "Châu Văn Liêm về Vĩnh Long chuyển chi bộ An Nam Cộng sản Đảng thành chi bộ Đảng Cộng sản Việt Nam",
    },
    story: {
      opening: "Đất học Long Hồ — nơi Châu Văn Liêm thắp lại ngọn lửa vừa hợp nhất.",
      bullets: [
        "Tháng 3/1930, Châu Văn Liêm được cử về Vĩnh Long chuyển đổi tổ chức",
        "Chi bộ An Nam Cộng sản Đảng Ngã Tư Long Hồ chính thức thành chi bộ Đảng Cộng sản Việt Nam",
        "Nguyễn Văn Thiệt làm Bí thư — nền móng đầu tiên của Đảng bộ tỉnh Vĩnh Long",
      ],
    },
  },
  {
    id: "can-tho", name: "Cần Thơ", month: "10/11/1929", order: 56, year: 1929,
    lon: 105.53, lat: 10.11,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdL9lKiwQauDdroaew34lhJ0jdkRr8r3tMK0meG_mQ7g&s=10 ",
    cell: {
      district: "Cần Thơ",
      location: "Cơ quan Đặc ủy An Nam Cộng sản Đảng Hậu Giang",
      date: "Đêm 10 tháng 11 năm 1929",
      founders: ["Hà Huy Giáp"],
      members: "Bí thư đầu tiên: Hà Huy Giáp",
      keyEvent: "Chi bộ An Nam Cộng sản Đảng Cờ Đỏ ra đời trong đêm — tiền thân của Đảng bộ Cần Thơ",
    },
    story: {
      opening: "Tây Đô sông nước — chi bộ ra đời trong một đêm bí mật, trước cả ngày hợp nhất Đảng.",
      bullets: [
        "Đêm 10/11/1929, chi bộ An Nam Cộng sản Đảng Cờ Đỏ bí mật thành lập tại Cần Thơ",
        "Hà Huy Giáp — người sau này giữ nhiều trọng trách của Đảng — làm Bí thư đầu tiên",
        "Đầu năm 1930, chi bộ hợp nhất vào Đảng Cộng sản Việt Nam, trở thành gốc rễ phong trào Hậu Giang",
      ],
    },
  },
  {
    id: "ben-tre", name: "Bến Tre", month: "Tháng 4, 1930", order: 55, year: 1930,
    lon: 106.47, lat: 10.12,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS1_2g0q0dmTPFm0FCy1M8y7qHg3_ca8esrceQaKgGJ2g&s=10 ",
    cell: {
      district: "Huyện Ba Tri",
      location: "Xã Tân Xuân",
      date: "Tháng 4 năm 1930",
      founders: ["Trần Văn An"],
      members: "11 đảng viên đầu tiên",
      keyEvent: "Chi bộ Tân Xuân — chi bộ Đảng Cộng sản đầu tiên của tỉnh Bến Tre, do Trần Văn An làm Bí thư",
    },
    story: {
      opening: "Xứ dừa ba dải cù lao — nơi 11 đảng viên đầu tiên nhóm lửa giữa vườn dừa.",
      bullets: [
        "Tháng 4/1930, 11 đồng chí họp bí mật tại xã Tân Xuân, huyện Ba Tri",
        "Trần Văn An được bầu làm Bí thư chi bộ đầu tiên của tỉnh Bến Tre",
        "Từ Tân Xuân, phong trào Nông hội Đỏ lan khắp các cù lao Bảo, Minh, An Hóa",
      ],
    },
  },
  {
    id: "bac-giang", name: "Bắc Giang", month: "Tháng 8, 1929", order: 12, year: 1929,
    lon: 106.479, lat: 21.359,
    image: "https://cdnmedia.baotintuc.vn/Upload/3qVxwVtNEPp6Wp9kkF77g/files/2023/06/27/tay-yen-tu-270623.jpg",
    cell: {
      district: "Phối hợp Bắc Ninh - Bắc Giang",
      location: "Núi Hồng Vân (núi Lim), Tiên Du",
      date: "4 tháng 8 năm 1929",
      founders: ["Ngô Gia Tự"],
      members: "20 hội viên Thanh niên chuyển Đảng",
      keyEvent: "Đảng bộ Đông Dương Cộng sản Đảng Bắc Ninh - Bắc Giang ra đời — chi bộ chung đầu tiên của hai tỉnh",
    },
    story: {
      opening: "Miền trung du Kinh Bắc — nơi Ngô Gia Tự trực tiếp gieo những hạt giống đầu tiên.",
      bullets: [
        "Đầu tháng 7/1929, Ngô Gia Tự cử người lập chi bộ nhỏ chung cho Bắc Ninh và Bắc Giang",
        "4/8/1929: hơn 20 hội viên Thanh niên họp tại núi Lim, chuyển thành Đông Dương Cộng sản Đảng",
        "Hai tỉnh sinh hoạt chung một Đảng bộ suốt nhiều năm trước khi tách riêng",
      ],
    },
  },
  {
    id: "bac-kan", name: "Bắc Kạn", month: "22/9/1943", order: 5, year: 1943,
    lon: 105.825, lat: 22.264,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRXHCru7X0isxLJDP8Bsl3bOkEHikNBNcsUFvPMbnLiQm1lrW_O95FditM&s=10 ",
    cell: {
      district: "Châu Ngân Sơn",
      location: "Bản Duồm, xã Thượng Ân",
      date: "22 tháng 9 năm 1943",
      founders: ["Dương Mạc Hiếu"],
      members: "3 đảng viên — Chi bộ Chí Kiên",
      keyEvent: "Chi bộ Chí Kiên ra đời theo chủ trương \"Nam tiến\" của Võ Nguyên Giáp — chi bộ Đảng đầu tiên của Bắc Kạn",
    },
    story: {
      opening: "Miền núi đá Ngân Sơn — 13 năm sau ngày Đảng ra đời, ngọn lửa mới tới được nơi đây.",
      bullets: [
        "Thực hiện chủ trương \"Nam tiến\" của đồng chí Văn (Võ Nguyên Giáp), cán bộ về mở đường liên lạc Cao Bằng - Bắc Kạn",
        "22/9/1943: 3 đảng viên họp tại bản Duồm, lập Chi bộ Chí Kiên, bầu Dương Mạc Hiếu làm Bí thư",
        "Chi bộ mở đường liên lạc từ Cao Bằng qua Ngân Sơn, Chợ Rã tiến về miền xuôi, chuẩn bị cho Tổng khởi nghĩa 1945",
      ],
    },
  },

  {
    id: "bac-ninh", name: "Bắc Ninh", month: "4/8/1929", order: 15, year: 1929,
    lon: 106.108, lat: 21.108,
    image: "https://vcdn1-dulich.vnecdn.net/2022/05/12/hoi-lim-bac-ninh-2332-1652337260.jpg?w=0&h=0&q=100&dpr=2&fit=crop&s=CzXGXM5fDsN6xq8fy8De5Q",
    cell: {
      district: "Huyện Tiên Du",
      location: "Núi Hồng Vân (núi Lim)",
      date: "4 tháng 8 năm 1929",
      founders: ["Ngô Gia Tự"],
      members: "Hơn 20 hội viên Thanh niên",
      keyEvent: "Đảng bộ Đông Dương Cộng sản Đảng Bắc Ninh - Bắc Giang thành lập tại núi Lim",
    },
    story: {
      opening: "Đất quan họ ngàn năm văn hiến — nơi tổ chức Thanh niên chuyển mình thành chi bộ Cộng sản.",
      bullets: [
        "Ngô Gia Tự trực tiếp vận động hội viên Việt Nam Cách mạng Thanh niên chuyển hướng",
        "4/8/1929: hội nghị núi Lim, huyện Tiên Du, lập Đảng bộ Bắc Ninh - Bắc Giang",
        "Sau khi Đảng Cộng sản Việt Nam thống nhất (2/1930), Đảng bộ đổi tên theo tổ chức mới",
      ],
    },
  },
  {
    id: "cao-bang", name: "Cao Bằng", month: "1/4/1930", order: 2, year: 1930,
    lon: 106.087, lat: 22.745,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9_oMJ93HvwTnHLNi8UiVzumCJtbdVU5zCARLTjWlhXg&s=10",
    cell: {
      district: "Huyện Hòa An",
      location: "Khe suối Nặm Lìn, thôn Hào Lịch, xã Hoàng Tung",
      date: "1 tháng 4 năm 1930",
      founders: ["Hoàng Văn Nọn", "Lê Đoàn Chu", "Nông Văn Đô"],
      members: "3 đảng viên đầu tiên",
      keyEvent: "Chi bộ Nặm Lìn — chi bộ Đảng Cộng sản đầu tiên của Cao Bằng, do Hoàng Văn Nọn làm Bí thư",
    },
    story: {
      opening: "Miền biên cương địa đầu Tổ quốc — nơi dòng suối Nặm Lìn chứng kiến buổi lễ kết nạp bí mật.",
      bullets: [
        "Hoàng Văn Nọn từ chi bộ hải ngoại Long Châu (Trung Quốc) trở về gây dựng cơ sở",
        "1/4/1930: kết nạp Lê Đoàn Chu và Nông Văn Đô, lập chi bộ bên khe suối Nặm Lìn",
        "Chỉ trong năm 1930, cơ sở Đảng lan thêm tới Xuân Phách, mỏ thiếc Tĩnh Túc",
      ],
    },
  },
  {
    id: "lai-chau", name: "Lai Châu", month: "10/10/1949", order: 4, year: 1949,
    lon: 103.184, lat: 22.318,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-zG4ag87Izc3YYJwjVZHlMBcZaX0mGThYZOE-bGUdvQ&s=10",
    cell: {
      district: "Tỉnh Lai Châu",
      location: "Ban Cán sự Đảng Lai Châu",
      date: "10 tháng 10 năm 1949",
      founders: ["Nguyễn Bá Lạc (Trần Quốc Mạnh)"],
      members: "Ban Cán sự Đảng đầu tiên",
      keyEvent: "Nghị quyết Liên khu ủy 10 thành lập Ban Cán sự Lai Châu — mốc muộn nhất giữa núi rừng Tây Bắc",
    },
    story: {
      opening: "Miền Tây Bắc xa xôi — gần 20 năm sau ngày Đảng ra đời, tổ chức mới đặt chân tới.",
      bullets: [
        "Chiến tranh chống Pháp đã bước sang năm thứ tư khi Lai Châu mới có tổ chức Đảng đầu tiên",
        "10/10/1949: Liên khu ủy 10 ra nghị quyết thành lập Ban Cán sự Đảng Lai Châu",
        "Từ đây, phong trào cách mạng mới thực sự bén rễ trong đồng bào các dân tộc Tây Bắc",
      ],
    },
  },
  {
    id: "lang-son", name: "Lạng Sơn", month: "Giữa 1933", order: 7, year: 1933,
    lon: 106.619, lat: 21.84,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQii3jSgOmCUq2cRacG5d5ZoC6_KukavaxCuyHiSHQDtw&s=10",
    cell: {
      district: "Huyện Cao Lộc",
      location: "Thôn Thụy Hùng",
      date: "Giữa năm 1933 (15/6/1933)",
      founders: ["Hoàng Văn Thụ", "Đoàn Viết Thọ"],
      members: "5 đảng viên",
      keyEvent: "Chi bộ Thụy Hùng — chi bộ Đảng đầu tiên của Lạng Sơn, do Hoàng Văn Thụ trực tiếp gây dựng",
    },
    story: {
      opening: "Xứ Lạng biên ải — nơi Hoàng Văn Thụ trở về quê hương nhóm lên đốm lửa đầu tiên.",
      bullets: [
        "Hoàng Văn Thụ cùng Đoàn Viết Thọ bí mật vận động 5 đồng chí ở Thụy Hùng, Cao Lộc",
        "Chi bộ ra đời giữa năm 1933 — hơn 3 năm sau ngày thành lập Đảng",
        "Từ hạt nhân này, chi bộ Bắc Sơn (1936) sau đó trực tiếp lãnh đạo cuộc Khởi nghĩa Bắc Sơn 1940",
      ],
    },
  },
  {
    id: "lao-cai", name: "Lào Cai", month: "9/1946", order: 3, year: 1946,
    lon: 104.11, lat: 22.367,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRUUXDOKdxEbVUlDGdck-aKEZdQkP_0MhvddejcrBHorw&s=10",
    cell: {
      district: "Tỉnh Lào Cai",
      location: "Ban Cán sự Đảng tỉnh",
      date: "Đầu tháng 9 năm 1946",
      founders: ["Ngô Minh Loan", "Lê Thanh", "Đào Đình Bảng"],
      members: "3 cán bộ đầu tiên",
      keyEvent: "Ban Cán sự Đảng tỉnh Lào Cai thành lập — hơn 16 năm sau ngày Đảng ra đời, tổ chức mới tới vùng biên viễn Tây Bắc",
    },
    story: {
      opening: "Cửa ngõ biên giới phía Bắc — Đảng chỉ thực sự bén rễ sau Cách mạng Tháng Tám.",
      bullets: [
        "Tháng 9/1946: Ban Cán sự Đảng tỉnh Lào Cai ra đời, do Ngô Minh Loan phụ trách",
        "Tháng 1/1947, Ban Cán sự chuyển thành Tỉnh ủy lâm thời",
        "5/3/1947: Đại hội Đảng bộ tỉnh chính thức bầu Ban Chấp hành, Lê Thanh làm Bí thư",
      ],
    },
  },
  {
    id: "tuyen-quang", name: "Tuyên Quang", month: "20/3/1940", order: 6, year: 1940,
    lon: 105.266, lat: 22.114,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYtZKkfiYjFjQh1yErrwkF9oHlYVNJkuyDZJY52lDghw&s=10",
    cell: {
      district: "Thành phố Tuyên Quang",
      location: "Nhà đồng chí Cả Kiến",
      date: "20 tháng 3 năm 1940",
      founders: ["Vũ Mùi"],
      members: "7 đảng viên — Chi bộ Mỏ Than",
      keyEvent: "Chi bộ Mỏ Than — chi bộ Đảng Cộng sản đầu tiên của Tuyên Quang",
    },
    story: {
      opening: "Thủ đô kháng chiến tương lai — nơi ngọn lửa cách mạng nhóm lên từ một chi bộ thợ mỏ.",
      bullets: [
        "20/3/1940: 7 đồng chí họp tại nhà Cả Kiến, lập Chi bộ Mỏ Than, bầu Vũ Mùi làm Bí thư",
        "28/1/1941: lá cờ búa liềm được cắm trên núi Dùm",
        "Giữa 1941: Ban Cán sự Đảng tỉnh Tuyên Quang chính thức thành lập",
      ],
    },
  },
  {
    id: "thai-nguyen", name: "Thái Nguyên", month: "Cuối 1936", order: 10, year: 1936,
    lon: 105.821, lat: 21.691,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ402owvni4MvR8gvO9RuGg8SwXxl_iCKm7m_X2DOKeEQ&s=10",
    cell: {
      district: "Huyện Đại Từ",
      location: "Xóm Lau Sau, xã La Bằng",
      date: "Cuối năm 1936",
      founders: ["Đặng Tùng"],
      members: "4 đảng viên",
      keyEvent: "Cơ sở Đảng Cộng sản đầu tiên của Thái Nguyên, do Đặng Tùng gây dựng theo chỉ thị Trung ương",
    },
    story: {
      opening: "Chiến khu Việt Bắc tương lai — nơi cơ sở Đảng đầu tiên nhóm lên giữa núi rừng Đại Từ.",
      bullets: [
        "Theo nghị quyết Trung ương 7/1936, Đặng Tùng từ chi bộ hải ngoại Long Châu trở về gây dựng cơ sở",
        "Cuối 1936: kết nạp 4 đồng chí tại xóm Lau Sau, xã La Bằng, huyện Đại Từ",
        "Di tích nơi thành lập nay được tôn tạo thành địa chỉ đỏ giáo dục truyền thống",
      ],
    },
  },
  {
    id: "ha-nam", name: "Hà Nam", month: "Cuối 1929", order: 22, year: 1929,
    lon: 105.965, lat: 20.542,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSjIEKaFQK0EKaEZ8nONTNGqy6QE5lDBl4s_qoEmeYDYA&s=10",
    cell: {
      district: "Huyện Duy Tiên",
      location: "Các chi bộ Duy Tiên",
      date: "Cuối năm 1929",
      founders: ["Lê Công Thanh"],
      members: "9 chi bộ, hơn 30 đảng viên (đến 9/1930)",
      keyEvent: "Lê Công Thanh chuyển các chi bộ Thanh niên thành chi bộ Cộng sản, lập Tỉnh ủy lâm thời tháng 9/1930",
    },
    story: {
      opening: "Đồng chiêm trũng ven sông Châu — phong trào Đảng lan nhanh bậc nhất vùng đồng bằng Bắc Bộ.",
      bullets: [
        "Từ tháng 10/1929, Lê Công Thanh chuyển hóa các chi bộ Thanh niên ở Ngọc Lũ, Bình Trung, Lũng Xuyên",
        "Chưa đầy một năm, Hà Nam đã có 9 chi bộ với hơn 30 đảng viên",
        "Tháng 9/1930: Tỉnh ủy lâm thời Hà Nam chính thức thành lập, Lê Công Thanh làm Bí thư",
      ],
    },
  },
  {
    id: "yen-bai", name: "Yên Bái", month: "7/5/1945", order: 8, year: 1945,
    lon: 104.566, lat: 21.779,
    image: "https://media-cdn-v2.laodong.vn/Storage/NewsPortal/2021/4/1/894962/FB_IMG_1616564530248.jpg",
    cell: {
      district: "Thị xã Yên Bái",
      location: "Thị xã Yên Bái",
      date: "7 tháng 5 năm 1945",
      founders: ["Mai Văn Ty"],
      members: "3 đảng viên",
      keyEvent: "Chi bộ Đảng đầu tiên của Yên Bái ra đời chỉ vài tháng trước Cách mạng Tháng Tám",
    },
    story: {
      opening: "Cửa ngõ Tây Bắc bên sông Hồng — ngọn lửa tới muộn nhưng kịp thời trước giờ khởi nghĩa.",
      bullets: [
        "7/5/1945: 3 đảng viên lập chi bộ đầu tiên tại thị xã Yên Bái, Mai Văn Ty làm Bí thư",
        "Chi bộ ra đời giữa lúc phong trào kháng Nhật cứu nước dâng cao khắp cả nước",
        "Chưa đầy 4 tháng sau, Yên Bái cùng cả nước bước vào Tổng khởi nghĩa Tháng Tám 1945",
      ],
    },
  },
  {
    id: "phu-yen", name: "Phú Yên", month: "5/10/1930", order: 38, year: 1930,
    lon: 109.053, lat: 13.165,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ58Vh_zjdAio9p40DgUI_8dlDhi7MpMpG-K8ijJ0mkrw&s=10",
    cell: {
      district: "Huyện Đồng Xuân",
      location: "Xóm Đồng Bé, thôn Phước Long",
      date: "5 tháng 10 năm 1930",
      founders: ["Phan Lưu Thanh"],
      members: "9 đồng chí",
      keyEvent: "Chi bộ đầu tiên của Phú Yên — di tích quốc gia từ 1997",
    },
    story: {
      opening: "Xứ Nẫu miền Trung — chi bộ đầu tiên nhóm lên giữa xóm núi Đồng Xuân.",
      bullets: [
        "5/10/1930: 9 đồng chí họp bí mật tại xóm Đồng Bé, bầu Phan Lưu Thanh làm Bí thư",
        "Tháng 1/1931: Tỉnh ủy lâm thời Phú Yên chính thức thành lập, vẫn do Phan Lưu Thanh đứng đầu",
        "Di tích chi bộ được công nhận Di tích lịch sử quốc gia ngày 18/6/1997",
      ],
    },
  },
  
  {
    id: "ninh-thuan", name: "Ninh Thuận", month: "6/1945", order: 44, year: 1945,
    lon: 108.867, lat: 11.706,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR2J196V4oRL0mA7sEGLomMmdYlpACKegmoVK_fc5FAjw&s=10",
    cell: {
      district: "Tỉnh Ninh Thuận",
      location: "Tỉnh ủy lâm thời",
      date: "Tháng 6 năm 1945",
      founders: ["Lê Tự Nhiên", "Lê Hàn", "Trần Thi"],
      members: "3 đồng chí",
      keyEvent: "Tỉnh ủy lâm thời Ninh Thuận thành lập, Lê Tự Nhiên làm Bí thư — mốc tổ chức Đảng sớm nhất được xác nhận rõ ràng",
    },
    story: {
      opening: "Miền nắng gió Phan Rang — dù có mầm mống từ 1930, tổ chức Đảng chỉ thực sự định hình vào năm 1945.",
      bullets: [
        "Tháng 4/1930, một số chi bộ Tân Việt tại đây được cho là đã chuyển hóa thành cơ sở Cộng sản, nhưng không còn tư liệu cụ thể",
        "Tháng 6/1945: Tỉnh ủy lâm thời chính thức thành lập với 3 đồng chí",
        "Lê Tự Nhiên trở thành Bí thư đầu tiên được ghi nhận rõ ràng trong lịch sử Đảng bộ tỉnh",
      ],
    },
  },
  {
    id: "binh-thuan", name: "Bình Thuận", month: "Cuối 1930", order: 47, year: 1930,
    lon: 108.044, lat: 11.12,
    image: "https://cdn-media.sforum.vn/storage/app/media/ctvseo_MH/%E1%BA%A3nh%20%C4%91%E1%BA%B9p%20b%C3%ACnh%20thu%E1%BA%ADn/anh-dep-binh-thuan-thumb.jpg",
    cell: {
      district: "Làng Tam Tân",
      location: "Dốc Ông Bằng",
      date: "Cuối năm 1930",
      founders: ["Ngô Đức Tốn"],
      members: "Chi bộ Tam Tân",
      keyEvent: "Chi bộ Tam Tân — chi bộ Đảng Cộng sản đầu tiên của Bình Thuận",
    },
    story: {
      opening: "Dải cát trắng La Gi — ngọn lửa cách mạng nhóm lên bên dốc Ông Bằng.",
      bullets: [
        "Cuối năm 1930, Ngô Đức Tốn được cử về gây dựng cơ sở tại làng Tam Tân",
        "Chi bộ Tam Tân ra đời tại Dốc Ông Bằng, nay thuộc thị xã La Gi",
        "Đây là hạt nhân đầu tiên của phong trào cách mạng Bình Thuận trước Tổng khởi nghĩa",
      ],
    },
  },
  {
    id: "khanh-hoa", name: "Khánh Hòa", month: "24/2/1930", order: 40, year: 1930,
    lon: 109.023, lat: 12.334,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRlkP0rtCciKQe2vhxP9h2Ox2QqTLuCD6jkhZOiKsuk9Q&s=10",
    cell: {
      district: "Thị xã Nha Trang",
      location: "Trường Pháp - Việt Nha Trang",
      date: "24 tháng 2 năm 1930",
      founders: ["Hà Huy Tập", "Trần Hữu Duyệt"],
      members: "Tỉnh ủy lâm thời 5 người",
      keyEvent: "Đảng bộ tỉnh Khánh Hòa thành lập ngay từ đầu — chỉ 21 ngày sau ngày Đảng ra đời",
    },
    story: {
      opening: "Xứ Trầm Hương ven biển — nơi thầy giáo Hà Huy Tập gieo mầm cách mạng trong học trò.",
      bullets: [
        "Thầy giáo Hà Huy Tập cùng học trò gây dựng cơ sở tại Nha Trang và Ninh Hòa",
        "24/2/1930: Đảng bộ tỉnh Khánh Hòa thành lập, Trần Hữu Duyệt làm Bí thư lâm thời",
        "Khánh Hòa là một trong số ít tỉnh miền Trung có Đảng bộ ngay trong tháng đầu sau khi Đảng ra đời",
      ],
    },
  },
  {
    id: "da-nang", name: "Đà Nẵng", month: "28/3/1930", order: 32, year: 1930,
    lon: 108.057, lat: 16.069,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQofsl-xLNrySt_db-0AzVfAceZNranvk9pEanUCuAuww&s=10 ",
    cell: {
      district: "Thành phố Đà Nẵng",
      location: "Chi bộ Đà Nẵng (trong Đảng bộ Quảng Nam)",
      date: "28 tháng 3 năm 1930",
      founders: ["Nguyễn Sơn Trà"],
      members: "5 đảng viên",
      keyEvent: "Chi bộ Đà Nẵng ra đời cùng ngày với Đảng bộ Quảng Nam — tiền thân là chi bộ Thanh niên từ 1927",
    },
    story: {
      opening: "Thành phố bên sông Hàn — từ chi bộ Thanh niên 1927 tới chi bộ Cộng sản 1930.",
      bullets: [
        "Chi bộ Việt Nam Cách mạng Thanh niên tại Đà Nẵng đã hoạt động từ tháng 9/1927",
        "28/3/1930: cùng ngày Đảng bộ Quảng Nam ra đời, Đà Nẵng có thêm chi bộ mới 5 người do Nguyễn Sơn Trà làm Bí thư",
        "Cuối 1930, toàn Quảng Nam - Đà Nẵng có khoảng 80 đảng viên",
      ],
    },
  },
  {
    id: "kon-tum", name: "Kon Tum", month: "25/9/1930", order: 35, year: 1930,
    lon: 107.876, lat: 14.648,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTH5vT41iiZ9i2Nw7BBHQJmvB1rCqZrJveLVMie8GjtMQ&s=10",
    cell: {
      district: "Thị xã Kon Tum",
      location: "Nhà lao Kon Tum",
      date: "25 tháng 9 năm 1930",
      founders: ["Ngô Đức Đệ"],
      members: "4 đảng viên, sau tăng lên 14",
      keyEvent: "Chi bộ binh Nhà lao Kon Tum — hình thành ngay trong nhà tù thực dân, do tù chính trị tổ chức",
    },
    story: {
      opening: "Cao nguyên đại ngàn — chi bộ Cộng sản đầu tiên ra đời sau song sắt nhà lao.",
      bullets: [
        "Ngô Đức Đệ, một tù chính trị, bí mật kết nạp Huỳnh Đăng Thơ ngày 10/9/1930",
        "25/9/1930: chi bộ chính thức thành lập trong Nhà lao Kon Tum, nhanh chóng phát triển lên 14 đảng viên",
        "Tháng 7/1931, ba cán bộ chủ chốt bị đày lên Nhà đày Buôn Ma Thuột, nhưng tinh thần chi bộ vẫn được giữ vững",
      ],
    },
  },
  {
    id: "gia-lai", name: "Gia Lai", month: "1/10/1945", order: 37, year: 1945,
    lon: 108.239, lat: 13.798,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQg3Wp_Q-HVBL0xXMR2E5zaK8WED2ySNp3sqH5cNRFyMw&s=10",
    cell: {
      district: "Thị xã Pleiku",
      location: "Trường Tiểu học Việt - Pháp",
      date: "1 tháng 10 năm 1945",
      founders: ["Nguyễn Dương"],
      members: "9 đảng viên",
      keyEvent: "Chi bộ đầu tiên của Gia Lai — ra đời sau Cách mạng Tháng Tám, khi vùng cao nguyên lần đầu có tổ chức Đảng",
    },
    story: {
      opening: "Phố núi Pleiku — 15 năm rưỡi sau ngày Đảng ra đời, ngọn lửa mới thắp lên giữa cao nguyên.",
      bullets: [
        "1/10/1945: chi bộ đầu tiên thành lập tại trường Tiểu học Việt - Pháp, Pleiku, do Nguyễn Dương làm Bí thư",
        "10/12/1945: Ban Chấp hành lâm thời Đảng bộ tỉnh (\"Đảng bộ Tây Sơn\") ra đời, Phan Thêm làm Bí thư",
        "Chỉ trong hai tháng, Gia Lai từ chỗ chưa có tổ chức Đảng đã phát triển lên 24 đảng viên",
      ],
    },
  },
  {
    id: "dak-lak", name: "Đắk Lắk", month: "23/11/1940", order: 39, year: 1940,
    lon: 108.205, lat: 12.826,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS2ofgxYwXTPDb45sQeNXsmNbqUJunMWos79aE8VFRecA&s=10",
    cell: {
      district: "Thị xã Buôn Ma Thuột",
      location: "Nhà đày Buôn Ma Thuột",
      date: "23 tháng 11 năm 1940",
      founders: ["Trần Hữu Dực"],
      members: "10 chiến sĩ cộng sản",
      keyEvent: "Chi bộ hình thành từ những người tù chính trị bị đày lên từ 1931 — trực tiếp chuẩn bị cho khởi nghĩa 1945",
    },
    story: {
      opening: "Thủ phủ cao nguyên đất đỏ — chi bộ ra đời sau song sắt Nhà đày khét tiếng.",
      bullets: [
        "Từ 1931, hàng chục chiến sĩ cộng sản bị thực dân Pháp đày lên Nhà đày Buôn Ma Thuột",
        "23/11/1940: 10 chiến sĩ trong tù thành lập chi bộ, Trần Hữu Dực làm Bí thư",
        "Chi bộ trực tiếp chuẩn bị lực lượng cho cuộc khởi nghĩa giành chính quyền năm 1945 tại Đắk Lắk",
      ],
    },
  },
  {
    id: "dak-nong", name: "Đắk Nông", month: "25/12/2003", order: 41, year: 2003,
    lon: 107.687, lat: 12.23,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcREb0297rowznGSpS6I3vBeyxwpURLiCMM5_uQSYUcfxQ&s=10",
    cell: {
      district: "Tỉnh Đắk Nông",
      location: "Đảng bộ tỉnh lâm thời",
      date: "25 tháng 12 năm 2003",
      founders: ["Phan Tuấn Pha"],
      members: "Ban Chấp hành lâm thời 44 đồng chí",
      keyEvent: "Đắk Nông tách ra từ Đắk Lắk năm 2004 — trước đó, vùng đất này sinh hoạt chung lịch sử Đảng với Đắk Lắk",
    },
    story: {
      opening: "Vùng đất mới tách tỉnh — lịch sử Đảng nơi đây từng gắn liền với Đắk Lắk suốt hơn 70 năm.",
      bullets: [
        "Trước 2004, địa bàn Đắk Nông là một phần của tỉnh Đắk Lắk, chưa có tổ chức Đảng riêng",
        "25/12/2003: Quốc hội quyết định chia tách tỉnh; Đảng bộ tỉnh Đắk Nông lâm thời ra đời với 44 đồng chí",
        "Phan Tuấn Pha trở thành Bí thư Tỉnh ủy lâm thời đầu tiên của Đắk Nông",
      ],
    },
  },
  {
    id: "lam-dong", name: "Lâm Đồng", month: "4/1930", order: 43, year: 1930,
    lon: 108.095, lat: 11.753,
    image: "https://cdn-i2.congthuong.vn/stores/news_dataimages/2023/042023/14/20/in_article/langbiang-o-dau-1024x50020230414205905.jpg?rt=20230414205906",
    cell: {
      district: "Thành phố Đà Lạt",
      location: "Khách sạn Palace, Đà Lạt",
      date: "Tháng 4 năm 1930",
      founders: ["Trần Diệm"],
      members: "3 đảng viên",
      keyEvent: "Chi bộ Cộng sản đầu tiên của Lâm Viên (nay Lâm Đồng) — chuyển hóa từ chi bộ Tân Việt",
    },
    story: {
      opening: "Cao nguyên sương mù Đà Lạt — chi bộ ra đời ngay trong lòng khu nghỉ dưỡng của người Pháp.",
      bullets: [
        "Đầu 1929, Trần Hữu Duyệt lập chi bộ Tân Việt tại \"dãy nhà thiếc\" giữa lòng Đà Lạt",
        "Tháng 4/1930: Trần Diệm triệu tập hội nghị giải thể chi bộ Tân Việt, lập chi bộ Cộng sản với 3 đảng viên",
        "Đây là chi bộ đầu tiên của vùng Lâm Viên — tiền thân địa bàn Lâm Đồng ngày nay",
      ],
    },
  },
  {
    id: "quang-tri", name: "Quảng Trị", month: "11/1929", order: 30, year: 1929,
    lon: 106.929, lat: 16.748,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcShK4mkvZMb4WEvsl-1siOjw3xRiAw6MkIY0bBd5SgCbw&s=10",
    cell: {
      district: "Huyện Triệu Phong",
      location: "Đình làng An Tiêm",
      date: "Giữa tháng 11 năm 1929",
      founders: ["Đoàn Bá Thừa"],
      members: "3 đảng viên",
      keyEvent: "Chi bộ An Tiêm — chi bộ Cộng sản đầu tiên của Quảng Trị, tại quê hương Tổng Bí thư Lê Duẩn",
    },
    story: {
      opening: "Đất lửa Triệu Phong — quê hương Tổng Bí thư Lê Duẩn, nơi chi bộ đầu tiên nhóm lên trước cả ngày Đảng thống nhất.",
      bullets: [
        "Giữa tháng 11/1929, Đoàn Bá Thừa lập chi bộ tại đình làng An Tiêm, huyện Triệu Phong",
        "Đầu 1930, thêm chi bộ Tường Vân và Tân Tường ra đời, mở rộng cơ sở Đảng",
        "21/4/1930: Ban Chấp hành lâm thời Đảng bộ tỉnh Quảng Trị chính thức thành lập",
      ],
    },
  },
  {
    id: "hai-duong", name: "Hải Dương", month: "3/1930", order: 18, year: 1930,
    lon: 106.36, lat: 20.93,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS5bSYXdVHBNIrLm9VKIuMq9QFM3u2wAo14y7wagbSa3A&s=10",
    cell: {
      district: "Huyện Chí Linh",
      location: "Chi bộ Đọ Xá, xã Hoàng Tân",
      date: "Đầu tháng 3 năm 1930",
      founders: ["Trần Cung", "Nguyễn Văn Lừu"],
      members: "3 đảng viên",
      keyEvent: "Chi bộ Đọ Xá — chi bộ Cộng sản đầu tiên trên đất Hải Dương, do Trần Cung gây dựng",
    },
    story: {
      opening: "Xứ Đông văn hiến — chi bộ đầu tiên nhóm lên bên vùng đất Chí Linh.",
      bullets: [
        "Đầu tháng 3/1930, Trần Cung về Chí Linh gây dựng cơ sở",
        "Chi bộ Đọ Xá ra đời với 3 đảng viên, Nguyễn Văn Lừu làm Bí thư",
        "Đảng bộ tỉnh Hải Dương chính thức thành lập ngày 10/6/1940",
      ],
    },
  },
  {
    id: "nam-dinh", name: "Nam Định", month: "19/6/1929", order: 24, year: 1929,
    lon: 106.207, lat: 20.265,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTZjuyX7VMTv9eCUARGDeOd23nluL798YtN1OyZmphT8g&s=10",
    cell: {
      district: "Thành phố Nam Định",
      location: "Vùng công nhân dệt Nam Định",
      date: "19 tháng 6 năm 1929",
      founders: ["Nguyễn Hội", "Nguyễn Văn Ngọ", "Lê Ngọc Rư"],
      members: "Ban Tỉnh ủy lâm thời",
      keyEvent: "Chỉ 2 ngày sau khi Đông Dương Cộng sản Đảng thành lập, Nam Định đã có Ban Tỉnh ủy lâm thời riêng",
    },
    story: {
      opening: "Thành phố Dệt — nơi tiếng thoi đưa của công nhân trở thành nhịp trống cách mạng.",
      bullets: [
        "Phong trào công nhân dệt Nam Định phát triển mạnh khiến tổ chức Thanh niên không còn đủ sức lãnh đạo",
        "19/6/1929: Ban Tỉnh ủy lâm thời Đông Dương Cộng sản Đảng Nam Định ra đời, Nguyễn Hội làm Bí thư",
        "Đây là một trong những tổ chức tỉnh ủy sớm nhất cả nước",
      ],
    },
  },
  {
    id: "ninh-binh", name: "Ninh Bình", month: "24/6/1929", order: 25, year: 1929,
    lon: 105.9, lat: 20.222,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR7onAjWFOrFmcQabgCWBPSxoE2tF1g3XvQXL5LLWi3gw&s=10",
    cell: {
      district: "Huyện Nho Quan",
      location: "Chi bộ Lũ Phong",
      date: "24 tháng 6 năm 1929",
      founders: ["Nguyễn Văn Hoan", "Lương Văn Thăng"],
      members: "Chi bộ Đông Dương Cộng sản Đảng đầu tiên",
      keyEvent: "Chi bộ Lũ Phong chuyển hóa từ chi bộ Thanh niên (1927) — mở đầu mạng lưới Đảng ở Ninh Bình",
    },
    story: {
      opening: "Cố đô Hoa Lư — từ chi bộ Thanh niên tới chi bộ Cộng sản chỉ trong hai năm.",
      bullets: [
        "Chi bộ Việt Nam Cách mạng Thanh niên do Lương Văn Thăng lập từ giữa 1927",
        "24/6/1929: chi bộ Lũ Phong chuyển thành chi bộ Đông Dương Cộng sản Đảng đầu tiên của tỉnh",
        "Tháng 10/1929: Tỉnh ủy lâm thời thành lập, Nguyễn Văn Hoan làm Bí thư",
      ],
    },
  },
  {
    id: "thai-binh", name: "Thái Bình", month: "6/1929", order: 23, year: 1929,
    lon: 106.387, lat: 20.507,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR0CGq6YMsNXP1jYyTNeqxcWZnLagcX3BcuIs8aJjGKeg&s=10",
    cell: {
      district: "Thành phố Thái Bình",
      location: "Phố Lê Lợi (phố Duypíchkê xưa)",
      date: "Cuối tháng 6 năm 1929",
      founders: ["Tống Văn Phổ"],
      members: "6 chi bộ (7/1929)",
      keyEvent: "Ban Tỉnh ủy Đông Dương Cộng sản Đảng Thái Bình ra đời, nhanh chóng lập thêm 6 chi bộ trong một tháng",
    },
    story: {
      opening: "Quê lúa đồng bằng — chỉ một tháng, Đảng đã có mặt ở khắp các phủ huyện.",
      bullets: [
        "Cuối tháng 6/1929: Ban Tỉnh ủy thành lập, Tống Văn Phổ làm Bí thư",
        "Tháng 7/1929: thêm 6 chi bộ ra đời tại Thư Trì, Tiên Hưng, Kiến Xương, Tiền Hải",
        "Thái Bình trở thành một trong những tỉnh có mạng lưới Đảng dày đặc nhất miền Bắc ngay từ 1929",
      ],
    },
  },
  {
    id: "vinh-phuc", name: "Vĩnh Phúc", month: "1938", order: 11, year: 1938,
    lon: 105.557, lat: 21.362,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQR8jCEF765IvzU_ofiESTK6NArsjvsWSjcZoJBC2IJeQ&s=10",
    cell: {
      district: "Huyện Vĩnh Tường",
      location: "Làng Vũ Di",
      date: "Cuối tháng 8 năm 1938",
      founders: ["Hoàng Văn Thụ"],
      members: "Chi bộ Vĩnh Yên",
      keyEvent: "Hoàng Văn Thụ, thay mặt Xứ ủy Bắc Kỳ, trực tiếp về Vũ Di tuyên bố thành lập chi bộ",
    },
    story: {
      opening: "Vùng trung du chân núi Tam Đảo — Hoàng Văn Thụ một lần nữa trực tiếp thắp lửa.",
      bullets: [
        "Trước đó, năm 1933 đã có cơ sở sơ khai tại đồn điền Tam Lộng, huyện Bình Xuyên",
        "Cuối tháng 8/1938: Hoàng Văn Thụ về làng Vũ Di, huyện Vĩnh Tường, tuyên bố lập chi bộ Vĩnh Yên",
        "Đây là chi bộ được ghi nhận rõ ràng nhất trong lịch sử Đảng bộ tỉnh Vĩnh Phúc thời kỳ tiền khởi nghĩa",
      ],
    },
  },
  {
    id: "son-la", name: "Sơn La", month: "10/1946", order: 14, year: 1946,
    lon: 104.071, lat: 21.195,
    image: "https://cdn.tcdulichtphcm.vn/upload/2-2024/images/2024-04-10/1712716468-untitled-1.jpg",
    cell: {
      district: "Huyện Mai Sơn",
      location: "Di tích Cây Me, bản Hát Lót",
      date: "Trung tuần tháng 10 năm 1946",
      founders: ["Trần Quyết"],
      members: "8 đảng viên",
      keyEvent: "Chi bộ đầu tiên của Sơn La thành lập bí mật dưới gốc cây me — nay là di tích lịch sử cấp tỉnh",
    },
    story: {
      opening: "Núi rừng Tây Bắc hiểm trở — chi bộ đầu tiên nhóm họp bí mật dưới bóng cây me cổ thụ.",
      bullets: [
        "Trung tuần tháng 10/1946: 8 đảng viên họp bí mật tại bản Hát Lót, châu Mai Sơn",
        "Trần Quyết, Bí thư Tỉnh ủy, trực tiếp chủ trì hội nghị thành lập",
        "Di tích Cây Me được xếp hạng di tích lịch sử cấp tỉnh năm 2005",
      ],
    },
  },
  {
    id: "hoa-binh", name: "Hòa Bình", month: "1/1945", order: 21, year: 1945,
    lon: 105.342, lat: 20.687,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsCpd7BZ4L4ig4xjjiQB1KGdh_GxyJxyFpPfk8iZuFGA&s=10",
    cell: {
      district: "Tỉnh Hòa Bình",
      location: "Ban Cán sự Đảng tỉnh",
      date: "Tháng 1 năm 1945",
      founders: ["Vũ Thơ", "Vũ Đình Bản"],
      members: "2 cán bộ đầu tiên",
      keyEvent: "Ban Cán sự Đảng tỉnh Hòa Bình thành lập ngay trước Cách mạng Tháng Tám",
    },
    story: {
      opening: "Xứ Mường đại ngàn — tổ chức Đảng chỉ kịp hình thành ngay trước giờ khởi nghĩa.",
      bullets: [
        "Tháng 1/1945: Vũ Thơ và Vũ Đình Bản lập Ban Cán sự Đảng tỉnh Hòa Bình",
        "20/8/1945: châu Lạc Sơn trở thành nơi khởi nghĩa giành chính quyền đầu tiên của tỉnh",
        "Từ đây, phong trào cách mạng lan nhanh khắp các châu, mường trong tỉnh",
      ],
    },
  },
  {
    id: "dien-bien", name: "Điện Biên", month: "12/1949", order: 9, year: 1949,
    lon: 103.022, lat: 21.71,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTirN-eCCcf_EsAMCNJnsfGc31clze3ABrFGzWsMB_xow&s=10",
    cell: {
      district: "Huyện Than Uyên (khi đó thuộc Yên Bái)",
      location: "Bản Lướt, xã Mường Kim",
      date: "2 tháng 12 năm 1949",
      founders: ["Trần Quốc Mạnh"],
      members: "20 đảng viên",
      keyEvent: "Chi bộ đầu tiên của vùng Lai Châu - Điện Biên, thành lập theo quyết định của Liên khu ủy 10",
    },
    story: {
      opening: "Vùng đất sẽ ghi dấu chiến thắng Điện Biên Phủ — nơi tổ chức Đảng đầu tiên đặt nền móng.",
      bullets: [
        "10/10/1949: Liên khu ủy 10 quyết định lập Ban Cán sự Đảng Lai Châu",
        "2/12/1949: chi bộ đầu tiên ra đời tại bản Lướt với 20 đảng viên",
        "Đến cuối 1954, số đảng viên toàn vùng đã tăng lên 212 người",
      ],
    },
  },
  {
    id: "phu-tho", name: "Phú Thọ", month: "Cuối 1939", order: 13, year: 1939,
    lon: 105.114, lat: 21.321,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQH4xtsULIig8sMIH97Vu2hTUsNtJDclmaRnfeFeCvZFA&s=10",
    cell: {
      district: "Huyện Cẩm Khê, Thanh Ba, Phù Ninh",
      location: "4 chi bộ hạt giống",
      date: "Cuối năm 1939",
      founders: ["Đào Duy Kỳ"],
      members: "Ban Cán sự tỉnh (3/1940)",
      keyEvent: "4 chi bộ hạt giống ra đời cuối 1939, mở đường cho Ban Cán sự Đảng tỉnh Phú Thọ đầu 1940",
    },
    story: {
      opening: "Đất Tổ Vua Hùng — bốn chi bộ hạt giống cùng lúc nhóm lên trước ngưỡng cửa thập niên 1940.",
      bullets: [
        "Cuối 1939: 4 chi bộ ra đời gần như đồng thời tại Cẩm Khê, Thanh Ba, Phù Ninh và nhà máy bột giấy Việt Trì",
        "Tháng 3/1940: Ban Cán sự tỉnh Phú Thọ thành lập, Đào Duy Kỳ làm Bí thư",
        "Tháng 1/1947: Đại hội Đảng bộ tỉnh lần thứ I họp tại Chùa Trò, gắn với chi bộ Đọi Đèn",
      ],
    },
  },
  {
    id: "quang-binh", name: "Quảng Bình", month: "12/1/1931", order: 29, year: 1931,
    lon: 106.29, lat: 17.534,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQgku4l-vFk5RhpLn0DVyRco7fyeC72X8vCwTdw2VYviQ&s=10",
    cell: {
      district: "Huyện Tuyên Hóa",
      location: "Bãi Đức",
      date: "12 tháng 1 năm 1931",
      founders: ["Trần Đình", "Phạm Lệ"],
      members: "7 đảng viên",
      keyEvent: "Chi bộ Bãi Đức — chi bộ Cộng sản đầu tiên ở Bắc Quảng Bình, dù chỉ tồn tại 5 tháng vẫn để lại dấu ấn sâu đậm",
    },
    story: {
      opening: "Miền Trung khắc nghiệt — chi bộ đầu tiên chỉ tồn tại 5 tháng nhưng đã kịp gieo mầm cách mạng.",
      bullets: [
        "12/1/1931: chi bộ Bãi Đức ra đời bên bờ nam cầu Tân Đức, huyện Tuyên Hóa",
        "Chi bộ bị lộ và tan rã cuối tháng 5/1931 khi các đảng viên bị bắt",
        "Đêm 17/11/1931, chi bộ Mỹ-Trung ra đời ở Lệ Thủy, tiếp nối phong trào tại Nam Quảng Bình",
      ],
    },
  },
  {
    id: "soc-trang", name: "Sóc Trăng", month: "6/1930", order: 61, year: 1930,
    lon: 105.921, lat: 9.559,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTJ-HKRFuJ8JxedRE2bg6HvEV3JwFKPaZ5ep8dn9aFvUQ&s=10",
    cell: {
      district: "Khu vực Mỹ Quới",
      location: "Miếu Bà Chúa Xứ Mỹ Đông",
      date: "Khoảng tháng 6 năm 1930",
      founders: ["Châu Văn Phát"],
      members: "Chi bộ Mỹ Quới",
      keyEvent: "Chi bộ Mỹ Quới — chi bộ Cộng sản đầu tiên vùng Sóc Trăng, nơi ranh giới tỉnh xưa và nay có nhiều thay đổi",
    },
    story: {
      opening: "Vùng đất giao thoa văn hóa Khmer - Việt - Hoa — chi bộ đầu tiên nhóm lên bên miếu làng.",
      bullets: [
        "Khoảng tháng 6/1930, chi bộ Mỹ Quới ra đời gần miếu Bà Chúa Xứ Mỹ Đông",
        "Châu Văn Phát làm Bí thư đầu tiên, sau đó Trần Văn Bảy tiếp nối",
        "Đây cũng là khu vực từng thuộc tỉnh Rạch Giá xưa — ranh giới hành chính đã đổi thay nhiều lần",
      ],
    },
  },
  {
    id: "tay-ninh", name: "Tây Ninh", month: "1930", order: 45, year: 1930,
    lon: 106.16, lat: 11.405,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTMh4AVZXmXcl9YSdjpkdhIuCoLex5E3x3a2dP5n0B8kw&s=10",
    cell: {
      district: "Huyện Châu Thành",
      location: "Giồng Nần, ấp Long Đại",
      date: "Năm 1930",
      founders: ["8 đảng viên sáng lập (tên khắc trên bia di tích)"],
      members: "Chưa rõ danh tính Bí thư đầu tiên",
      keyEvent: "Địa điểm thành lập cơ sở Đảng Cộng sản đầu tiên của Tây Ninh — di tích quốc gia từ 2013",
    },
    story: {
      opening: "Vùng đất Giồng Nần — cơ sở Đảng đầu tiên của Tây Ninh, tên những người sáng lập nay khắc trên bia đá.",
      bullets: [
        "Năm 1930, 8 đảng viên đầu tiên lập cơ sở Đảng tại Giồng Nần, xã Long Vĩnh, huyện Châu Thành",
        "Tên của 8 đảng viên sáng lập được khắc trên bia di tích tại Giồng Nần",
        "Di tích được xếp hạng cấp tỉnh năm 2005 và di tích quốc gia năm 2013",
      ],
    },
  },
  {
    id: "tra-vinh", name: "Trà Vinh", month: "15/3/1930", order: 59, year: 1930,
    lon: 106.314, lat: 9.799,
    image: "https://cdn-media.sforum.vn/storage/app/media/ctvseo_MH/%E1%BA%A3nh%20%C4%91%E1%BA%B9p%20Tr%C3%A0%20Vinh/anh-dep-tra-vinh-3.jpg",
    cell: {
      district: "Huyện Càng Long",
      location: "Nhà ông Nguyễn Phát Diệm, ấp 3, xã An Trường",
      date: "15 tháng 3 năm 1930",
      founders: ["Nguyễn Phát Đạt"],
      members: "5 đảng viên",
      keyEvent: "Chi bộ Cộng sản sớm nhất Trà Vinh, do đại diện Đặc ủy Hậu Giang trực tiếp chủ trì thành lập",
    },
    story: {
      opening: "Vùng đất giao thoa Khmer - Việt ven sông Cổ Chiên — chi bộ ra đời chỉ hơn một tháng sau ngày Đảng thống nhất.",
      bullets: [
        "15/3/1930: Hà Huy Giáp và Ung Văn Khiêm, đại diện Đặc ủy Hậu Giang, chủ trì lập chi bộ",
        "5 đảng viên đầu tiên họp tại nhà ông Nguyễn Phát Diệm, Nguyễn Phát Đạt làm Bí thư",
        "Đến mùa thu 1930, Trà Vinh đã có 9 chi bộ và thành lập Tỉnh ủy",
      ],
    },
  },
  {
    id: "hau-giang", name: "Hậu Giang", month: "2004", order: 60, year: 2004,
    lon: 105.623, lat: 9.785,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRtsCgQ8u0efiZTDDT0X7ckIGjLRjF2rA0twd-Zi2HEog&s=10",
    cell: {
      district: "Tỉnh Hậu Giang",
      location: "Tách ra từ Cần Thơ",
      date: "Năm 2004",
      founders: ["Chưa có chi bộ riêng biệt trước 1945"],
      members: "Tỉnh mới, tách từ Cần Thơ năm 2004",
      keyEvent: "Hậu Giang chỉ chính thức là một tỉnh riêng từ 2004 — trước đó sinh hoạt trong lịch sử Đảng chung với Cần Thơ và Đặc ủy Hậu Giang liên tỉnh (1929-1930)",
    },
    story: {
      opening: "Vùng đất mới mang tên cũ — ranh giới hành chính đổi thay, nhưng ký ức cách mạng vẫn còn đó.",
      bullets: [
        "Trước 2004, địa bàn Hậu Giang là một phần của tỉnh Cần Thơ, chưa có tổ chức Đảng riêng",
        "Tên \"Hậu Giang\" từng gắn với Đặc ủy An Nam Cộng sản Đảng Hậu Giang (1929-1930) — một cơ quan liên tỉnh phụ trách cả Cần Thơ, Sóc Trăng, Trà Vinh, Rạch Giá",
        "Năm 2004, tỉnh Hậu Giang chính thức tái lập, mở ra một chương hành chính mới",
      ],
    },
  },
  {
    id: "kien-giang", name: "Kiên Giang", month: "Cuối 1932", order: 58, year: 1932,
    lon: 105.043, lat: 9.976,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQijDEELtHtzih8lEjEX2vLPYkW9l6M0vra86dl3mgwTA&s=10",
    cell: {
      district: "Huyện Vĩnh Thuận (khu vực Chắc Băng)",
      location: "Ranh Hạt, ấp Ranh Hạt, xã Vĩnh Thuận",
      date: "Cuối mùa khô năm 1932",
      founders: ["Quản Trọng Linh", "Quản Trọng Hoàn"],
      members: "5 đảng viên",
      keyEvent: "Chi bộ Ranh Hạt — chi bộ Cộng sản đầu tiên trên đất Kiên Giang, xây dựng hai Nông hội Đỏ giai đoạn 1932-1936",
    },
    story: {
      opening: "Vùng U Minh Thượng hoang vu — chi bộ đầu tiên nhóm lên giữa rừng tràm Chắc Băng.",
      bullets: [
        "Cuối mùa khô 1932: 5 đảng viên lập chi bộ tại Ranh Hạt, xã Vĩnh Thuận",
        "Quản Trọng Linh làm Bí thư, cùng Quản Trọng Hoàn gây dựng cơ sở",
        "Từ 1932-1936, chi bộ xây dựng hai Nông hội Đỏ, mở rộng ảnh hưởng trong nông dân",
      ],
    },
  },
  {
    id: "ba-ria-vung-tau", name: "Bà Rịa - Vũng Tàu", month: "2/1934", order: 51, year: 1934,
    lon: 107.283, lat: 10.588,
    image: "https://bvhttdl.gov.vn/uploads/oldscontents/20231218105904947/1812brvt-1702871800293-17028718014461631292099.jpg",
    cell: {
      district: "Xã Phước Hải (nay Đất Đỏ)",
      location: "Nhà ông Trần Bá Thiên, ấp Hải Trung",
      date: "Tháng 2 năm 1934",
      founders: ["Trần Văn Cừ"],
      members: "3 đảng viên",
      keyEvent: "Chi bộ đầu tiên của Bà Rịa - Vũng Tàu, thành lập với sự chuẩn y của Xứ ủy Nam Kỳ",
    },
    story: {
      opening: "Vùng biển Phước Hải - Đất Đỏ — chi bộ đầu tiên ra đời muộn hơn phần lớn Nam Kỳ.",
      bullets: [
        "Tháng 2/1934: 3 đảng viên họp tại nhà ông Trần Bá Thiên, ấp Hải Trung, xã Phước Hải",
        "Trần Văn Cừ làm Bí thư, được Xứ ủy Nam Kỳ chuẩn y thành lập",
        "Bà Rịa có dân số và cơ sở công nghiệp nhỏ hơn nên phong trào hình thành muộn hơn các tỉnh lân cận",
      ],
    },
  },
  {
    id: "binh-duong", name: "Bình Dương", month: "1/1930", order: 46, year: 1930,
    lon: 106.657, lat: 11.218,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ5M_eyR2uwFhYTBRiNo633pmdeDUkSsknVeeHr0GTJ3A&s=10",
    cell: {
      district: "Thị xã Dĩ An",
      location: "Đề-pô xe lửa Dĩ An",
      date: "Tháng 1 năm 1930",
      founders: ["Nguyễn Đức Thiệu"],
      members: "2 đảng viên (chi bộ dự bị)",
      keyEvent: "Chi bộ Đề-pô xe lửa Dĩ An — một trong những chi bộ Cộng sản sớm nhất ở Thủ Dầu Một (nay Bình Dương)",
    },
    story: {
      opening: "Vùng đất Thủ Dầu Một xưa — tiếng còi tàu Dĩ An chứng kiến buổi họp chi bộ đầu tiên.",
      bullets: [
        "Tháng 1/1930: chi bộ dự bị đặc biệt ra đời tại đề-pô xe lửa Dĩ An, Nguyễn Đức Thiệu làm Bí thư",
        "Tháng 8/1930: chi bộ xã Bình Nhâm ra đời, mở rộng cơ sở trong nông dân",
        "Hai chi bộ này trở thành nền móng đầu tiên của phong trào cách mạng Thủ Dầu Một",
      ],
    },
  },
  {
    id: "binh-phuoc", name: "Bình Phước", month: "28/10/1929", order: 42, year: 1929,
    lon: 106.907, lat: 11.756,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcShsXyoBqfV346Wk3E4_Lht2wVM907FBhDsivZqrk4APg&s=10",
    cell: {
      district: "Đồn điền cao su Phú Riềng",
      location: "Nay xã Thuận Phú, huyện Đồng Phú",
      date: "Đêm 28 rạng 29 tháng 10 năm 1929",
      founders: ["Nguyễn Xuân Cừ", "Trần Tử Bình"],
      members: "5-6 đảng viên",
      keyEvent: "Chi bộ Phú Riềng — chi bộ Cộng sản đầu tiên trong ngành cao su và cả Đông Nam Bộ, lãnh đạo cuộc nổi dậy \"Phú Riềng Đỏ\"",
    },
    story: {
      opening: "Đất đỏ bazan Phú Riềng — nơi 5.000 phu cao su làm nên cuộc nổi dậy chấn động Đông Dương.",
      bullets: [
        "Đêm 28 rạng 29/10/1929: chi bộ Đông Dương Cộng sản Đảng thành lập tại đồn điền Phú Riềng",
        "Nguyễn Xuân Cừ làm Bí thư, cùng Trần Tử Bình xây dựng cơ sở trong công nhân cao su",
        "30/1 đến 6/2/1930: khoảng 5.000 phu cao su nổi dậy trong sự kiện \"Phú Riềng Đỏ\" chấn động toàn Đông Dương",
      ],
    },
  },
  {
    id: "dong-nai", name: "Đồng Nai", month: "2/1935", order: 48, year: 1935,
    lon: 107.181, lat: 11.059,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQluTaB8i0nP-nLBytDVzwUYW6ZcEBuRfgQUFBIu_USYQ&s=10",
    cell: {
      district: "Làng Tân Triều Đông",
      location: "Nhà ông Huỳnh Văn Ngọc, ấp Long Hòa",
      date: "Tháng 2 năm 1935",
      founders: ["Hoàng Minh Châu"],
      members: "6 đảng viên",
      keyEvent: "Chi bộ Bình Phước - Tân Triều — chi bộ Cộng sản đầu tiên của Biên Hòa (nay Đồng Nai)",
    },
    story: {
      opening: "Vùng đất Biên Hòa xưa — chi bộ đầu tiên nhóm lên bên dòng sông Đồng Nai.",
      bullets: [
        "Tháng 2/1935: 6 đảng viên họp tại nhà ông Huỳnh Văn Ngọc, ấp Long Hòa, lập chi bộ Bình Phước - Tân Triều",
        "Hoàng Minh Châu làm Bí thư chi bộ đầu tiên của Biên Hòa",
        "Tháng 2/1937: chi bộ trở thành hạt nhân xây dựng Đảng bộ lâm thời tỉnh Biên Hòa",
      ],
    },
  },
  {
    id: "ca-mau", name: "Cà Mau", month: "1/1930", order: 63, year: 1930,
    lon: 105.039, lat: 9.053,
    image: "https://www.vietourist.com.vn/public/frontend/uploads/kceditor/images/fdfnhgnhjh-min.jpg",
    cell: {
      district: "Thị trấn Cà Mau",
      location: "Thị trấn Cà Mau",
      date: "Tháng 1 năm 1930",
      founders: ["Lâm Thành Mậu"],
      members: "5 đảng viên",
      keyEvent: "Chi bộ đầu tiên của Cà Mau, ra đời ngay trong tháng Đảng Cộng sản Việt Nam thành lập",
    },
    story: {
      opening: "Miền đất cực Nam Tổ quốc — chi bộ đầu tiên ra đời cùng tháng với ngày thành lập Đảng.",
      bullets: [
        "Tháng 1/1930: 5 đảng viên lập chi bộ đầu tiên tại thị trấn Cà Mau, Lâm Thành Mậu làm Bí thư",
        "Tháng 2/1930: thêm chi bộ An Nam Cộng sản Đảng tại làng Phong Thạnh, Nguyễn Văn Uông làm Bí thư",
        "Chi bộ Phong Thạnh sau này cũng được vùng Bạc Liêu lân cận ghi nhận trong lịch sử Đảng bộ của mình",
      ],
    },
  },
  {
    id: "bac-lieu", name: "Bạc Liêu", month: "2/1930", order: 62, year: 1930,
    lon: 105.485, lat: 9.312,
    image: "https://www.congtubaclieu.com.vn/wp-content/uploads/sites/86/2025/04/IMG_4564-2200x1200.jpg",
    cell: {
      district: "Huyện Đông Hải",
      location: "Làng Phong Thạnh (nay xã Long Điền)",
      date: "Tháng 2 năm 1930",
      founders: ["Nguyễn Văn Uông"],
      members: "3 đảng viên",
      keyEvent: "Chi bộ Phong Thạnh — di tích lịch sử quốc gia, nơi treo cờ búa liềm trong cuộc biểu tình 1/5/1930",
    },
    story: {
      opening: "Xứ công tử Bạc Liêu — chi bộ Phong Thạnh treo cờ đỏ búa liềm ngay trong ngày Quốc tế Lao động 1930.",
      bullets: [
        "Tháng 2/1930: 3 đảng viên lập chi bộ tại làng Phong Thạnh, Nguyễn Văn Uông làm Bí thư",
        "1/5/1930: chi bộ lãnh đạo biểu tình treo cờ búa liềm nhân ngày Quốc tế Lao động",
        "Di tích được công nhận Di tích lịch sử quốc gia năm 2011",
      ],
    },
  },
  {
    id: "ha-giang", name: "Hà Giang", month: "25/12/1945", order: 1, year: 1945,
    lon: 104.977, lat: 22.768,
    image: "https://owa.bestprice.vn/images/articles/uploads/15-dia-diem-du-lich-ha-giang-check-in-dep-quen-loi-ve-60659761db9cc.jpg",
    cell: {
      district: "Tỉnh Hà Giang",
      location: "Đảng bộ tỉnh",
      date: "25 tháng 12 năm 1945",
      founders: ["Chưa xác minh được danh tính cụ thể"],
      members: "Không có số liệu chi bộ ghi nhận trước 1945",
      keyEvent: "Đảng bộ tỉnh Hà Giang chính thức thành lập sau Cách mạng Tháng Tám",
    },
    story: {
      opening: "Cực Bắc địa đầu Tổ quốc — vùng đất xa xôi nhất, nơi tổ chức Đảng cũng đến muộn nhất.",
      bullets: [
        "Trước 1945, khu vực Bắc Quang (giáp Tuyên Quang) từng có dấu vết hoạt động của Lê Hồng Phong khoảng năm 1933",
        "25/12/1945: Đảng bộ tỉnh Hà Giang chính thức thành lập, sau thắng lợi Cách mạng Tháng Tám",
        "Hà Giang là một trong những tỉnh miền núi phía Bắc có tổ chức Đảng muộn nhất cả nước",
      ],
    },
  },
];

// Sort by narrative order (north → south sweep) once, used everywhere below.
PROVINCES.sort((a, b) => a.order - b.order);

// Parses the free-text Vietnamese founding date (cell.date, e.g. "Cuối tháng 11 năm 1929",
// "23 tháng 2 năm 1930", "Giữa năm 1933 (15/6/1933)") into a sortable day-resolution number.
// Falls back to the coarse `year` field when no day/month can be extracted.
function parseVNDateRank(text: string, fallbackYear: number): number {
  const paren = text.match(/\((\d{1,2})\/(\d{1,2})\/(\d{4})\)/);
  if (paren) return Number(paren[3]) * 372 + Number(paren[2]) * 31 + Number(paren[1]);

  const slash = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) return Number(slash[3]) * 372 + Number(slash[2]) * 31 + Number(slash[1]);

  const fullDate = text.match(/(\d{1,2})\s*th[aá]ng\s*(\d{1,2})\s*(?:năm)?\s*(\d{4})/i);
  if (fullDate) return Number(fullDate[3]) * 372 + Number(fullDate[2]) * 31 + Number(fullDate[1]);

  const monthOnly = text.match(/th[aá]ng\s*(\d{1,2})\s*(?:năm)?\s*(\d{4})/i);
  if (monthOnly) {
    const day = /cuối/i.test(text) ? 25 : /đầu/i.test(text) ? 5 : 15;
    return Number(monthOnly[2]) * 372 + Number(monthOnly[1]) * 31 + day;
  }

  const yearOnly = text.match(/(\d{4})/);
  if (yearOnly) {
    const month = /cuối/i.test(text) ? 11 : /đầu/i.test(text) ? 2 : 6;
    return Number(yearOnly[1]) * 372 + month * 31 + 15;
  }

  return fallbackYear * 372 + 6 * 31 + 15;
}

// Chronological sequence (earliest chi bộ first) — drives autoplay and prev/next navigation.
const PROVINCES_CHRONO = [...PROVINCES]
  .map((p) => ({ p, rank: parseVNDateRank(p.cell.date, p.year) }))
  .sort((a, b) => a.rank - b.rank || a.p.order - b.p.order)
  .map(({ p }) => p);

// ── Regional grouping (GSO 6-region classification, north → south) ────────────

const REGION_ORDER = [
  "Trung du & miền núi phía Bắc",
  "Đồng bằng sông Hồng",
  "Bắc Trung Bộ & Duyên hải miền Trung",
  "Tây Nguyên",
  "Đông Nam Bộ",
  "Đồng bằng sông Cửu Long",
] as const;

const REGION_MAP: Record<string, (typeof REGION_ORDER)[number]> = {
  "ha-giang": "Trung du & miền núi phía Bắc", "cao-bang": "Trung du & miền núi phía Bắc",
  "bac-kan": "Trung du & miền núi phía Bắc", "tuyen-quang": "Trung du & miền núi phía Bắc",
  "lao-cai": "Trung du & miền núi phía Bắc", "yen-bai": "Trung du & miền núi phía Bắc",
  "thai-nguyen": "Trung du & miền núi phía Bắc", "lang-son": "Trung du & miền núi phía Bắc",
  "bac-giang": "Trung du & miền núi phía Bắc", "phu-tho": "Trung du & miền núi phía Bắc",
  "dien-bien": "Trung du & miền núi phía Bắc", "lai-chau": "Trung du & miền núi phía Bắc",
  "son-la": "Trung du & miền núi phía Bắc", "hoa-binh": "Trung du & miền núi phía Bắc",

  "ha-noi": "Đồng bằng sông Hồng", "vinh-phuc": "Đồng bằng sông Hồng",
  "bac-ninh": "Đồng bằng sông Hồng", "quang-ninh": "Đồng bằng sông Hồng",
  "hai-duong": "Đồng bằng sông Hồng", "hai-phong": "Đồng bằng sông Hồng",
  "hung-yen": "Đồng bằng sông Hồng", "thai-binh": "Đồng bằng sông Hồng",
  "ha-nam": "Đồng bằng sông Hồng", "nam-dinh": "Đồng bằng sông Hồng",
  "ninh-binh": "Đồng bằng sông Hồng",

  "thanh-hoa": "Bắc Trung Bộ & Duyên hải miền Trung", "nghe-an": "Bắc Trung Bộ & Duyên hải miền Trung",
  "ha-tinh": "Bắc Trung Bộ & Duyên hải miền Trung", "quang-binh": "Bắc Trung Bộ & Duyên hải miền Trung",
  "quang-tri": "Bắc Trung Bộ & Duyên hải miền Trung", "hue": "Bắc Trung Bộ & Duyên hải miền Trung",
  "da-nang": "Bắc Trung Bộ & Duyên hải miền Trung", "quang-nam": "Bắc Trung Bộ & Duyên hải miền Trung",
  "quang-ngai": "Bắc Trung Bộ & Duyên hải miền Trung", "binh-dinh": "Bắc Trung Bộ & Duyên hải miền Trung",
  "phu-yen": "Bắc Trung Bộ & Duyên hải miền Trung", "khanh-hoa": "Bắc Trung Bộ & Duyên hải miền Trung",
  "ninh-thuan": "Bắc Trung Bộ & Duyên hải miền Trung", "binh-thuan": "Bắc Trung Bộ & Duyên hải miền Trung",

  "kon-tum": "Tây Nguyên", "gia-lai": "Tây Nguyên", "dak-lak": "Tây Nguyên",
  "dak-nong": "Tây Nguyên", "lam-dong": "Tây Nguyên",

  "sai-gon": "Đông Nam Bộ", "ba-ria-vung-tau": "Đông Nam Bộ", "binh-duong": "Đông Nam Bộ",
  "binh-phuoc": "Đông Nam Bộ", "dong-nai": "Đông Nam Bộ", "tay-ninh": "Đông Nam Bộ",

  "long-an": "Đồng bằng sông Cửu Long", "my-tho": "Đồng bằng sông Cửu Long",
  "ben-tre": "Đồng bằng sông Cửu Long", "vinh-long": "Đồng bằng sông Cửu Long",
  "tra-vinh": "Đồng bằng sông Cửu Long", "can-tho": "Đồng bằng sông Cửu Long",
  "soc-trang": "Đồng bằng sông Cửu Long", "an-giang": "Đồng bằng sông Cửu Long",
  "kien-giang": "Đồng bằng sông Cửu Long", "dong-thap": "Đồng bằng sông Cửu Long",
  "hau-giang": "Đồng bằng sông Cửu Long", "bac-lieu": "Đồng bằng sông Cửu Long",
  "ca-mau": "Đồng bằng sông Cửu Long",
};

// One representative province photo per region — used to turn the region
// ranking into an image gallery instead of a bare bar chart.
const REGION_HERO: Record<(typeof REGION_ORDER)[number], string> = {
  "Trung du & miền núi phía Bắc": "cao-bang",
  "Đồng bằng sông Hồng": "ninh-binh",
  "Bắc Trung Bộ & Duyên hải miền Trung": "hue",
  "Tây Nguyên": "dak-lak",
  "Đông Nam Bộ": "sai-gon",
  "Đồng bằng sông Cửu Long": "can-tho",
};

// ── Stats Overview ────────────────────────────────────────────────────────────

function StatTile({
  value, label, sub, icon: Icon, color, image, imageAlt,
}: {
  value: string; label: string; sub?: string;
  icon: ComponentType<{ size?: number; color?: string }>; color: string;
  image?: string; imageAlt?: string;
}) {
  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.25 }}
      className="group relative px-6 py-8 overflow-hidden" style={{ border: "1px solid #3C2E1C", borderRadius: "2px", background: "rgba(255,255,255,0.015)" }}>
      {image && (
        <>
          <img src={image} alt={imageAlt ?? ""} loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            style={{ filter: "sepia(0.6) contrast(1.05) brightness(0.35)" }} />
          <div className="absolute inset-0" style={{
            background: "linear-gradient(to top, rgba(23,16,8,0.97), rgba(23,16,8,0.75) 55%, rgba(23,16,8,0.55))",
          }} />
        </>
      )}
      <div className="absolute top-0 left-0 right-0 animate-pulse-glow" style={{ height: "3px", background: color, "--glow-color": `${color}88` } as CSSProperties} />
      <div className="relative mb-5 flex items-center justify-center flex-shrink-0 rounded-full transition-transform duration-300 group-hover:scale-110"
        style={{ width: "44px", height: "44px", background: "rgba(255,255,255,0.04)", border: `1px solid ${color}55` }}>
        <Icon size={20} color={color} />
      </div>
      <div className="relative" style={{ fontFamily: "Playfair Display", fontSize: "clamp(30px,3.6vw,42px)", fontWeight: 800, color: "#F0E6C8" }}>
        {value}
      </div>
      <div className="relative mt-2.5" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#A08C6E", letterSpacing: "0.02em" }}>
        {label}
      </div>
      {sub && (
        <div className="relative mt-1.5" style={{ fontFamily: "Be Vietnam Pro", fontSize: "12px", color: "#5E4830" }}>
          {sub}
        </div>
      )}
    </motion.div>
  );
}

function EraLegend() {
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-1.5">
        <div className="w-2 h-2 rounded-full" style={{ background: ERA_COLORS.early.solid }} />
        <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11.5px", color: "#7C6248" }}>1929–1930</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="w-2 h-2 rounded-full" style={{ background: ERA_COLORS.later.solid }} />
        <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11.5px", color: "#7C6248" }}>Sau 1930</span>
      </div>
    </div>
  );
}

// Đảng viên qua các mốc — số liệu công bố chính thức tại từng thời điểm/kỳ Đại hội.
// Nguồn: Báo Quân đội nhân dân (1930, 1945); Văn kiện Đại hội II (1951), IV (1976), VI (1986), XIII (2021).
interface MembershipPoint { year: number; count: number; label: string; short: string }
const MEMBERSHIP_GROWTH: MembershipPoint[] = [
  { year: 1930, count: 565, label: "Vừa hợp nhất thành Đảng Cộng sản Việt Nam", short: "Vừa hợp nhất" },
  { year: 1945, count: 5000, label: "Trước Tổng khởi nghĩa Cách mạng Tháng Tám", short: "Trước CMT8" },
  { year: 1951, count: 766349, label: "Đại hội II — đổi tên Đảng Lao động Việt Nam", short: "Đại hội II" },
  { year: 1976, count: 1553500, label: "Sau ngày đất nước thống nhất", short: "Thống nhất đất nước" },
  { year: 1986, count: 1900000, label: "Đại hội VI — mở đầu công cuộc Đổi mới", short: "Đại hội VI" },
  { year: 2021, count: 5300000, label: "Đại hội XIII", short: "Đại hội XIII" },
];

function formatMembers(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")} triệu`;
  return n.toLocaleString("vi-VN");
}

// One representative province photo per milestone — decorative backdrop, not a
// literal depiction of the event (Party milestones aren't tied to one province).
const MEMBERSHIP_HERO: Record<number, string> = {
  1930: "ha-tinh",
  1945: "gia-lai",
  1951: "tuyen-quang",
  1976: "sai-gon",
  1986: "hai-phong",
  2021: "da-nang",
};

// 5-year periods — replaces a bare per-year chart (mostly-empty bars after 1930's wave)
// with a shape that reads cleanly at a glance.
const PERIODS = [
  { label: "1929–1930", from: 1929, to: 1930 },
  { label: "1931–1935", from: 1931, to: 1935 },
  { label: "1936–1940", from: 1936, to: 1940 },
  { label: "1941–1945", from: 1941, to: 1945 },
  { label: "1946–1949", from: 1946, to: 1949 },
] as const;

// One representative province photo per period — turns the period bar chart
// into an image strip instead of a bare chart.
const PERIOD_HERO: Record<(typeof PERIODS)[number]["label"], string> = {
  "1929–1930": "quang-ninh",
  "1931–1935": "ba-ria-vung-tau",
  "1936–1940": "tuyen-quang",
  "1941–1945": "ha-giang",
  "1946–1949": "dien-bien",
};

function StatsSection({ provinces }: { provinces: Province[] }) {
  const stats = useMemo(() => {
    const totalCount = provinces.length;
    const early1930Count = provinces.filter((p) => p.year <= 1930).length;
    const pct = Math.round((early1930Count / totalCount) * 100);
    const earliestYear = Math.min(...provinces.map((p) => p.year));
    const latestRealYear = Math.max(...provinces.filter((p) => p.year < 2000).map((p) => p.year));

    const provinceById = new Map(provinces.map((p) => [p.id, p]));

    const periodData = PERIODS.map((p) => ({
      label: p.label,
      count: provinces.filter((pr) => pr.year >= p.from && pr.year <= p.to).length,
      isEarly: p.to <= 1930,
      hero: provinceById.get(PERIOD_HERO[p.label])!,
    }));

    const outlierCount = provinces.filter((p) => p.year >= 2000).length;

    const buckets = Object.fromEntries(REGION_ORDER.map((r) => [r, { early: 0, later: 0 }])) as Record<
      (typeof REGION_ORDER)[number], { early: number; later: number }
    >;
    provinces.forEach((p) => {
      const region = REGION_MAP[p.id];
      if (!region) return;
      if (p.year <= 1930) buckets[region].early++; else buckets[region].later++;
    });
    const regionData = REGION_ORDER.map((region) => ({
      region, ...buckets[region], total: buckets[region].early + buckets[region].later,
    }))
      .map((r) => ({ ...r, pct: Math.round((r.early / r.total) * 100), hero: provinceById.get(REGION_HERO[r.region])! }))
      .sort((a, b) => b.pct - a.pct);

    const leadingRegion = regionData[0];
    const laggingRegion = regionData[regionData.length - 1];
    const gapPct = leadingRegion.pct - laggingRegion.pct;

    const membershipData = MEMBERSHIP_GROWTH.map((d) => ({
      ...d, hero: provinceById.get(MEMBERSHIP_HERO[d.year])!,
    }));

    return {
      totalCount, early1930Count, pct, earliestYear, latestRealYear, periodData, outlierCount,
      regionData, leadingRegion, laggingRegion, gapPct, membershipData,
    };
  }, [provinces]);

  return (
    <section id="stats" className="relative py-28 px-6" style={{ borderTop: "1px solid #2A1F13" }}>
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }} viewport={{ once: true, amount: 0.4 }} className="text-center mb-16">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-[#C41E3A]/60" />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.4em", textTransform: "uppercase", color: "#C9A84C" }}>
              So sánh vùng miền
            </span>
            <div className="h-px w-12 bg-[#C41E3A]/60" />
          </div>
          <h2 className="mb-5" style={{ fontFamily: "Playfair Display", fontSize: "clamp(30px,5vw,48px)", fontWeight: 800, color: "#F0E6C8" }}>
            Đồng Bằng Đi Trước, Núi Rừng Về Sau
          </h2>
          <p className="mx-auto max-w-2xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "16px", color: "#8A7256" }}>
            Nơi có nhà máy, bến cảng, đồn điền có Đảng ngay 1929–1930.
            {" "}{stats.laggingRegion.region} phải đợi đến kháng chiến mới lần lượt có chi bộ.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-24">
          <StatTile icon={Trophy} color={ERA_COLORS.early.solid}
            image={stats.leadingRegion.hero.image} imageAlt={stats.leadingRegion.hero.name}
            value={`${stats.leadingRegion.pct}%`} label={`${stats.leadingRegion.region} đi đầu`}
            sub={`${stats.leadingRegion.early}/${stats.leadingRegion.total} tỉnh có Đảng ngay 1929–1930`} />
          <StatTile icon={Mountain} color={ERA_COLORS.later.solid}
            image={stats.laggingRegion.hero.image} imageAlt={stats.laggingRegion.hero.name}
            value={`${stats.laggingRegion.pct}%`} label={`${stats.laggingRegion.region} về sau`}
            sub={`Chỉ ${stats.laggingRegion.early}/${stats.laggingRegion.total} tỉnh kịp làn sóng đầu`} />
          <StatTile icon={Percent} color={ERA_COLORS.early.solid}
            image={stats.periodData[0].hero.image} imageAlt={stats.periodData[0].hero.name}
            value={`${stats.gapPct} điểm %`} label="Khoảng cách vùng miền" sub="Chênh lệch tỷ lệ lớn nhất cả nước" />
          <StatTile icon={Clock} color={ERA_COLORS.later.solid}
            image={stats.periodData[stats.periodData.length - 1].hero.image}
            imageAlt={stats.periodData[stats.periodData.length - 1].hero.name}
            value={String(stats.latestRealYear)} label="Năm muộn nhất" sub="Lai Châu, Điện Biên — gần 2 thập niên sau" />
        </div>

        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-3">
          <h3 style={{ fontFamily: "Playfair Display", fontSize: "22px", color: "#F0E6C8" }}>
            Số tỉnh lập chi bộ theo giai đoạn
          </h3>
          <EraLegend />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {stats.periodData.map((d, i) => (
            <motion.div key={d.label} initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -5 }} transition={{ duration: 0.5, delay: (i % 6) * 0.05 }} viewport={{ once: true, amount: 0.4 }}
              className="group relative overflow-hidden"
              style={{ border: "1px solid #3C2E1C", borderRadius: "2px", aspectRatio: "4 / 3" }}>
              <img src={d.hero.image} alt={d.hero.name} loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                style={{ filter: "sepia(0.6) contrast(1.05) brightness(0.5)" }} />
              <div className="absolute inset-0" style={{
                background: "linear-gradient(to top, rgba(23,16,8,0.96), rgba(23,16,8,0.2) 60%, rgba(23,16,8,0.05))",
              }} />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div style={{
                  fontFamily: "Playfair Display", fontSize: "34px", fontWeight: 800,
                  color: d.isEarly ? ERA_COLORS.early.solid : ERA_COLORS.later.solid,
                }}>
                  {d.count}
                </div>
                <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "14px", color: "#F0E6C8" }}>{d.label}</div>
                <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "11.5px", color: "#A08C6E", marginTop: "3px" }}>
                  {d.hero.name}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        {stats.outlierCount > 0 && (
          <p className="mt-4 text-center" style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#5E4830" }}>
            * Không tính {stats.outlierCount} tỉnh tách sau 2000 (Đắk Nông, Hậu Giang) — mốc tách tỉnh hành chính, không phải ngày lập chi bộ.
          </p>
        )}

        <div className="mt-24 mb-7">
          <h3 style={{ fontFamily: "Playfair Display", fontSize: "22px", color: "#F0E6C8" }}>
            Xếp hạng vùng miền — ai đi trước, ai theo sau
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
          {stats.regionData.map((r, i) => (
            <motion.div key={r.region} initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -5 }} transition={{ duration: 0.5, delay: (i % 6) * 0.05 }} viewport={{ once: true, amount: 0.4 }}
              className="group relative overflow-hidden"
              style={{ border: "1px solid #3C2E1C", borderRadius: "2px", aspectRatio: "4 / 5" }}>
              <img src={r.hero.image} alt={r.hero.name} loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                style={{ filter: "sepia(0.6) contrast(1.05) brightness(0.55)" }} />
              <div className="absolute inset-0" style={{
                background: "linear-gradient(to top, rgba(23,16,8,0.96), rgba(23,16,8,0.25) 60%, rgba(23,16,8,0.05))",
              }} />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div style={{
                  fontFamily: "Playfair Display", fontSize: "clamp(30px,4vw,42px)", fontWeight: 800,
                  color: r.pct >= 50 ? ERA_COLORS.early.solid : ERA_COLORS.later.solid,
                }}>
                  {r.pct}%
                </div>
                <div style={{ fontFamily: "Playfair Display", fontSize: "18px", color: "#F0E6C8", lineHeight: 1.3 }}>
                  {r.region}
                </div>
                <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "12px", color: "#A08C6E", marginTop: "5px" }}>
                  {r.hero.name} · {r.early}/{r.total} tỉnh 1929–30
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-24 mb-7">
          <h3 style={{ fontFamily: "Playfair Display", fontSize: "22px", color: "#F0E6C8" }}>
            Đảng viên qua các mốc lịch sử
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {stats.membershipData.map((d, i) => (
            <motion.div key={d.year} initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -5 }} transition={{ duration: 0.5, delay: (i % 6) * 0.05 }} viewport={{ once: true, amount: 0.4 }}
              className="group relative overflow-hidden"
              style={{ border: "1px solid #3C2E1C", borderRadius: "2px", aspectRatio: "4 / 3" }}>
              <img src={d.hero.image} alt={d.hero.name} loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                style={{ filter: "sepia(0.6) contrast(1.05) brightness(0.5)" }} />
              <div className="absolute inset-0" style={{
                background: "linear-gradient(to top, rgba(23,16,8,0.96), rgba(23,16,8,0.2) 60%, rgba(23,16,8,0.05))",
              }} />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div style={{ fontFamily: "Playfair Display", fontSize: "28px", fontWeight: 800, color: ERA_COLORS.later.solid }}>
                  {formatMembers(d.count)}
                </div>
                <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "14px", color: "#F0E6C8" }}>{d.year}</div>
                <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "11.5px", color: "#A08C6E", marginTop: "3px" }}>
                  {d.short}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        <p className="mt-4 text-center" style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#5E4830" }}>
          * Số liệu tại các mốc công bố chính thức, ảnh minh họa mang tính biểu tượng.
        </p>

        <table className="sr-only">
          <caption>Số đảng viên qua các mốc lịch sử</caption>
          <thead><tr><th>Năm</th><th>Số đảng viên</th><th>Bối cảnh</th></tr></thead>
          <tbody>
            {MEMBERSHIP_GROWTH.map((d) => (
              <tr key={d.year}><td>{d.year}</td><td>{d.count}</td><td>{d.label}</td></tr>
            ))}
          </tbody>
        </table>

        <table className="sr-only">
          <caption>Số tỉnh lập chi bộ Đảng theo giai đoạn</caption>
          <thead><tr><th>Giai đoạn</th><th>Số tỉnh</th></tr></thead>
          <tbody>
            {stats.periodData.map((d) => (<tr key={d.label}><td>{d.label}</td><td>{d.count}</td></tr>))}
          </tbody>
        </table>
        <table className="sr-only">
          <caption>Số tỉnh lập chi bộ Đảng theo vùng</caption>
          <thead><tr><th>Vùng</th><th>1929–1930</th><th>Sau 1930</th><th>Tổng</th></tr></thead>
          <tbody>
            {stats.regionData.map((d) => (
              <tr key={d.region}><td>{d.region}</td><td>{d.early}</td><td>{d.later}</td><td>{d.total}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Historical Figures: nhân vật xuất hiện ở nhiều tỉnh ────────────────────────

interface HistoricalFigure {
  id: string;
  name: string;
  callName: string; // tên gọi (từ cuối), dùng làm chữ cái viết tắt trên bia khi không có ảnh
  years: string; // năm sinh–năm mất/hy sinh
  role: string;
  bio: string;
  provinceIds: string[];
  portrait?: string;
}

// Portrait photos sourced from Wikimedia Commons (public domain / CC-BY, verified before use).
const HISTORICAL_FIGURES: HistoricalFigure[] = [
  {
    id: "tran-phu",
    name: "Trần Phú",
    callName: "Phú",
    years: "1904–1931",
    role: "Tổng Bí thư đầu tiên của Đảng (10/1930–1931)",
    bio: "Sinh tại Đức Thọ, Hà Tĩnh, ông sang Liên Xô học tại Đại học Phương Đông trước khi về nước năm 1930, trực tiếp soạn thảo Luận cương chính trị tháng 10/1930 — văn kiện xác định đường lối cách mạng đầu tiên của Đảng. Tại Hội nghị Trung ương lần thứ nhất (10/1930), ông được bầu làm Tổng Bí thư đầu tiên của Đảng Cộng sản Đông Dương. Bị thực dân Pháp bắt tại Sài Gòn tháng 4/1931, ông hy sinh trong nhà tù ngày 6/9/1931 khi mới 27 tuổi, để lại lời nhắn \"Hãy giữ vững chí khí chiến đấu\".",
    provinceIds: ["ha-tinh", "sai-gon"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Tran_Phu.gif/250px-Tran_Phu.gif",
  },
  {
    id: "nguyen-van-cu",
    name: "Nguyễn Văn Cừ",
    callName: "Cừ",
    years: "1912–1941",
    role: "Tổng Bí thư thứ 4 (1938–1940)",
    bio: "Sinh tại Bắc Ninh, chỉ 20 ngày sau khi Đảng ra đời, ông về Mạo Khê gây dựng chi bộ vùng mỏ đầu tiên, rồi tiếp tục xây dựng cơ sở tại Hà Nội. Từng nhiều lần bị bắt giam, ông viết tác phẩm \"Tự chỉ trích\" (1939) nhìn thẳng vào sai lầm để chấn chỉnh Đảng. Từ người thợ mỏ trở thành Tổng Bí thư ở tuổi 26, ông bị Pháp xử bắn tại Hóc Môn năm 1941 cùng nhiều đồng chí sau khởi nghĩa Nam Kỳ.",
    provinceIds: ["quang-ninh", "ha-noi"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/b/b0/Nguyen_Van_Cu.gif",
  },
  {
    id: "hoang-van-thu",
    name: "Hoàng Văn Thụ",
    callName: "Thụ",
    years: "1909–1944",
    role: "Ủy viên Thường vụ Trung ương, Bí thư Xứ ủy Bắc Kỳ",
    bio: "Người con xứ Lạng trở về quê hương gây dựng chi bộ Thụy Hùng, rồi tiếp tục thắp lửa ở Hà Nội và Vĩnh Phúc. Bị mật thám Pháp bắt năm 1943, trước giờ bị xử bắn ông để lại câu nói nổi tiếng về con đường cách mạng của thanh niên. Ông hy sinh năm 1944 tại trường bắn Tương Mai, Hà Nội, khi mới 35 tuổi.",
    provinceIds: ["lang-son", "ha-noi", "vinh-phuc"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/2/21/Ho%C3%A0ng_V%C4%83n_Th%E1%BB%A5.JPG",
  },
  {
    id: "ngo-gia-tu",
    name: "Ngô Gia Tự",
    callName: "Tự",
    years: "1908–1935",
    role: "Ủy viên Trung ương phụ trách Nam Kỳ",
    bio: "Từ hội nghị núi Lim lập Đảng bộ Bắc Ninh - Bắc Giang năm 1929, ông là một trong những người sáng lập Đông Dương Cộng sản Đảng, sau đó được Trung ương cử vào Nam Kỳ trực tiếp chỉ đạo xây dựng chi bộ Sài Gòn - Ba Son. Bị bắt năm 1930 và đày ra Côn Đảo, ông mất tích trên biển năm 1935 khi cùng các đồng chí vượt ngục bằng thuyền.",
    provinceIds: ["bac-ninh", "bac-giang", "sai-gon"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/9/95/Portrait_of_Ng%C3%B4_Gia_T%E1%BB%B1.jpg",
  },
  {
    id: "nguyen-phong-sac",
    name: "Nguyễn Phong Sắc",
    callName: "Sắc",
    years: "1902–1931",
    role: "Ủy viên Trung ương, Bí thư Xứ ủy Trung Kỳ",
    bio: "Trực tiếp về Nghệ An xây dựng cơ sở dưới bí danh \"Thịnh\", đồng thời tham gia gây dựng chi bộ Hà Nội. Là một trong những người lãnh đạo trực tiếp cao trào Xô viết Nghệ-Tĩnh 1930–1931 — đỉnh cao của phong trào cách mạng những năm đầu Đảng cầm quyền. Ông bị thực dân Pháp bắt và xử bắn tại Vinh năm 1931, khi mới 29 tuổi.",
    provinceIds: ["ha-noi", "nghe-an"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/c/ca/Portrait_of_Nguy%E1%BB%85n_Phong_S%E1%BA%AFc_%281902-1931%29.jpg",
  },
  {
    id: "ha-huy-tap",
    name: "Hà Huy Tập",
    callName: "Tập",
    years: "1906–1941",
    role: "Tổng Bí thư thứ 3 (1936–1938)",
    bio: "Thầy giáo trẻ người Hà Tĩnh, cùng học trò gây dựng chi bộ và Đảng bộ tỉnh Khánh Hòa chỉ 21 ngày sau khi Đảng ra đời. Từng sang Liên Xô học tại Đại học Phương Đông trước khi trở về nước, ông là người viết bản thảo lịch sử đầu tiên của phong trào cộng sản Đông Dương. Bị bắt năm 1938, ông bị xử bắn tại Hóc Môn năm 1941 cùng Nguyễn Văn Cừ.",
    provinceIds: ["khanh-hoa"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Ha_Huy_Tap.jpg/250px-Ha_Huy_Tap.jpg",
  },
  {
    id: "le-hong-phong",
    name: "Lê Hồng Phong",
    callName: "Phong",
    years: "1902–1942",
    role: "Tổng Bí thư thứ hai của Đảng — người đầu tiên do một Đại hội Đảng bầu ra (Đại hội I, 1935)",
    bio: "Người Nghệ An từng học quân sự và chính trị tại Liên Xô, tham gia xây dựng chi bộ Ba Son - Sài Gòn từ những ngày đầu. Sau khi Tổng Bí thư đầu tiên của Đảng — Trần Phú — hy sinh (1931) và tổ chức trong nước gần như tan vỡ vì khủng bố trắng, ông được bầu làm Tổng Bí thư tại Đại hội I ở Ma Cao (1935), mở đầu hành trình 14 kỳ Đại hội của Đảng. Chồng của nữ chiến sĩ cách mạng Nguyễn Thị Minh Khai, ông bị Pháp bắt nhiều lần và hy sinh tại Côn Đảo năm 1942, đúng ngày sinh nhật tuổi 40.",
    provinceIds: ["sai-gon"],
    portrait: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Le_Hong_Phong.gif/250px-Le_Hong_Phong.gif",
  },
];

function FiguresSection({ onSelectProvince }: { onSelectProvince: (id: string) => void }) {
  return (
    <section id="figures" className="relative py-28 px-6" style={{ background: "#140E07", borderBottom: "1px solid #2A1F13" }}>
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }} viewport={{ once: true, amount: 0.4 }} className="text-center mb-16">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-[#C9A84C]/60" />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.4em", textTransform: "uppercase", color: "#C9A84C" }}>
              Nhân vật lịch sử
            </span>
            <div className="h-px w-12 bg-[#C9A84C]/60" />
          </div>
          <h2 className="mb-5" style={{ fontFamily: "Playfair Display", fontSize: "clamp(30px,5vw,48px)", fontWeight: 800, color: "#F0E6C8" }}>
            Những Người Gieo Lửa
          </h2>
          <p className="mx-auto max-w-2xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "16px", color: "#8A7256" }}>
            Nhiều người trong số họ không dừng chân ở một tỉnh — họ mang ngọn lửa cách mạng
            đi qua nhiều vùng đất, gây dựng hết chi bộ này đến chi bộ khác.
          </p>
        </motion.div>

        <div className="space-y-4">
          {HISTORICAL_FIGURES.map((f, i) => (
            <motion.div key={f.id} initial={{ opacity: 0, x: i % 2 === 0 ? -32 : 32 }} whileInView={{ opacity: 1, x: 0 }}
              whileHover={{ y: -4, borderColor: "#C41E3A99", background: "rgba(255,255,255,0.035)" }}
              transition={{ duration: 0.6, delay: (i % 6) * 0.05 }} viewport={{ once: true, amount: 0.3 }}
              className="group flex flex-col sm:flex-row gap-5" style={{ border: "1px solid #3C2E1C", borderRadius: "3px", padding: "22px", background: "rgba(255,255,255,0.02)" }}>
              {f.portrait ? (
                <img src={f.portrait} alt={f.name} loading="lazy"
                  className="flex-shrink-0 rounded-full animate-pulse-glow transition-transform duration-300 group-hover:scale-110" style={{
                    width: "80px", height: "80px", objectFit: "cover", border: "2px solid #C9A84C",
                    filter: "sepia(0.4) brightness(0.92) contrast(1.05)",
                    "--glow-color": "rgba(201,168,76,0.5)",
                  } as CSSProperties} />
              ) : (
                <div className="flex-shrink-0 flex items-center justify-center rounded-full animate-pulse-glow transition-transform duration-300 group-hover:scale-110" style={{
                  width: "80px", height: "80px", border: "2px solid #C9A84C",
                  fontFamily: "Playfair Display", fontSize: "32px", fontWeight: 800, color: "#C9A84C",
                  "--glow-color": "rgba(201,168,76,0.5)",
                } as CSSProperties}>
                  {f.callName.charAt(0)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <h3 style={{ fontFamily: "Playfair Display", fontSize: "20px", fontWeight: 700, color: "#F0E6C8" }}>
                    {f.name}
                  </h3>
                  <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "12px", color: "#5E4830" }}>
                    {f.years}
                  </span>
                </div>
                <div className="mt-1 mb-2.5" style={{ fontFamily: "Be Vietnam Pro", fontSize: "12px", letterSpacing: "0.05em", color: "#C41E3A" }}>
                  {f.role}
                </div>
                <p className="leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#9C8768" }}>
                  {f.bio}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {f.provinceIds.map((pid) => {
                    const p = PROVINCES.find((pp) => pp.id === pid);
                    if (!p) return null;
                    return (
                      <button key={pid} onClick={() => onSelectProvince(pid)}
                        className="px-2.5 py-1 border border-[#4A3826] hover:border-[#C41E3A] hover:text-[#F0E6C8] transition-colors"
                        style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#96826A", borderRadius: "2px" }}>
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Journey: hành trình sau 1930 (các kỳ Đại hội Đảng) ──────────────────────────

interface Congress {
  numeral: string;
  date: string;
  venue: string;
  secretary: string;
  highlight: string;
  portrait: string;
  context: string;
  bullets: string[];
}

// Official/documentary portraits of each elected leader, sourced from Wikimedia Commons.
const PORTRAITS = {
  tranPhu: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Tran_Phu.gif/250px-Tran_Phu.gif",
  leHongPhong: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Le_Hong_Phong.gif/250px-Le_Hong_Phong.gif",
  truongChinh: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Truong_Chinh_circa_1951.jpg/250px-Truong_Chinh_circa_1951.jpg",
  leDuan: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Le_Duan.jpg/250px-Le_Duan.jpg",
  nguyenVanLinh: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Nguyen_Van_Linh_1986.jpg/250px-Nguyen_Van_Linh_1986.jpg",
  doMuoi: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Do_Muoi_cropped.jpg/250px-Do_Muoi_cropped.jpg",
  leKhaPhieu: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Le_Kha_Phieu.JPG/250px-Le_Kha_Phieu.JPG",
  nongDucManh: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Nong_Duc_Manh_2010.jpg/250px-Nong_Duc_Manh_2010.jpg",
  nguyenPhuTrong: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Nguyen_Phu_Trong_HN2023.jpg/250px-Nguyen_Phu_Trong_HN2023.jpg",
  toLam: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/T%C3%B4_L%C3%A2m_20260519_%28cropped%29.jpg/250px-T%C3%B4_L%C3%A2m_20260519_%28cropped%29.jpg",
};

const PARTY_CONGRESSES: Congress[] = [
  {
    numeral: "0", date: "10/1930", venue: "Hương Cảng, Trung Quốc", secretary: "Trần Phú", portrait: PORTRAITS.tranPhu,
    highlight: "Tổng Bí thư đầu tiên của Đảng, thông qua Luận cương chính trị",
    context: "Đồng chí Trần Phú (1904–1931), quê Hà Tĩnh, được bổ sung vào Ban Chấp hành Trung ương lâm thời và trực tiếp soạn thảo Luận cương chính trị tháng 10/1930 — văn kiện xác định đường lối cách mạng của Đảng trong thời kỳ đầu. Tại Hội nghị lần thứ nhất Ban Chấp hành Trung ương Đảng (10/1930), Luận cương chính trị được thông qua và đồng chí được bầu làm Tổng Bí thư đầu tiên của Đảng.",
    bullets: [
      "Thông qua Luận cương chính trị tháng 10/1930 do Trần Phú soạn thảo",
      "Trần Phú được bầu làm Tổng Bí thư đầu tiên của Đảng Cộng sản Đông Dương",
      "Tháng 4/1931, bị thực dân Pháp bắt; hy sinh ngày 6/9/1931 ở tuổi 27, để lại lời nhắn \"Hãy giữ vững chí khí chiến đấu\"",
    ],
  },
  {
    numeral: "I", date: "27–31/3/1935", venue: "Ma Cao, Trung Quốc", secretary: "Lê Hồng Phong", portrait: PORTRAITS.leHongPhong,
    highlight: "Khôi phục hệ thống tổ chức Đảng sau thời kỳ khủng bố trắng 1930–1931",
    context: "Họp ở nước ngoài vì Đảng vừa trải qua cuộc khủng bố trắng của thực dân Pháp sau cao trào Xô viết Nghệ-Tĩnh, phần lớn tổ chức trong nước bị tan vỡ, nhiều cán bộ chủ chốt bị bắt hoặc hy sinh (Trần Phú — Tổng Bí thư đầu tiên của Đảng, bầu tại Hội nghị Trung ương 10/1930 — hy sinh năm 1931). Lê Hồng Phong là Tổng Bí thư thứ hai, đầu tiên do một Đại hội Đảng trực tiếp bầu ra.",
    bullets: [
      "Bầu Ban Chấp hành Trung ương mới, cử Lê Hồng Phong làm Tổng Bí thư thứ hai của Đảng",
      "Đề ra nhiệm vụ khôi phục hệ thống tổ chức Đảng và các đoàn thể quần chúng",
      "Thông qua Nghị quyết chính trị và Điều lệ Đảng sửa đổi",
    ],
  },
  {
    numeral: "II", date: "11–19/2/1951", venue: "Chiêm Hóa, Tuyên Quang", secretary: "Trường Chinh", portrait: PORTRAITS.truongChinh,
    highlight: "Đổi tên thành Đảng Lao động Việt Nam, ra hoạt động công khai",
    context: "Diễn ra giữa lúc cuộc kháng chiến chống thực dân Pháp bước vào giai đoạn quyết liệt, tại chiến khu Việt Bắc — đây là Đại hội đầu tiên được tổ chức ngay trên đất nước Việt Nam.",
    bullets: [
      "Đảng ra hoạt động công khai trở lại sau nhiều năm phải tuyên bố tự giải tán (1945) để bảo toàn lực lượng",
      "Thông qua Chính cương Đảng Lao động Việt Nam, xác định nhiệm vụ hoàn thành giải phóng dân tộc",
      "Bầu Trường Chinh làm Tổng Bí thư, Hồ Chí Minh làm Chủ tịch Đảng",
    ],
  },
  {
    numeral: "III", date: "5–10/9/1960", venue: "Hà Nội", secretary: "Lê Duẩn (Bí thư thứ nhất)", portrait: PORTRAITS.leDuan,
    highlight: "Đề ra nhiệm vụ song song: xây dựng CNXH ở miền Bắc, đấu tranh giải phóng miền Nam",
    context: "Tổ chức tại Hà Nội sau khi miền Bắc hoàn toàn giải phóng (1954) nhưng đất nước còn tạm chia làm hai miền theo Hiệp định Genève, đặt ra yêu cầu xác định chiến lược cách mạng cho từng miền.",
    bullets: [
      "Bầu Lê Duẩn làm Bí thư thứ nhất; Hồ Chí Minh tiếp tục giữ cương vị Chủ tịch Đảng",
      "Xác định cách mạng xã hội chủ nghĩa ở miền Bắc giữ vai trò quyết định nhất với cả nước",
      "Cách mạng dân tộc dân chủ nhân dân ở miền Nam giữ vai trò quyết định trực tiếp với sự nghiệp giải phóng miền Nam",
      "Thông qua kế hoạch 5 năm lần thứ nhất (1961–1965) xây dựng cơ sở vật chất CNXH ở miền Bắc",
    ],
  },
  {
    numeral: "IV", date: "14–20/12/1976", venue: "Hà Nội", secretary: "Lê Duẩn", portrait: PORTRAITS.leDuan,
    highlight: "Đổi tên thành Đảng Cộng sản Việt Nam sau ngày đất nước thống nhất",
    context: "Đại hội đầu tiên sau ngày đất nước hoàn toàn thống nhất (30/4/1975), khi cả nước cùng bước vào thời kỳ quá độ lên chủ nghĩa xã hội.",
    bullets: [
      "Đổi tên Đảng Lao động Việt Nam thành Đảng Cộng sản Việt Nam",
      "Đề ra đường lối xây dựng chủ nghĩa xã hội trong phạm vi cả nước",
      "Thông qua kế hoạch 5 năm 1976–1980 với mục tiêu công nghiệp hóa",
    ],
  },
  {
    numeral: "V", date: "27–31/3/1982", venue: "Hà Nội", secretary: "Lê Duẩn", portrait: PORTRAITS.leDuan,
    highlight: "Xác định chặng đường đầu của thời kỳ quá độ lên chủ nghĩa xã hội",
    context: "Diễn ra trong bối cảnh kinh tế đất nước gặp nhiều khó khăn nghiêm trọng sau chiến tranh và trong thời gian đầu duy trì cơ chế kế hoạch hóa tập trung, quan liêu, bao cấp.",
    bullets: [
      "Xác định chặng đường đầu tiên của thời kỳ quá độ gồm nhiều chặng nhỏ",
      "Coi nông nghiệp là mặt trận hàng đầu, kết hợp nông nghiệp với công nghiệp",
      "Những hạn chế trong nhận thức tại kỳ này đặt ra yêu cầu bức thiết phải đổi mới tư duy",
    ],
  },
  {
    numeral: "VI", date: "15–18/12/1986", venue: "Hà Nội", secretary: "Nguyễn Văn Linh", portrait: PORTRAITS.nguyenVanLinh,
    highlight: "Khởi xướng công cuộc Đổi mới toàn diện đất nước",
    context: "Diễn ra khi khủng hoảng kinh tế - xã hội trầm trọng (lạm phát phi mã, thiếu hàng hóa) buộc Đảng phải nhìn thẳng vào sự thật để tìm lối thoát.",
    bullets: [
      "Chủ trương \"nhìn thẳng vào sự thật, đánh giá đúng sự thật, nói rõ sự thật\"",
      "Khởi xướng đường lối Đổi mới toàn diện: kinh tế, chính trị, tư duy đối ngoại",
      "Chủ trương chuyển từ kinh tế kế hoạch hóa tập trung sang kinh tế hàng hóa nhiều thành phần",
    ],
  },
  {
    numeral: "VII", date: "24–27/6/1991", venue: "Hà Nội", secretary: "Đỗ Mười", portrait: PORTRAITS.doMuoi,
    highlight: "Thông qua Cương lĩnh xây dựng đất nước trong thời kỳ quá độ lên CNXH",
    context: "Diễn ra ngay trước thời điểm mô hình chủ nghĩa xã hội ở Liên Xô và Đông Âu sụp đổ, đặt ra yêu cầu khẳng định con đường đi lên CNXH của Việt Nam bằng một cương lĩnh riêng.",
    bullets: [
      "Thông qua Cương lĩnh xây dựng đất nước trong thời kỳ quá độ lên chủ nghĩa xã hội (Cương lĩnh 1991)",
      "Thông qua Chiến lược ổn định và phát triển kinh tế - xã hội đến năm 2000",
      "Xác định chủ nghĩa Mác - Lênin và tư tưởng Hồ Chí Minh là nền tảng tư tưởng của Đảng",
    ],
  },
  {
    numeral: "VIII", date: "28/6–1/7/1996", venue: "Hà Nội", secretary: "Đỗ Mười", portrait: PORTRAITS.doMuoi,
    highlight: "Đẩy mạnh công nghiệp hóa, hiện đại hóa đất nước",
    context: "Tổng kết 10 năm thực hiện đường lối Đổi mới, đánh giá đất nước đã ra khỏi khủng hoảng kinh tế - xã hội, chuyển sang thời kỳ phát triển mới.",
    bullets: [
      "Nhận định nước ta đã chuyển sang thời kỳ đẩy mạnh công nghiệp hóa, hiện đại hóa",
      "Đặt mục tiêu phấn đấu đến năm 2020 cơ bản trở thành nước công nghiệp",
      "Coi giáo dục - đào tạo, khoa học - công nghệ là quốc sách hàng đầu",
    ],
  },
  {
    numeral: "TW4", date: "12/1997 – 4/2001", venue: "Hà Nội (Hội nghị Trung ương 4, khóa VIII)", secretary: "Lê Khả Phiêu", portrait: PORTRAITS.leKhaPhieu,
    highlight: "Đẩy mạnh xây dựng, chỉnh đốn Đảng, chống quan liêu, tham nhũng",
    context: "Đồng chí Lê Khả Phiêu (1931–2020), quê Thanh Hóa, trưởng thành trong Quân đội nhân dân Việt Nam, mang quân hàm Thượng tướng, từng giữ chức Chủ nhiệm Tổng cục Chính trị. Tháng 12/1997, tại Hội nghị lần thứ tư Ban Chấp hành Trung ương Đảng khóa VIII, ông được bầu làm Tổng Bí thư, kế nhiệm đồng chí Đỗ Mười, và giữ chức vụ này đến tháng 4/2001 khi đồng chí Nông Đức Mạnh kế nhiệm.",
    bullets: [
      "Được bầu làm Tổng Bí thư giữa nhiệm kỳ khóa VIII, kế nhiệm Đỗ Mười",
      "Chú trọng xây dựng, chỉnh đốn Đảng, đấu tranh chống quan liêu, tham nhũng, lãng phí",
      "Tiếp tục thúc đẩy công cuộc đổi mới, công nghiệp hóa, hiện đại hóa đất nước",
    ],
  },
  {
    numeral: "IX", date: "19–22/4/2001", venue: "Hà Nội", secretary: "Nông Đức Mạnh", portrait: PORTRAITS.nongDucManh,
    highlight: "Bổ sung, phát triển Cương lĩnh 1991 cho thế kỷ XXI",
    context: "Đại hội đầu tiên của thế kỷ XXI, tổng kết chặng đường phát triển của đất nước và của Đảng qua thế kỷ XX.",
    bullets: [
      "Bổ sung, phát triển nhận thức về con đường đi lên CNXH của Việt Nam",
      "Chính thức xác định xây dựng nền kinh tế thị trường định hướng xã hội chủ nghĩa",
      "Đề ra Chiến lược phát triển kinh tế - xã hội 2001–2010",
    ],
  },
  {
    numeral: "X", date: "18–25/4/2006", venue: "Hà Nội", secretary: "Nông Đức Mạnh", portrait: PORTRAITS.nongDucManh,
    highlight: "Chủ trương chủ động, tích cực hội nhập kinh tế quốc tế sâu rộng",
    context: "Diễn ra khi Việt Nam đang trong giai đoạn đàm phán cuối để gia nhập Tổ chức Thương mại Thế giới (WTO, chính thức gia nhập tháng 1/2007).",
    bullets: [
      "Chủ trương chủ động, tích cực hội nhập kinh tế quốc tế sâu rộng hơn",
      "Cho phép đảng viên làm kinh tế tư nhân, kể cả kinh tế tư bản tư nhân",
      "Nhấn mạnh xây dựng, chỉnh đốn Đảng gắn liền với nhiệm vụ phát triển kinh tế",
    ],
  },
  {
    numeral: "XI", date: "12–19/1/2011", venue: "Hà Nội", secretary: "Nguyễn Phú Trọng", portrait: PORTRAITS.nguyenPhuTrong,
    highlight: "Thông qua Cương lĩnh xây dựng đất nước (bổ sung, phát triển năm 2011)",
    context: "Tổng kết 20 năm thực hiện Cương lĩnh 1991 và 25 năm thực hiện đường lối Đổi mới, trước những biến chuyển mới của tình hình thế giới và trong nước.",
    bullets: [
      "Thông qua Cương lĩnh xây dựng đất nước trong thời kỳ quá độ lên CNXH (bổ sung, phát triển năm 2011)",
      "Thông qua Chiến lược phát triển kinh tế - xã hội 2011–2020",
      "Xác định ba đột phá chiến lược: hoàn thiện thể chế, phát triển nguồn nhân lực, xây dựng kết cấu hạ tầng",
    ],
  },
  {
    numeral: "XII", date: "20–28/1/2016", venue: "Hà Nội", secretary: "Nguyễn Phú Trọng", portrait: PORTRAITS.nguyenPhuTrong,
    highlight: "Đẩy mạnh xây dựng, chỉnh đốn Đảng, phòng chống tham nhũng",
    context: "Diễn ra trong bối cảnh yêu cầu chỉnh đốn nội bộ Đảng và đấu tranh phòng, chống tham nhũng, lãng phí được đặt ra ngày càng cấp bách sau nhiều vụ việc nổi cộm.",
    bullets: [
      "Tiếp tục đẩy mạnh xây dựng, chỉnh đốn Đảng gắn với thực hiện Nghị quyết Trung ương 4 (khóa XI)",
      "Tăng cường đấu tranh phòng, chống tham nhũng, lãng phí, suy thoái tư tưởng chính trị, đạo đức, lối sống",
      "Đề ra mục tiêu phát triển nhanh, bền vững, nâng cao vị thế đất nước",
    ],
  },
  {
    numeral: "XIII", date: "25/1–1/2/2021", venue: "Hà Nội", secretary: "Nguyễn Phú Trọng", portrait: PORTRAITS.nguyenPhuTrong,
    highlight: "Xác định mục tiêu phát triển đất nước đến năm 2045",
    context: "Diễn ra trong bối cảnh đại dịch COVID-19 đang diễn biến phức tạp trên toàn cầu, giữa lúc Việt Nam chuẩn bị bước sang giai đoạn phát triển mới.",
    bullets: [
      "Xác định ba mốc phát triển: đến 2025, đến 2030 (kỷ niệm 100 năm thành lập Đảng) và đến 2045 (kỷ niệm 100 năm thành lập nước)",
      "Đặt mục tiêu đến năm 2045 trở thành nước phát triển, thu nhập cao",
      "Tiếp tục nhấn mạnh xây dựng, chỉnh đốn Đảng và hệ thống chính trị trong sạch, vững mạnh",
    ],
  },
  {
    numeral: "XIV", date: "19–23/1/2026", venue: "Hà Nội", secretary: "Tô Lâm", portrait: PORTRAITS.toLam,
    highlight: "\"Đoàn kết – Dân chủ – Kỷ cương – Đột phá – Phát triển\", hướng tới tầm nhìn 2045",
    context: "Được tổ chức với phương châm \"Đoàn kết – Dân chủ – Kỷ cương – Đột phá – Phát triển\", Đại hội tập trung đánh giá kết quả thực hiện Nghị quyết Đại hội XIII, xác định đường lối và mục tiêu phát triển đất nước giai đoạn 2026–2030, hướng tới tầm nhìn đến năm 2045. Ngày 23/1/2026, Ban Chấp hành Trung ương khóa XIV đã thống nhất tuyệt đối bầu đồng chí Tô Lâm tiếp tục giữ chức Tổng Bí thư.",
    bullets: [
      "Đánh giá kết quả thực hiện Nghị quyết Đại hội XIII, xác định mục tiêu phát triển 2026–2030",
      "Nhấn mạnh phát triển nhanh, bền vững, nâng cao đời sống nhân dân, tăng cường tự chủ chiến lược",
      "Bầu đồng chí Tô Lâm tiếp tục giữ chức Tổng Bí thư, kế nhiệm chính mình từ khóa XIII",
    ],
  },
];

function JourneySection() {
  const [openNumeral, setOpenNumeral] = useState<string | null>(null);

  return (
    <section id="journey" className="relative py-28 px-6" style={{ borderTop: "1px solid #2A1F13" }}>
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }} viewport={{ once: true, amount: 0.4 }} className="text-center mb-14">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-[#C9A84C]/60" />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.4em", textTransform: "uppercase", color: "#C9A84C" }}>
              Hành trình tiếp nối
            </span>
            <div className="h-px w-12 bg-[#C9A84C]/60" />
          </div>
          <h2 className="mb-5" style={{ fontFamily: "Playfair Display", fontSize: "clamp(30px,5vw,48px)", fontWeight: 800, color: "#F0E6C8" }}>
            14 Kỳ Đại Hội, Một Con Đường
          </h2>
          <p className="mx-auto max-w-2xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "16px", color: "#8A7256" }}>
            Từ hội nghị hợp nhất 1930 tới nay, mỗi kỳ Đại hội toàn quốc đánh dấu một bước ngoặt
            trong đường lối của Đảng — từ thời kỳ bí mật, hai cuộc kháng chiến, tới công cuộc Đổi mới.
          </p>
        </motion.div>

        <div className="space-y-5">
          {PARTY_CONGRESSES.map((c, i) => {
            const isOpen = openNumeral === c.numeral;
            return (
              <motion.div key={c.numeral} initial={{ opacity: 0, x: i % 2 === 0 ? -32 : 32 }} whileInView={{ opacity: 1, x: 0 }}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.5, delay: (i % 8) * 0.04 }} viewport={{ once: true, amount: 0.3 }}
                style={{
                  border: `1px solid ${isOpen ? "#C41E3A66" : "#3C2E1C"}`, borderRadius: "3px",
                  background: "rgba(255,255,255,0.02)", transition: "border-color 0.25s",
                }}>
                <button onClick={() => setOpenNumeral(isOpen ? null : c.numeral)}
                  className="group w-full flex flex-wrap md:flex-nowrap items-center gap-6 px-6 py-6 text-left hover:bg-white/[0.03] transition-colors">
                  <span className="transition-transform duration-300 group-hover:scale-110" style={{
                    fontFamily: "Playfair Display", fontSize: "46px", fontWeight: 800, width: "76px", flexShrink: 0,
                    color: isOpen ? "#C41E3A" : ERA_COLORS.later.solid, transition: "color 0.25s", lineHeight: 1,
                  }}>
                    {c.numeral}
                  </span>
                  <img src={c.portrait} alt={c.secretary} loading="lazy"
                    className="animate-pulse-glow transition-transform duration-300 group-hover:scale-110"
                    style={{
                      width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", flexShrink: 0,
                      border: `2px solid ${isOpen ? "#C41E3A" : "#C9A84C"}`, transition: "border-color 0.25s",
                      filter: "sepia(0.45) brightness(0.88) contrast(1.05)",
                      "--glow-color": isOpen ? "rgba(196,30,58,0.55)" : "rgba(201,168,76,0.45)",
                    } as CSSProperties} />
                  <div className="min-w-0" style={{ width: "260px", flexShrink: 0 }}>
                    <div className="truncate" style={{ fontFamily: "Playfair Display", fontSize: "21px", fontWeight: 700, color: "#F0E6C8" }}>
                      {c.secretary}
                    </div>
                    <div className="truncate mt-1.5" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#9C8768" }}>
                      {c.date} · {c.venue}
                    </div>
                  </div>
                  <span className="hidden md:block flex-1" style={{ fontFamily: "Playfair Display", fontSize: "18px", color: "#C9A84C", lineHeight: 1.35 }}>
                    {c.highlight}
                  </span>
                  <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.25 }} style={{ flexShrink: 0 }}>
                    <ChevronDown size={26} color={isOpen ? "#C41E3A" : "#5E4830"} />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div key="content"
                      initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: "hidden" }}>
                      <div className="pb-8 max-w-3xl" style={{ paddingLeft: "108px", paddingRight: "24px" }}>
                        <p className="md:hidden" style={{ fontFamily: "Playfair Display", fontSize: "17px", fontWeight: 700, color: "#F0E6C8", lineHeight: 1.4 }}>
                          {c.highlight}
                        </p>
                        <p className="mt-2 leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "14px", color: "#9C8768" }}>
                          {c.context}
                        </p>
                        <ul className="mt-4 space-y-2">
                          {c.bullets.map((b, j) => (
                            <li key={j} className="flex gap-2" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#7C6248" }}>
                              <span style={{ color: "#C41E3A" }}>—</span><span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ── National Timeline ────────────────────────────────────────────────────────

type IllustrationType = "three-orgs" | "unify" | "mayday" | "soviet" | "uprising";

interface TimelineEvent {
  year: number; date: string; title: string; summary: string;
  image?: string; imageCaption?: string;
  illustration?: IllustrationType;
}

// Photos sourced from Wikimedia Commons (public domain / CC, verified before use).
// Some events predate photography of the events themselves (secret Party meetings) —
// these get a drawn SVG motif instead of a guessed/unrelated photo.
const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    year: 1929, date: "1929",
    title: "Ba tổ chức cộng sản ra đời",
    summary: "Đông Dương Cộng sản Đảng, An Nam Cộng sản Đảng và Đông Dương Cộng sản Liên đoàn lần lượt thành lập, cho thấy nhu cầu bức thiết phải có một chính đảng vô sản thống nhất.",
    image: "https://images.hcmcpv.org.vn//Uploads/Image/0601202019202092/06-01-2020DCD_01.jpg", // dán link ảnh vào đây — để trống sẽ tự hiện hình minh họa vẽ tay
    imageCaption: "",
    illustration: "three-orgs",
  },
  {
    year: 1930, date: "3/2/1930",
    title: "Hội nghị hợp nhất tại Hương Cảng",
    summary: "Nguyễn Ái Quốc chủ trì hội nghị hợp nhất ba tổ chức cộng sản, khai sinh Đảng Cộng sản Việt Nam.",
    image: "https://tttctt.1cdn.vn/2021/02/03/657693bea8fd41a318ec.jpg", // dán link ảnh vào đây — để trống sẽ tự hiện hình minh họa vẽ tay
    imageCaption: "",
    illustration: "unify",
  },
  {
    year: 1930, date: "1/5/1930",
    title: "Cao trào công nhân 1 tháng 5",
    summary: "Lần đầu tiên công nhân, nông dân cả nước xuống đường kỷ niệm ngày Quốc tế Lao động dưới sự lãnh đạo của Đảng.",
    image: "https://dp.lhu.edu.vn/Data/News/117/images/a_tong_hop/HINH_ANH_BAI_CONG_CUA_CONG_NHAN_O_TP_CHICAGO_MY_1886_lgjyr.jpg", // dán link ảnh vào đây — để trống sẽ tự hiện hình minh họa vẽ tay
    imageCaption: "",
    illustration: "mayday",
  },
  {
    year: 1930, date: "9/1930",
    title: "Xô viết Nghệ-Tĩnh",
    summary: "Cao trào cách mạng 1930–1931 lên tới đỉnh điểm tại Nghệ An - Hà Tĩnh, lần đầu tiên chính quyền công nông kiểu Xô viết xuất hiện ở Việt Nam.",
    image: "https://cdn.baohatinh.vn/images/4ab6fef76a6ced68bdd666edf239af087d04be11770303063eb2bba07ac1ab09612b4bac8fad7ffc006932b8312fef2009f30210703764074c987dc91516691a27531a15dc8e1825296d2918eb09e561d26c11d7cf27cb5008dea0e6cda52235/tranh-ve-cao-trao-xo-viet-nghe-tinh-cua-tac-gia-nguyen-duc-nung.png", // dán link ảnh vào đây — để trống sẽ tự hiện hình minh họa vẽ tay
    imageCaption: "",
    illustration: "soviet",
  },
  {
    year: 1931, date: "1931",
    title: "Khủng bố trắng",
    summary: "Thực dân Pháp đàn áp khốc liệt, phần lớn tổ chức Đảng trong nước tan vỡ, hàng loạt cán bộ bị bắt hoặc hy sinh.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Nh%C3%A0_t%C3%B9_C%C3%B4n_%C4%90%E1%BA%A3o.JPG/500px-Nh%C3%A0_t%C3%B9_C%C3%B4n_%C4%90%E1%BA%A3o.JPG",
    imageCaption: "Nhà tù Côn Đảo — nơi giam giữ hàng loạt cán bộ Đảng thời kỳ khủng bố trắng",
  },
  {
    year: 1936, date: "1936–1939",
    title: "Cao trào Dân chủ Đông Dương",
    summary: "Đảng chuyển hướng đấu tranh công khai, hợp pháp và nửa hợp pháp, tập hợp lực lượng rộng rãi qua Mặt trận Dân chủ.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Phan_%C4%90%C4%83ng_L%C6%B0u_during_the_democratic_movement_of_1936-1939_in_Hue.jpg/500px-Phan_%C4%90%C4%83ng_L%C6%B0u_during_the_democratic_movement_of_1936-1939_in_Hue.jpg",
    imageCaption: "Phan Đăng Lưu (hàng sau, thứ hai từ trái) trong phong trào Dân chủ 1936–1939 tại Huế",
  },
  {
    year: 1940, date: "1940",
    title: "Khởi nghĩa Bắc Sơn — Nam Kỳ",
    summary: "Hai cuộc khởi nghĩa vũ trang đầu tiên bùng nổ, đặt nền móng cho lực lượng vũ trang cách mạng sau này.",
    image: "https://images.hcmcpv.org.vn/res/news/2020/11/24-11-2020-khoi-nghia-bac-son-khoi-nghia-nam-ky-va-bai-hoc-nam-bat-thoi-co-cach-mang-6D25C23.jpg", // dán link ảnh vào đây — để trống sẽ tự hiện hình minh họa vẽ tay
    imageCaption: "",
    illustration: "uprising",
  },
  {
    year: 1941, date: "5/1941",
    title: "Mặt trận Việt Minh thành lập",
    summary: "Hội nghị Trung ương 8 do Nguyễn Ái Quốc chủ trì đặt nhiệm vụ giải phóng dân tộc lên hàng đầu, thành lập Mặt trận Việt Minh.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/C%E1%BB%91c_B%C3%B3.jpg/500px-C%E1%BB%91c_B%C3%B3.jpg",
    imageCaption: "Hang Cốc Bó, Pác Bó (Cao Bằng) — nơi Nguyễn Ái Quốc ở và triệu tập Hội nghị Trung ương 8",
  },
  {
    year: 1945, date: "8/1945",
    title: "Tổng khởi nghĩa Cách mạng Tháng Tám",
    summary: "Chớp thời cơ phát xít Nhật đầu hàng Đồng minh, nhân dân cả nước tổng khởi nghĩa giành chính quyền trong chưa đầy hai tuần.",
    image: "https://upload.wikimedia.org/wikipedia/commons/7/7b/C%C3%A1ch_m%E1%BA%A1ng_th%C3%A1ng_8_b.jpg",
    imageCaption: "Quần chúng trước Bắc Bộ phủ, Hà Nội, ngày 19/8/1945 (ảnh: Vũ Năng An)",
  },
  {
    year: 1945, date: "2/9/1945",
    title: "Tuyên ngôn Độc lập",
    summary: "Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình, khai sinh nước Việt Nam Dân chủ Cộng hòa.",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Ba_Dinh_Square_September_2nd%2C_1945.jpg/500px-Ba_Dinh_Square_September_2nd%2C_1945.jpg",
    imageCaption: "Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình, 2/9/1945",
  },
];

// Hand-drawn SVG motifs for events with no surviving photograph (secret Party meetings,
// clandestine uprisings) — drawn line-art, not a photo, so it never reads as a real archival image.
function TimelineIllustration({ type, color }: { type: IllustrationType; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 100 100" width="72" height="72" aria-hidden="true">
      {type === "three-orgs" && (
        <>
          <circle cx="38" cy="38" r="22" {...common} opacity={0.55} />
          <circle cx="62" cy="38" r="22" {...common} opacity={0.55} />
          <circle cx="50" cy="60" r="22" {...common} opacity={0.55} />
          <path d="M50 44 L54 52 L46 52 Z" fill={color} stroke="none" />
        </>
      )}
      {type === "unify" && (
        <>
          <path d="M20 78 L50 40" {...common} />
          <path d="M50 78 L50 40" {...common} />
          <path d="M80 78 L50 40" {...common} />
          <path d="M50 40 L45 26 L50 20 L55 26 Z" fill={color} stroke="none" />
        </>
      )}
      {type === "mayday" && (
        <>
          <circle cx="50" cy="46" r="26" {...common} />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line key={i} x1={50 + Math.cos(a) * 26} y1={46 + Math.sin(a) * 26}
                x2={50 + Math.cos(a) * 33} y2={46 + Math.sin(a) * 33} {...common} />
            );
          })}
          <path d="M50 46 L50 82 M50 82 L64 74 M50 82 L50 88" {...common} />
        </>
      )}
      {type === "soviet" && (
        <>
          <path d="M50 20 C35 40 30 60 40 82" {...common} />
          <path d="M50 20 C65 40 70 60 60 82" {...common} />
          <path d="M40 82 L60 82" {...common} />
          <path d="M28 50 L72 50" {...common} opacity={0.6} />
        </>
      )}
      {type === "uprising" && (
        <>
          <path d="M18 78 L38 44 L50 60 L62 38 L82 78 Z" {...common} />
          <path d="M62 38 L62 18 L74 24 L62 30" fill={color} stroke={color} strokeWidth={1.2} />
        </>
      )}
    </svg>
  );
}

function TimelineSection() {
  return (
    <section id="timeline" className="relative py-28 px-6" style={{ background: "#140E07", borderTop: "1px solid #2A1F13", borderBottom: "1px solid #2A1F13" }}>
      <div className="max-w-5xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }} viewport={{ once: true, amount: 0.4 }} className="text-center mb-16">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-[#C41E3A]/60" />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", letterSpacing: "0.4em", textTransform: "uppercase", color: "#C9A84C" }}>
              Dòng thời gian
            </span>
            <div className="h-px w-12 bg-[#C41E3A]/60" />
          </div>
          <h2 className="mb-5" style={{ fontFamily: "Playfair Display", fontSize: "clamp(26px,4.5vw,42px)", fontWeight: 800, color: "#F0E6C8" }}>
            Từ Hương Cảng Đến Ba Đình
          </h2>
          <p className="mx-auto max-w-xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13.5px", color: "#8A7256" }}>
            Mười lăm năm từ ngày Đảng ra đời tới ngày độc lập — mỗi mốc son là một bước ngoặt của cả
            dân tộc, song hành cùng những chi bộ âm thầm nhóm lên khắp 63 tỉnh thành.
          </p>
        </motion.div>

        <div className="relative">
          <div className="absolute w-px" style={{ left: "9px", top: "8px", bottom: "8px", background: "#3C2E1C" }} />
          <div className="space-y-14">
            {TIMELINE_EVENTS.map((e, i) => {
              const colors = eraColors(e.year);
              return (
                <motion.div key={e.title} initial={{ opacity: 0, x: i % 2 === 0 ? -32 : 32 }} whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: (i % 6) * 0.05 }} viewport={{ once: true, amount: 0.3 }}
                  className="group relative pl-14">
                  <div className="absolute rounded-full animate-pulse-glow" style={{
                    left: 0, top: "6px", width: "19px", height: "19px",
                    background: colors.solid, border: `2px solid ${colors.solid}`,
                    "--glow-color": colors.mid,
                  } as CSSProperties} />
                  <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.15em", textTransform: "uppercase", color: colors.solid }}>
                    {e.date}
                  </div>
                  <h3 className="mt-1.5 mb-3" style={{ fontFamily: "Playfair Display", fontSize: "22px", fontWeight: 700, color: "#F0E6C8" }}>
                    {e.title}
                  </h3>
                  <div className="flex flex-col lg:flex-row gap-6">
                    {e.image && (
                      <div className="flex-shrink-0 w-full overflow-hidden" style={{ maxWidth: "420px", borderRadius: "2px" }}>
                        <img src={e.image} alt={e.imageCaption ?? e.title} loading="lazy"
                          className="transition-transform duration-500 group-hover:scale-110"
                          style={{
                            width: "100%", height: "280px", objectFit: "cover",
                            border: "1px solid #3C2E1C", borderRadius: "2px",
                            filter: "sepia(0.5) brightness(0.82) contrast(1.08)",
                          }} />
                        {e.imageCaption && (
                          <div className="mt-1.5 leading-snug" style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", color: "#5E4830" }}>
                            {e.imageCaption}
                          </div>
                        )}
                      </div>
                    )}
                    {!e.image && e.illustration && (
                      <div className="flex-shrink-0 flex items-center justify-center w-full transition-transform duration-500 group-hover:scale-105" style={{
                        maxWidth: "420px", height: "180px", border: "1px solid #3C2E1C", borderRadius: "2px",
                        background: `radial-gradient(ellipse at center, ${colors.glow} 0%, rgba(255,255,255,0.02) 100%)`,
                      }}>
                        <TimelineIllustration type={e.illustration} color={colors.solid} />
                      </div>
                    )}
                    <p className="flex-1 min-w-0 max-w-xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#9C8768" }}>
                      {e.summary}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Vietnam Map ───────────────────────────────────────────────────────────────

// Hoàng Sa & Trường Sa — quần đảo thuộc chủ quyền Việt Nam, luôn hiển thị trên bản đồ
// dù không nằm trong dữ liệu 63 tỉnh thành lập chi bộ. Vì các đảo quá nhỏ để lộ hình dạng
// thật ở tỷ lệ bản đồ này, mỗi quần đảo được vẽ như một cụm đảo liền khối (hiệu ứng "goo"
// gộp nhiều đốm tròn chồng nhau) thay vì rải rác từng chấm rời rạc.
const HOANG_SA_CENTER: [number, number] = [111.77, 16.41];
const HOANG_SA_BLOBS: [number, number, number][] = [
  [-9, -7, 5.5], [6, -10, 4.5], [10, 1, 5.5], [-3, 9, 5], [-11, 4, 3.8],
  [2, -1, 3.5], [12, -3, 3.2], [-13, -3, 3],
];

const TRUONG_SA_CENTER: [number, number] = [113.8, 11.9];
const TRUONG_SA_BLOBS: [number, number, number][] = [
  [-20, -14, 6], [-6, -19, 5], [12, -13, 6], [22, -3, 5], [19, 9, 6],
  [4, 13, 6], [-11, 16, 5], [-23, 6, 4.5], [0, 0, 4.5], [-14, -6, 4],
  [10, 2, 4], [-2, -9, 3.5], [16, -20, 3.5], [-27, -3, 3.2],
];

function IslandCluster({ blobs, fill, outline, filterId }: {
  blobs: [number, number, number][]; fill: string; outline: string; filterId: string;
}) {
  return (
    <>
      <g filter={`url(#${filterId})`}>
        {blobs.map(([cx, cy, r], i) => (
          <circle key={`o${i}`} cx={cx} cy={cy} r={r + 3} fill={outline} />
        ))}
      </g>
      <g filter={`url(#${filterId})`}>
        {blobs.map(([cx, cy, r], i) => (
          <circle key={`f${i}`} cx={cx} cy={cy} r={r} fill={fill} />
        ))}
      </g>
    </>
  );
}

function VietnamMap({
  litProvinces,
  activeId,
  onSelect,
}: {
  litProvinces: Set<string>;
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <ComposableMap
      projection="geoMercator"
      projectionConfig={{ scale: 3200, center: [107.2, 16.0] }}
      width={900}
      height={900}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      <defs>
        <filter id="glow-sm" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-lg" x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="dot-glow" x="-300%" y="-300%" width="700%" height="700%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="goo-island" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="blur" />
          <feColorMatrix in="blur" mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 32 -13" />
        </filter>
      </defs>

      <Geographies geography={VN_GEO}>
        {({ geographies }) =>
          geographies.map((geo) => {
            const gid = (geo.properties as { id?: string }).id ?? "";
            const isLit = litProvinces.has(gid);
            const isActive = activeId === gid;
            const isHov = hovered === gid;
            const era = eraColors(PROVINCES.find((p) => p.id === gid)?.year ?? 1930);
            return (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill={isActive ? era.solid : isLit ? era.mid : isHov ? "rgba(196,30,58,0.35)" : "#382C16"}
                stroke={isLit || isHov ? era.solid : "#4A3620"}
                strokeWidth={isLit ? 0.8 : 0.35}
                // @ts-ignore
                filter={isActive ? "url(#glow-lg)" : isLit ? "url(#glow-sm)" : "none"}
                style={{
                  default: { outline: "none", cursor: "pointer", transition: "fill 0.65s ease" },
                  hover: { outline: "none" },
                  pressed: { outline: "none" },
                }}
                onMouseEnter={() => setHovered(gid)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelect(gid)}
              />
            );
          })
        }
      </Geographies>

      {/* Pulsing dot markers for lit provinces */}
      {PROVINCES.filter((p) => litProvinces.has(p.id)).map((p) => {
        const era = eraColors(p.year);
        return (
          <Marker key={p.id} coordinates={[p.lon, p.lat]}>
            <circle r={7} fill={era.glow} filter="url(#dot-glow)"
              style={{ animation: "pingPulse 2.2s ease-in-out infinite" }} />
            <circle r={3} fill={era.solid} filter="url(#dot-glow)" />
          </Marker>
        );
      })}

      {/* Hoàng Sa & Trường Sa — chủ quyền Việt Nam, hiển thị cố định không phụ thuộc dữ liệu chi bộ.
          Vẽ thành cụm đảo liền khối (hiệu ứng goo) thay vì rải chấm rời rạc. */}
      <Marker coordinates={HOANG_SA_CENTER}>
        <IslandCluster blobs={HOANG_SA_BLOBS} fill="#A9793D" outline="#2B1E10" filterId="goo-island" />
        <text y={-27} textAnchor="middle" fill="#E7C873" fontSize="8"
          fontFamily="Be Vietnam Pro" fontWeight="700"
          style={{ letterSpacing: "1.5px", pointerEvents: "none", userSelect: "none" }}>
          HOÀNG SA
        </text>
      </Marker>

      <Marker coordinates={TRUONG_SA_CENTER}>
        <IslandCluster blobs={TRUONG_SA_BLOBS} fill="#A9793D" outline="#2B1E10" filterId="goo-island" />
        <text y={-36} textAnchor="middle" fill="#E7C873" fontSize="8"
          fontFamily="Be Vietnam Pro" fontWeight="700"
          style={{ letterSpacing: "1.5px", pointerEvents: "none", userSelect: "none" }}>
          TRƯỜNG SA
        </text>
      </Marker>

      {/* Province label on hover / active — works for any of the 63 provinces */}
      {(hovered || activeId) && (() => {
        const id = hovered || activeId;
        const meta = id ? PROVINCE_META[id] : undefined;
        if (!meta) return null;
        const p = PROVINCES.find((pr) => pr.id === id);
        const label = p ? p.name.split("—")[0].trim() : meta.name;
        return (
          <Marker key={id + "-lbl"} coordinates={[meta.cx, meta.cy]}>
            <text y={-14} textAnchor="middle" fill="#F0E6C8" fontSize="9"
              fontFamily="Be Vietnam Pro" fontWeight="700"
              style={{ pointerEvents: "none", userSelect: "none" }}>
              {label}
            </text>
          </Marker>
        );
      })()}
    </ComposableMap>
  );
}

// ── Province Panel ────────────────────────────────────────────────────────────

function ProvincePanel({
  province, total, onPrev, onNext, onClose,
}: {
  province: Province; total: number;
  onPrev: () => void; onNext: () => void; onClose: () => void;
}) {
  const chronoIndex = PROVINCES_CHRONO.findIndex((p) => p.id === province.id);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Photo */}
      <div className="relative flex-shrink-0" style={{ height: "200px" }}>
        <img src={province.image} alt={province.name} className="w-full h-full object-cover"
          style={{ filter: "sepia(0.6) contrast(1.05) brightness(0.92)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          opacity: 0.2, mixBlendMode: "overlay",
        }} />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#1C140B] to-transparent" />
        {/* Badge */}
        <div className="absolute top-0 left-0 px-3 py-1.5" style={{ background: eraColors(province.year).solid }}>
          <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", letterSpacing: "0.3em", color: "#fff", textTransform: "uppercase" }}>
            {province.month}
          </span>
        </div>
        {/* Close */}
        <button onClick={onClose}
          className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center bg-[rgba(23,16,8,0.55)] border border-[#4A3620] hover:border-[#C41E3A] transition-colors"
          style={{ borderRadius: "1px" }}>
          <X size={13} color="#AE9678" />
        </button>
        {/* Order numeral */}
        <div className="absolute bottom-2 right-3" style={{
          fontFamily: "Playfair Display", fontSize: "44px", fontWeight: 900,
          color: eraColors(province.year).low.replace("0.35", "0.2"), lineHeight: 1, userSelect: "none",
        }}>
          {chronoIndex + 1}
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
        <div className="px-5 pt-4 pb-5 space-y-4">
          {/* Name */}
          <div>
            <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", letterSpacing: "0.35em", textTransform: "uppercase", color: "#C9A84C", marginBottom: "4px" }}>
              Tỉnh / Thành phố
            </div>
            <h2 style={{ fontFamily: "Playfair Display", fontSize: "26px", fontWeight: 800, color: "#F0E6C8", lineHeight: 1.18 }}>
              {province.name}
            </h2>
          </div>

          {/* Chi bộ box */}
          <div className="border border-[#4A3826] bg-[#201811]" style={{ borderRadius: "1px" }}>
            <div className="flex items-center gap-2 px-3 py-2 border-b border-[#4A3826]">
              <span style={{ color: "#C41E3A", fontSize: "8px" }}>◆</span>
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", letterSpacing: "0.28em", textTransform: "uppercase", color: "#7C6248" }}>
                Chi bộ Đảng đầu tiên
              </span>
            </div>
            <div className="px-3 py-3 space-y-2.5">
              {[
                { label: "Huyện/Quận", val: province.cell.district, cls: "text-[#C4B490]" },
                { label: "Địa điểm",   val: province.cell.location,  cls: "text-[#C4B490]" },
                { label: "Đảng viên",  val: province.cell.members,   cls: "text-[#AE9678]" },
              ].map((r) => (
                <div key={r.label} className="flex gap-2">
                  <div className="w-20 flex-shrink-0" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#5E4830", paddingTop: "1px" }}>
                    {r.label}
                  </div>
                  <div className={r.cls} style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", lineHeight: 1.45 }}>
                    {r.val}
                  </div>
                </div>
              ))}
              {/* Date prominent */}
              <div className="flex gap-2 items-baseline">
                <div className="w-20 flex-shrink-0" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#5E4830" }}>
                  Thời gian
                </div>
                <div style={{ fontFamily: "Playfair Display", fontSize: "13px", fontWeight: 700, color: "#C41E3A" }}>
                  {province.cell.date}
                </div>
              </div>
              {/* Founders */}
              <div className="flex gap-2">
                <div className="w-20 flex-shrink-0" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#5E4830", paddingTop: "2px" }}>
                  Người lập
                </div>
                <div className="flex flex-wrap gap-1">
                  {province.cell.founders.map((f) => (
                    <span key={f} className="px-1.5 py-0.5 border border-[#4A3826] bg-[#2A2015]"
                      style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#96826A", borderRadius: "1px" }}>
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {/* Key event */}
            <div className="px-3 pb-3 border-t border-[#3C2E1C]" style={{ paddingTop: "10px" }}>
              <div className="mb-1" style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", letterSpacing: "0.22em", textTransform: "uppercase", color: "#5E4830" }}>
                Sự kiện nổi bật
              </div>
              <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#C9A84C", lineHeight: 1.6, fontStyle: "italic" }}>
                {province.cell.keyEvent}
              </div>
            </div>
          </div>

          {/* Opening quote */}
          <p className="border-l-2 border-[#C41E3A] pl-3 italic"
            style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#C4B490", lineHeight: 1.65 }}>
            {province.story.opening}
          </p>

          {/* Bullets */}
          <ul className="space-y-2.5">
            {province.story.bullets.map((b, i) => (
              <li key={i} className="flex gap-2.5"
                style={{ fontFamily: "Be Vietnam Pro", fontSize: "12px", color: "#8A7256", lineHeight: 1.6 }}>
                <span className="text-[#C41E3A] flex-shrink-0 mt-1" style={{ fontSize: "7px" }}>◆</span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Nav footer */}
      <div className="flex-shrink-0 border-t border-[#3C2E1C] px-4 py-3 flex items-center justify-between bg-[#1C140B]">
        <button onClick={onPrev} disabled={chronoIndex === 0}
          className="flex items-center gap-1.5 hover:text-[#C41E3A] transition-colors disabled:opacity-20"
          style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#7C6248" }}>
          <ChevronLeft size={13} /> Trước
        </button>
        <div className="flex items-center gap-1">
          {PROVINCES_CHRONO.map((p, i) => (
            <div key={p.id} className="h-[3px] rounded-full transition-all duration-300"
              style={{
                width: p.id === province.id ? "18px" : "4px",
                background: i <= chronoIndex ? "#C41E3A" : "#4A3826",
              }}
            />
          ))}
        </div>
        <button onClick={onNext} disabled={chronoIndex === total - 1}
          className="flex items-center gap-1.5 hover:text-[#C41E3A] transition-colors disabled:opacity-20"
          style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#7C6248" }}>
          Sau <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

// ── Founders Directory: tra cứu người sáng lập chi bộ của cả 63 tỉnh ───────────
// Dùng lại toàn bộ dữ liệu PROVINCES đã có (cell.founders, cell.district, cell.date) —
// không thêm dữ liệu lịch sử mới, chỉ trình bày lại dưới dạng danh mục tra cứu theo vùng.

function FoundersDirectorySection({ onSelectProvince }: { onSelectProvince: (id: string) => void }) {
  const [query, setQuery] = useState("");

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? PROVINCES.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.cell.founders.some((f) => f.toLowerCase().includes(q)) ||
            p.cell.district.toLowerCase().includes(q),
        )
      : PROVINCES;

    return REGION_ORDER.map((region) => ({
      region,
      provinces: filtered.filter((p) => REGION_MAP[p.id] === region).sort((a, b) => a.order - b.order),
    })).filter((g) => g.provinces.length > 0);
  }, [query]);

  const totalShown = grouped.reduce((sum, g) => sum + g.provinces.length, 0);

  return (
    <section id="founders" className="relative py-28 px-6" style={{ background: "#140E07", borderTop: "1px solid #2A1F13", borderBottom: "1px solid #2A1F13" }}>
      <div className="max-w-5xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }} viewport={{ once: true, amount: 0.4 }} className="text-center mb-12">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-[#C9A84C]/60" />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.4em", textTransform: "uppercase", color: "#C9A84C" }}>
              Tra cứu toàn bộ 63 tỉnh
            </span>
            <div className="h-px w-12 bg-[#C9A84C]/60" />
          </div>
          <h2 className="mb-5" style={{ fontFamily: "Playfair Display", fontSize: "clamp(30px,5vw,48px)", fontWeight: 800, color: "#F0E6C8" }}>
            Ai Thắp Lửa Ở Từng Tỉnh?
          </h2>
          <p className="mx-auto max-w-2xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "16px", color: "#8A7256" }}>
            Danh sách đầy đủ những người lập chi bộ Đảng đầu tiên tại mỗi tỉnh, thành —
            tìm theo tên tỉnh, tên người hoặc địa danh.
          </p>
        </motion.div>

        <div className="mb-12 max-w-md mx-auto">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên tỉnh, người sáng lập, địa danh…"
            className="w-full px-4 py-2.5 bg-transparent outline-none transition-colors"
            style={{
              border: "1px solid #3C2E1C", borderRadius: "1px",
              fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#F0E6C8",
            }}
          />
          <div className="mt-2 text-center" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10.5px", color: "#5E4830" }}>
            {totalShown}/{PROVINCES.length} tỉnh thành
          </div>
        </div>

        {totalShown === 0 ? (
          <p className="text-center" style={{ fontFamily: "Be Vietnam Pro", fontSize: "13px", color: "#5E4830" }}>
            Không tìm thấy kết quả phù hợp.
          </p>
        ) : (
          <div className="space-y-10">
            {grouped.map((g) => (
              <div key={g.region}>
                <h3 className="mb-4 flex items-baseline gap-2.5" style={{ fontFamily: "Playfair Display", fontSize: "18px", color: "#C9A84C" }}>
                  {g.region}
                  <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#5E4830" }}>· {g.provinces.length} tỉnh</span>
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {g.provinces.map((p) => (
                    <button key={p.id} onClick={() => onSelectProvince(p.id)}
                      className="text-left px-4 py-3 transition-colors hover:bg-white/[0.02]"
                      style={{ border: "1px solid #3C2E1C", borderRadius: "2px", background: "rgba(255,255,255,0.015)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#C41E3A66")}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#3C2E1C")}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span style={{ fontFamily: "Playfair Display", fontSize: "15px", fontWeight: 700, color: "#F0E6C8" }}>
                          {p.name}
                        </span>
                        <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", flexShrink: 0, color: eraColors(p.year).solid }}>
                          {p.month}
                        </span>
                      </div>
                      <div className="mt-1.5 leading-snug" style={{ fontFamily: "Be Vietnam Pro", fontSize: "11.5px", color: "#9C8768" }}>
                        {p.cell.founders.join(", ")}
                      </div>
                      <div className="mt-1" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10.5px", color: "#5E4830" }}>
                        {p.cell.district}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const NAV_LINKS = [
  { id: "hero", label: "Trang chủ" },
  { id: "figures", label: "Nhân vật" },
  { id: "timeline", label: "Dòng thời gian" },
  { id: "map", label: "Bản đồ" },
  { id: "founders", label: "Người khai mở" },
  { id: "stats", label: "Thống kê" },
  { id: "journey", label: "Hành trình" },
  { id: "epilogue", label: "Kết" },
  { id: "credits", label: "Về nhóm" },
] as const;

// Team behind this project (VRN202)
const TEAM_MEMBERS = [
  { name: "Trịnh Bích Trầm", id: "SE181958" },
  { name: "Võ Yến Nhi", id: "SE181985" },
  { name: "Võ Thị Thanh Ngân", id: "SE170564" },
  { name: "Nguyễn Hải Đăng", id: "SA150152" },
  { name: "Lê Thị Thúy Vy", id: "SS170431" },
] as const;

const TOOLS_USED = [
  "React 18", "TypeScript", "Vite", "Tailwind CSS", "Motion (Framer Motion)",
  "react-simple-maps", "Radix UI", "Lucide Icons", "Figma Make", "GitHub", "Vercel",
] as const;

function Navbar({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id: string) => { onNavigate(id); setMobileOpen(false); };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
      style={{
        background: scrolled || mobileOpen ? "rgba(23,16,8,0.92)" : "transparent",
        backdropFilter: scrolled || mobileOpen ? "blur(14px)" : "none",
        borderBottom: scrolled || mobileOpen ? "1px solid #3C2E1C" : "1px solid transparent",
      }}>
      <div className="max-w-6xl mx-auto flex items-center justify-between px-6" style={{ height: "60px" }}>
        <button onClick={() => go("hero")}
          style={{ fontFamily: "Playfair Display", fontSize: "15px", fontWeight: 800, color: "#F0E6C8" }}>
          Bước Chân <em style={{ color: "#C41E3A", fontStyle: "normal" }}>Đầu Tiên</em>
        </button>

        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((l) => (
            <button key={l.id} onClick={() => go(l.id)}
              className="hover:text-[#C9A84C] transition-colors"
              style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", letterSpacing: "0.2em", textTransform: "uppercase", color: "#A08C6E" }}>
              {l.label}
            </button>
          ))}
        </div>

        <button className="md:hidden" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu">
          {mobileOpen ? <X size={18} color="#F0E6C8" /> : <Menu size={18} color="#F0E6C8" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div key="mobile-menu"
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden overflow-hidden" style={{ borderTop: "1px solid #3C2E1C" }}>
            <div className="flex flex-col px-6 py-4 gap-4">
              {NAV_LINKS.map((l) => (
                <button key={l.id} onClick={() => go(l.id)} className="text-left"
                  style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.2em", textTransform: "uppercase", color: "#A08C6E" }}>
                  {l.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [litProvinces, setLitProvinces] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectProvince = (id: string, pauseAuto = true) => {
    if (!PROVINCES.some((p) => p.id === id)) return; // no chi bộ data for this province yet
    setActiveId(id);
    setLitProvinces((prev) => new Set([...prev, id]));
    if (pauseAuto) setIsPlaying(false);
  };

  const handleNext = () => {
    const idx = PROVINCES_CHRONO.findIndex((p) => p.id === activeId);
    if (idx < PROVINCES_CHRONO.length - 1) selectProvince(PROVINCES_CHRONO[idx + 1].id);
  };
  const handlePrev = () => {
    const idx = PROVINCES_CHRONO.findIndex((p) => p.id === activeId);
    if (idx > 0) selectProvince(PROVINCES_CHRONO[idx - 1].id);
  };
  const handleClose = () => { setActiveId(null); setIsPlaying(false); };

  // Auto-play engine — advances through provinces in chronological (year-founded) order
  useEffect(() => {
    if (!isPlaying) { if (autoRef.current) clearTimeout(autoRef.current); return; }
    const idx = PROVINCES_CHRONO.findIndex((p) => p.id === activeId);
    const next = idx + 1;
    if (next >= PROVINCES_CHRONO.length) { setIsPlaying(false); return; }
    autoRef.current = setTimeout(() => selectProvince(PROVINCES_CHRONO[next].id, false), 2800);
    return () => { if (autoRef.current) clearTimeout(autoRef.current); };
  }, [isPlaying, activeId]);

  const startAuto = () => {
    if (!activeId) selectProvince(PROVINCES_CHRONO[0].id, false);
    setIsPlaying(true);
  };

  const activeProvince = activeId ? PROVINCES.find((p) => p.id === activeId) : null;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 60;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  const jumpToProvince = (id: string) => {
    selectProvince(id);
    scrollToSection("map");
  };

  return (
    <div style={{ background: "#171008", color: "#F0E6C8" }} className="overflow-x-hidden">
      <Navbar onNavigate={scrollToSection} />
      <style>{`
        @keyframes pingPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.1; transform: scale(2.6); }
        }
        @keyframes grainMove {
          0%   { transform: translate(0,0); }
          20%  { transform: translate(-4px,3px); }
          40%  { transform: translate(3px,-4px); }
          60%  { transform: translate(-3px,-3px); }
          80%  { transform: translate(4px,3px); }
          100% { transform: translate(0,0); }
        }
        ::-webkit-scrollbar { width: 0; }
        * { scrollbar-width: none; }
      `}</style>

      {/* Fixed grain overlay */}
      <div aria-hidden="true" style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 60,
        backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.78' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        opacity: 0.038, animation: "grainMove 0.4s steps(1) infinite",
      }} />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section id="hero" className="relative flex items-center justify-center overflow-hidden" style={{ height: "100vh" }}>
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{
          backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/b/bd/1924_Victoria_Harbour%2C_Hong_Kong.jpg')",
          filter: "sepia(0.75) brightness(0.34) contrast(1.2)", transform: "scale(1.05)",
        }} />
        <div aria-hidden="true" className="absolute inset-0" style={{
          background: "radial-gradient(ellipse 110% 100% at 50% 55%, rgba(23,16,8,0.1) 0%, rgba(23,16,8,0.78) 100%)",
        }} />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0"
          style={{ height: "200px", background: "linear-gradient(to bottom, transparent, #171008)" }} />

        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}>
            <div className="mb-8 flex items-center justify-center gap-4">
              <div className="h-px w-12 bg-[#C41E3A]/60" />
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", letterSpacing: "0.45em", textTransform: "uppercase", color: "#C9A84C" }}>
                3 Tháng 2, 1930 — Hương Cảng
              </span>
              <div className="h-px w-12 bg-[#C41E3A]/60" />
            </div>
            <h1 className="leading-none mb-8" style={{
              fontFamily: "Playfair Display", fontSize: "clamp(38px,8vw,88px)",
              fontWeight: 900, color: "#F0E6C8", textShadow: "0 2px 60px rgba(0,0,0,0.9)",
            }}>
              Những Bước Chân<br />
              <em style={{ color: "#C41E3A", fontStyle: "normal" }}>Đầu Tiên</em><br />
              Của Đảng
            </h1>
            <p className="mx-auto max-w-xl leading-relaxed"
              style={{ fontFamily: "Be Vietnam Pro", fontSize: "clamp(14px,1.6vw,16px)", color: "#A08C6E" }}>
              Từ một cuộc họp bí mật tại Hồng Kông, ngọn lửa cách mạng lan rộng khắp dải đất hình chữ S.
              Mỗi huyện, mỗi làng — một chi bộ mới thắp lên trong đêm tối.
            </p>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5, duration: 0.8 }}
            onClick={() => { mapRef.current?.scrollIntoView({ behavior: "smooth" }); setTimeout(startAuto, 900); }}
            className="mt-10 px-8 py-3 border border-[#C41E3A] hover:bg-[#C41E3A] transition-all duration-300"
            style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.3em", textTransform: "uppercase", color: "#F0E6C8", borderRadius: "1px" }}>
            Khám phá bản đồ
          </motion.button>
        </div>
      </section>

      {/* ── Historical Figures ───────────────────────────────────────────── */}
      <FiguresSection onSelectProvince={jumpToProvince} />

      {/* ── National Timeline ────────────────────────────────────────────── */}
      <TimelineSection />

      {/* ── Full-screen Map ───────────────────────────────────────────────── */}
      <section id="map" ref={mapRef} className="relative" style={{ height: "100vh", overflow: "hidden" }}>

        {/* Map fills 100% */}
        <div className="absolute inset-0 bg-[#171008]">
          <VietnamMap litProvinces={litProvinces} activeId={activeId} onSelect={selectProvince} />
        </div>

        {/* Vignette */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{
          background: "radial-gradient(ellipse 85% 85% at 50% 50%, transparent 35%, rgba(20,14,7,0.55) 100%)",
        }} />

        {/* Top-left label */}
        <div className="absolute top-6 left-6 z-10">
          <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", letterSpacing: "0.38em", textTransform: "uppercase", color: "#5E4830" }}>
            Bản đồ lan rộng · 1929 – 1949
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-px w-8" style={{ background: "#C41E3A" }} />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#6E5638" }}>
              {litProvinces.size}/{PROVINCES.length} tỉnh thành lập
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: ERA_COLORS.early.solid }} />
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#6E5638" }}>1929–1930</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: ERA_COLORS.later.solid }} />
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#6E5638" }}>Sau 1930</span>
            </div>
          </div>
        </div>

        {/* Top-right controls */}
        <div className="absolute top-6 z-10"
          style={{ right: activeId ? "calc(388px + 20px)" : "20px" }}>
          <button
            onClick={activeId ? () => setIsPlaying((v) => !v) : startAuto}
            className="flex items-center gap-2 px-4 py-2 border border-[#4A3620] bg-[rgba(23,16,8,0.7)] hover:border-[#C41E3A] transition-colors"
            style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#96826A", letterSpacing: "0.12em", borderRadius: "1px" }}>
            {isPlaying
              ? <><Pause size={11} color="#C9A84C" /> Tạm dừng</>
              : <><Play size={11} color="#C41E3A" /> {activeId ? "Tiếp tục" : "Tự động khám phá"}</>}
          </button>
        </div>

        {/* Bottom timeline */}
        <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none"
          style={{ height: "90px", background: "linear-gradient(to top, rgba(20,14,7,0.82), transparent)" }} />
        <div className="absolute bottom-5 left-0 right-0 z-20 flex justify-center px-6"
          style={{ paddingRight: activeId ? "408px" : "24px" }}>
          <div className="flex items-end gap-4 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
            {PROVINCES_CHRONO.map((p) => {
              const isLit = litProvinces.has(p.id);
              const isActive = activeId === p.id;
              return (
                <button key={p.id} onClick={() => selectProvince(p.id)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 transition-all duration-300"
                  style={{ opacity: isLit ? 1 : 0.3 }}>
                  <span style={{
                    fontFamily: "Be Vietnam Pro", fontSize: "8px", whiteSpace: "nowrap",
                    color: isActive ? "#F0E6C8" : "#7C6248", transition: "color 0.3s",
                  }}>
                    {p.name.split("—")[0].trim().split(" ").pop()}
                  </span>
                  <div style={{
                    width: isActive ? "10px" : "6px", height: isActive ? "10px" : "6px",
                    borderRadius: "50%", transition: "all 0.3s",
                    background: isLit ? eraColors(p.year).solid : "#4A3620",
                    boxShadow: isActive ? `0 0 10px ${eraColors(p.year).mid}` : "none",
                  }} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty state hint */}
        <AnimatePresence>
          {!activeId && (
            <motion.div key="hint"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
              <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", letterSpacing: "0.3em", textTransform: "uppercase", color: "#5E4830", whiteSpace: "nowrap" }}>
                Nhấn vào tỉnh trên bản đồ để khám phá
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Province info panel — slides in from right */}
        <AnimatePresence>
          {activeProvince && (
            <motion.div key="panel"
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-0 right-0 h-full z-30 flex flex-col"
              style={{ width: "388px", background: "rgba(23,16,8,0.9)", backdropFilter: "blur(14px)", borderLeft: "1px solid #3C2E1C" }}>
              <ProvincePanel
                province={activeProvince}
                total={PROVINCES.length}
                onPrev={handlePrev}
                onNext={handleNext}
                onClose={handleClose}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* ── Founders Directory ───────────────────────────────────────────── */}
      <FoundersDirectorySection onSelectProvince={jumpToProvince} />

      {/* ── Stats Overview ───────────────────────────────────────────────── */}
      <StatsSection provinces={PROVINCES} />

      {/* ── Journey (post-1930) ──────────────────────────────────────────── */}
      <JourneySection />

      {/* ── Epilogue ─────────────────────────────────────────────────────── */}
      <section id="epilogue" className="relative py-32 px-6 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{
          backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Ba_Dinh_Square_September_2nd%2C_1945.jpg/1280px-Ba_Dinh_Square_September_2nd%2C_1945.jpg')",
          filter: "sepia(0.85) brightness(0.3) contrast(1.15)",
        }} />
        <div aria-hidden="true" className="absolute inset-0" style={{
          background: "linear-gradient(to bottom, #171008 0%, transparent 20%, transparent 80%, #171008 100%)",
        }} />
        <div className="relative z-10 max-w-2xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2 }} viewport={{ once: true, amount: 0.5 }}>
            <div className="mx-auto mb-8 w-12 h-px" style={{ background: "#C41E3A" }} />
            <h2 className="mb-6 leading-tight"
              style={{ fontFamily: "Playfair Display", fontSize: "clamp(28px,5vw,48px)", fontWeight: 800, color: "#F0E6C8" }}>
              Ngọn Lửa Đã Thắp
            </h2>
            <p className="mb-8 leading-relaxed"
              style={{ fontFamily: "Be Vietnam Pro", fontSize: "14px", color: "#8A7256" }}>
              Từ những huyện nghèo, nhà máy bụi than, lớp học ban đêm trong ánh đèn dầu —
              Đảng Cộng sản Việt Nam xây nên một mạng lưới vô hình nhưng bền vững,
              kết nối con người và mảnh đất thành một ý chí không thể bẻ gãy.
            </p>
            <p style={{ fontFamily: "Playfair Display", fontSize: "18px", color: "#C41E3A", fontStyle: "italic" }}>
              "Không có gì quý hơn độc lập, tự do."
            </p>
            <p className="mt-2" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#5E4830", letterSpacing: "0.25em" }}>
              — Hồ Chí Minh
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Credits: Team & Tools ────────────────────────────────────────── */}
      <section id="credits" className="relative py-28 px-6" style={{ borderTop: "1px solid #2A1F13" }}>
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }} viewport={{ once: true, amount: 0.4 }} className="text-center mb-16">
            <div className="mb-6 flex items-center justify-center gap-4">
              <div className="h-px w-12 bg-[#C41E3A]/60" />
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", letterSpacing: "0.4em", textTransform: "uppercase", color: "#C9A84C" }}>
                Hậu trường dự án
              </span>
              <div className="h-px w-12 bg-[#C41E3A]/60" />
            </div>
            <h2 className="mb-5" style={{ fontFamily: "Playfair Display", fontSize: "clamp(30px,5vw,48px)", fontWeight: 800, color: "#F0E6C8" }}>
              Về Nhóm Thực Hiện
            </h2>
            <p className="mx-auto max-w-2xl leading-relaxed" style={{ fontFamily: "Be Vietnam Pro", fontSize: "16px", color: "#8A7256" }}>
              Dự án học phần VRN202 — được nghiên cứu, thiết kế và xây dựng bởi nhóm sinh viên FPT University.
            </p>
          </motion.div>

          <div className="mb-8 flex items-center gap-3">
            <Users size={16} color="#C41E3A" />
            <h3 style={{ fontFamily: "Playfair Display", fontSize: "20px", color: "#F0E6C8" }}>Thành viên nhóm</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mb-20">
            {TEAM_MEMBERS.map((m, i) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, borderColor: "#C41E3A" }} transition={{ duration: 0.5, delay: i * 0.05 }}
                viewport={{ once: true, amount: 0.4 }}
                className="px-4 py-5 text-center transition-colors"
                style={{ border: "1px solid #3C2E1C", borderRadius: "2px", background: "rgba(60,46,28,0.12)" }}>
                <div style={{ fontFamily: "Playfair Display", fontSize: "15px", color: "#F0E6C8", fontWeight: 700 }}>
                  {m.name}
                </div>
                <div className="mt-2" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", letterSpacing: "0.15em", color: "#C9A84C" }}>
                  {m.id}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mb-8 flex items-center gap-3">
            <Code2 size={16} color="#C41E3A" />
            <h3 style={{ fontFamily: "Playfair Display", fontSize: "20px", color: "#F0E6C8" }}>Công nghệ &amp; công cụ sử dụng</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            {TOOLS_USED.map((t, i) => (
              <motion.span key={t} initial={{ opacity: 0, scale: 0.92 }} whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: i * 0.03 }} viewport={{ once: true, amount: 0.4 }}
                className="px-4 py-2"
                style={{
                  fontFamily: "Be Vietnam Pro", fontSize: "12px", color: "#A08C6E",
                  border: "1px solid #3C2E1C", borderRadius: "999px", background: "rgba(23,16,8,0.4)",
                }}>
                {t}
              </motion.span>
            ))}
          </div>
        </div>
      </section>

      <div className="py-6 text-center"
        style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", color: "#3C2E1C", letterSpacing: "0.3em" }}>
        ĐẢNG CỘNG SẢN VIỆT NAM · THÀNH LẬP 03/02/1930
      </div>
    </div>
  );
}
