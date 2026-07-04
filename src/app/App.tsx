import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { X, ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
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
    image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1548534612-5e618851b7e3?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=700&h=380&fit=crop&auto=format",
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
    id: "my-tho", name: "Mỹ Tho", month: "Tháng 4, 1930", order: 54, year: 1930,
    lon: 106.35, lat: 10.45,
    image: "https://images.unsplash.com/photo-1598300056393-4afd99d9b28f?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1598300056393-4afd99d9b28f?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1548534612-5e618851b7e3?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1548534612-5e618851b7e3?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1598300056393-4afd99d9b28f?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1548534612-5e618851b7e3?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=700&h=380&fit=crop&auto=format",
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
    id: "dak-nong", name: "Đắk Nông", month: "25/12/2003", order: 41, year: 2004,
    lon: 107.687, lat: 12.23,
    image: "https://images.unsplash.com/photo-1598300056393-4afd99d9b28f?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1548534612-5e618851b7e3?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1598300056393-4afd99d9b28f?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1548534612-5e618851b7e3?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1598300056393-4afd99d9b28f?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1559181567-c3190100191e?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&h=380&fit=crop&auto=format",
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
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&h=380&fit=crop&auto=format",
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

// ── Vietnam Map ───────────────────────────────────────────────────────────────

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
                fill={isActive ? era.solid : isLit ? era.mid : isHov ? "rgba(196,30,58,0.35)" : "#1C1408"}
                stroke={isLit || isHov ? era.solid : "#2A1C0E"}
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
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Photo */}
      <div className="relative flex-shrink-0" style={{ height: "200px" }}>
        <img src={province.image} alt={province.name} className="w-full h-full object-cover"
          style={{ filter: "sepia(0.75) contrast(1.1) brightness(0.78)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          opacity: 0.2, mixBlendMode: "overlay",
        }} />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0A0704] to-transparent" />
        {/* Badge */}
        <div className="absolute top-0 left-0 px-3 py-1.5" style={{ background: eraColors(province.year).solid }}>
          <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", letterSpacing: "0.3em", color: "#fff", textTransform: "uppercase" }}>
            {province.month}
          </span>
        </div>
        {/* Close */}
        <button onClick={onClose}
          className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center bg-[rgba(8,6,4,0.7)] border border-[#2A1C0E] hover:border-[#C41E3A] transition-colors"
          style={{ borderRadius: "1px" }}>
          <X size={13} color="#9A8060" />
        </button>
        {/* Order numeral */}
        <div className="absolute bottom-2 right-3" style={{
          fontFamily: "Playfair Display", fontSize: "44px", fontWeight: 900,
          color: eraColors(province.year).low.replace("0.35", "0.2"), lineHeight: 1, userSelect: "none",
        }}>
          {province.order}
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
          <div className="border border-[#2A1F14] bg-[#0C0906]" style={{ borderRadius: "1px" }}>
            <div className="flex items-center gap-2 px-3 py-2 border-b border-[#2A1F14]">
              <span style={{ color: "#C41E3A", fontSize: "8px" }}>◆</span>
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", letterSpacing: "0.28em", textTransform: "uppercase", color: "#5A4030" }}>
                Chi bộ Đảng đầu tiên
              </span>
            </div>
            <div className="px-3 py-3 space-y-2.5">
              {[
                { label: "Huyện/Quận", val: province.cell.district, cls: "text-[#C4B490]" },
                { label: "Địa điểm",   val: province.cell.location,  cls: "text-[#C4B490]" },
                { label: "Đảng viên",  val: province.cell.members,   cls: "text-[#9A8060]" },
              ].map((r) => (
                <div key={r.label} className="flex gap-2">
                  <div className="w-20 flex-shrink-0" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#3A2515", paddingTop: "1px" }}>
                    {r.label}
                  </div>
                  <div className={r.cls} style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", lineHeight: 1.45 }}>
                    {r.val}
                  </div>
                </div>
              ))}
              {/* Date prominent */}
              <div className="flex gap-2 items-baseline">
                <div className="w-20 flex-shrink-0" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#3A2515" }}>
                  Thời gian
                </div>
                <div style={{ fontFamily: "Playfair Display", fontSize: "13px", fontWeight: 700, color: "#C41E3A" }}>
                  {province.cell.date}
                </div>
              </div>
              {/* Founders */}
              <div className="flex gap-2">
                <div className="w-20 flex-shrink-0" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#3A2515", paddingTop: "2px" }}>
                  Người lập
                </div>
                <div className="flex flex-wrap gap-1">
                  {province.cell.founders.map((f) => (
                    <span key={f} className="px-1.5 py-0.5 border border-[#2A1F14] bg-[#120D08]"
                      style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#7A6448", borderRadius: "1px" }}>
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {/* Key event */}
            <div className="px-3 pb-3 border-t border-[#1E150D]" style={{ paddingTop: "10px" }}>
              <div className="mb-1" style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", letterSpacing: "0.22em", textTransform: "uppercase", color: "#3A2515" }}>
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
                style={{ fontFamily: "Be Vietnam Pro", fontSize: "12px", color: "#6A5438", lineHeight: 1.6 }}>
                <span className="text-[#C41E3A] flex-shrink-0 mt-1" style={{ fontSize: "7px" }}>◆</span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Nav footer */}
      <div className="flex-shrink-0 border-t border-[#1E150D] px-4 py-3 flex items-center justify-between bg-[#0A0704]">
        <button onClick={onPrev} disabled={province.order === 1}
          className="flex items-center gap-1.5 hover:text-[#C41E3A] transition-colors disabled:opacity-20"
          style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#5A4030" }}>
          <ChevronLeft size={13} /> Trước
        </button>
        <div className="flex items-center gap-1">
          {PROVINCES.map((p) => (
            <div key={p.id} className="h-[3px] rounded-full transition-all duration-300"
              style={{
                width: p.id === province.id ? "18px" : "4px",
                background: p.order <= province.order ? "#C41E3A" : "#2A1F14",
              }}
            />
          ))}
        </div>
        <button onClick={onNext} disabled={province.order === total}
          className="flex items-center gap-1.5 hover:text-[#C41E3A] transition-colors disabled:opacity-20"
          style={{ fontFamily: "Be Vietnam Pro", fontSize: "11px", color: "#5A4030" }}>
          Sau <ChevronRight size={13} />
        </button>
      </div>
    </div>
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
    const idx = PROVINCES.findIndex((p) => p.id === activeId);
    if (idx < PROVINCES.length - 1) selectProvince(PROVINCES[idx + 1].id);
  };
  const handlePrev = () => {
    const idx = PROVINCES.findIndex((p) => p.id === activeId);
    if (idx > 0) selectProvince(PROVINCES[idx - 1].id);
  };
  const handleClose = () => { setActiveId(null); setIsPlaying(false); };

  // Auto-play engine
  useEffect(() => {
    if (!isPlaying) { if (autoRef.current) clearTimeout(autoRef.current); return; }
    const idx = PROVINCES.findIndex((p) => p.id === activeId);
    const next = idx + 1;
    if (next >= PROVINCES.length) { setIsPlaying(false); return; }
    autoRef.current = setTimeout(() => selectProvince(PROVINCES[next].id, false), 2800);
    return () => { if (autoRef.current) clearTimeout(autoRef.current); };
  }, [isPlaying, activeId]);

  const startAuto = () => {
    if (!activeId) selectProvince(PROVINCES[0].id, false);
    setIsPlaying(true);
  };

  const activeProvince = activeId ? PROVINCES.find((p) => p.id === activeId) : null;

  return (
    <div style={{ background: "#080604", color: "#F0E6C8" }} className="overflow-x-hidden">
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
      <section className="relative flex items-center justify-center overflow-hidden" style={{ height: "100vh" }}>
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920&h=1080&fit=crop&auto=format')",
          filter: "sepia(0.9) brightness(0.2) contrast(1.3)", transform: "scale(1.05)",
        }} />
        <div aria-hidden="true" className="absolute inset-0" style={{
          background: "radial-gradient(ellipse 110% 100% at 50% 55%, rgba(8,6,4,0.15) 0%, rgba(8,6,4,0.92) 100%)",
        }} />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0"
          style={{ height: "200px", background: "linear-gradient(to bottom, transparent, #080604)" }} />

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
              style={{ fontFamily: "Be Vietnam Pro", fontSize: "clamp(14px,1.6vw,16px)", color: "#8A7050" }}>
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

      {/* ── Full-screen Map ───────────────────────────────────────────────── */}
      <section ref={mapRef} className="relative" style={{ height: "100vh", overflow: "hidden" }}>

        {/* Map fills 100% */}
        <div className="absolute inset-0 bg-[#080604]">
          <VietnamMap litProvinces={litProvinces} activeId={activeId} onSelect={selectProvince} />
        </div>

        {/* Vignette */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{
          background: "radial-gradient(ellipse 85% 85% at 50% 50%, transparent 35%, rgba(3,2,1,0.75) 100%)",
        }} />

        {/* Top-left label */}
        <div className="absolute top-6 left-6 z-10">
          <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", letterSpacing: "0.38em", textTransform: "uppercase", color: "#3A2515" }}>
            Bản đồ lan rộng · 1929 – 1949
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-px w-8" style={{ background: "#C41E3A" }} />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#4A3520" }}>
              {litProvinces.size}/{PROVINCES.length} tỉnh thành lập
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: ERA_COLORS.early.solid }} />
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#4A3520" }}>1929–1930</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: ERA_COLORS.later.solid }} />
              <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#4A3520" }}>Sau 1930</span>
            </div>
          </div>
        </div>

        {/* Top-right controls */}
        <div className="absolute top-6 z-10"
          style={{ right: activeId ? "calc(388px + 20px)" : "20px" }}>
          <button
            onClick={activeId ? () => setIsPlaying((v) => !v) : startAuto}
            className="flex items-center gap-2 px-4 py-2 border border-[#2A1C0E] bg-[rgba(8,6,4,0.82)] hover:border-[#C41E3A] transition-colors"
            style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#7A6448", letterSpacing: "0.12em", borderRadius: "1px" }}>
            {isPlaying
              ? <><Pause size={11} color="#C9A84C" /> Tạm dừng</>
              : <><Play size={11} color="#C41E3A" /> {activeId ? "Tiếp tục" : "Tự động khám phá"}</>}
          </button>
        </div>

        {/* Bottom timeline */}
        <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none"
          style={{ height: "90px", background: "linear-gradient(to top, rgba(3,2,1,0.95), transparent)" }} />
        <div className="absolute bottom-5 left-0 right-0 z-20 flex justify-center px-6"
          style={{ paddingRight: activeId ? "408px" : "24px" }}>
          <div className="flex items-end gap-4 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
            {PROVINCES.map((p) => {
              const isLit = litProvinces.has(p.id);
              const isActive = activeId === p.id;
              return (
                <button key={p.id} onClick={() => selectProvince(p.id)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 transition-all duration-300"
                  style={{ opacity: isLit ? 1 : 0.3 }}>
                  <span style={{
                    fontFamily: "Be Vietnam Pro", fontSize: "8px", whiteSpace: "nowrap",
                    color: isActive ? "#F0E6C8" : "#5A4030", transition: "color 0.3s",
                  }}>
                    {p.name.split("—")[0].trim().split(" ").pop()}
                  </span>
                  <div style={{
                    width: isActive ? "10px" : "6px", height: isActive ? "10px" : "6px",
                    borderRadius: "50%", transition: "all 0.3s",
                    background: isLit ? eraColors(p.year).solid : "#2A1C0E",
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
              <div style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", letterSpacing: "0.3em", textTransform: "uppercase", color: "#3A2515", whiteSpace: "nowrap" }}>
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
              style={{ width: "388px", background: "rgba(8,6,4,0.95)", backdropFilter: "blur(14px)", borderLeft: "1px solid #1E150D" }}>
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

      {/* ── Epilogue ─────────────────────────────────────────────────────── */}
      <section className="relative py-32 px-6 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1599571234909-29ed5d1321d6?w=1920&h=700&fit=crop&auto=format')",
          filter: "sepia(1) brightness(0.13) contrast(1.2)",
        }} />
        <div aria-hidden="true" className="absolute inset-0" style={{
          background: "linear-gradient(to bottom, #080604 0%, transparent 20%, transparent 80%, #080604 100%)",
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
              style={{ fontFamily: "Be Vietnam Pro", fontSize: "14px", color: "#6A5438" }}>
              Từ những huyện nghèo, nhà máy bụi than, lớp học ban đêm trong ánh đèn dầu —
              Đảng Cộng sản Việt Nam xây nên một mạng lưới vô hình nhưng bền vững,
              kết nối con người và mảnh đất thành một ý chí không thể bẻ gãy.
            </p>
            <p style={{ fontFamily: "Playfair Display", fontSize: "18px", color: "#C41E3A", fontStyle: "italic" }}>
              "Không có gì quý hơn độc lập, tự do."
            </p>
            <p className="mt-2" style={{ fontFamily: "Be Vietnam Pro", fontSize: "10px", color: "#3A2515", letterSpacing: "0.25em" }}>
              — Hồ Chí Minh
            </p>
          </motion.div>
        </div>
      </section>

      <div className="py-6 text-center"
        style={{ fontFamily: "Be Vietnam Pro", fontSize: "9px", color: "#1E150D", letterSpacing: "0.3em" }}>
        ĐẢNG CỘNG SẢN VIỆT NAM · THÀNH LẬP 03/02/1930
      </div>
    </div>
  );
}
