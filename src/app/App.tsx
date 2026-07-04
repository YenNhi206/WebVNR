import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { X, ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";

// ── Inline GeoJSON — no external fetch needed ─────────────────────────────────

// Vietnam outline (geographically accurate, ~45 key points, clockwise from NW)
const VN_OUTLINE: [number, number][] = [
  [102.15, 22.50], [103.50, 22.95], [104.00, 23.38], [105.20, 23.38],
  [106.00, 22.85], [107.00, 22.00], [108.00, 21.52], [107.38, 21.00],
  [106.95, 20.90], [106.35, 20.20], [106.05, 19.78], [105.72, 19.05],
  [106.50, 18.30], [106.62, 17.52], [107.12, 16.92], [107.85, 16.42],
  [108.22, 16.08], [108.58, 15.62], [108.95, 14.92], [109.15, 14.02],
  [109.32, 13.18], [109.48, 12.55], [109.18, 11.55], [108.35, 10.82],
  [107.32, 10.32], [106.88, 10.05], [106.45, 9.62],  [105.78, 9.25],
  [104.82, 8.62],  [104.45, 9.95],  [103.98, 10.10], [104.40, 10.52],
  [105.12, 11.02], [106.02, 11.35], [107.05, 11.82], [107.82, 12.52],
  [107.55, 14.98], [106.55, 16.52], [106.05, 17.22], [104.88, 18.00],
  [103.82, 19.52], [104.48, 20.00], [103.72, 20.52], [102.52, 21.52],
  [102.18, 22.20], [102.15, 22.50],
];

// Historical province polygons (simplified, geographically positioned)
const PROVINCE_POLYS: Record<string, [number, number][]> = {
  "ha-noi":    [[105.28,21.38],[105.82,21.35],[106.02,21.15],[105.98,20.85],[105.70,20.68],[105.28,20.72],[105.10,21.05],[105.28,21.38]],
  "hai-phong": [[106.45,21.12],[106.95,21.08],[107.05,20.82],[106.88,20.65],[106.52,20.65],[106.42,20.92],[106.45,21.12]],
  "thanh-hoa": [[104.62,20.62],[105.95,20.48],[106.05,20.05],[105.82,19.68],[105.35,19.48],[104.78,19.58],[104.62,19.95],[104.62,20.62]],
  "nghe-an":   [[103.55,19.98],[105.68,19.58],[105.78,19.18],[105.52,18.85],[104.88,18.65],[103.75,18.92],[103.52,19.45],[103.55,19.98]],
  "ha-tinh":   [[104.98,18.85],[106.38,18.52],[106.55,18.05],[106.28,17.82],[105.62,17.72],[104.95,17.95],[104.88,18.42],[104.98,18.85]],
  "hue":       [[107.02,16.82],[107.85,16.75],[108.18,16.48],[107.95,16.12],[107.55,16.02],[107.00,16.22],[106.95,16.58],[107.02,16.82]],
  "quang-nam": [[107.32,16.18],[108.05,16.05],[108.55,15.85],[108.60,15.38],[108.28,15.10],[107.65,15.08],[107.35,15.42],[107.28,15.88],[107.32,16.18]],
  "binh-dinh": [[108.22,14.65],[109.12,14.28],[109.22,13.88],[108.90,13.55],[108.42,13.52],[108.18,13.88],[108.18,14.28],[108.22,14.65]],
  "sai-gon":   [[106.40,11.18],[106.92,11.15],[107.05,10.82],[106.88,10.48],[106.55,10.38],[106.30,10.62],[106.25,10.95],[106.40,11.18]],
  "my-tho":    [[105.80,10.72],[106.58,10.68],[106.65,10.32],[106.28,10.08],[105.88,10.12],[105.75,10.42],[105.80,10.72]],
};

// Build inline GeoJSON FeatureCollection
function buildGeo() {
  const features: object[] = [
    {
      type: "Feature",
      properties: { id: "_outline" },
      geometry: { type: "Polygon", coordinates: [VN_OUTLINE] },
    },
    ...Object.entries(PROVINCE_POLYS).map(([id, coords]) => ({
      type: "Feature",
      properties: { id },
      geometry: { type: "Polygon", coordinates: [coords] },
    })),
  ];
  return { type: "FeatureCollection", features };
}

const VN_GEO = buildGeo();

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
  lon: number;
  lat: number;
  image: string;
  cell: PartyCell;
  story: { opening: string; bullets: string[] };
}

const PROVINCES: Province[] = [
  {
    id: "ha-noi", name: "Hà Nội", month: "Tháng 3, 1930", order: 1,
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
    id: "hai-phong", name: "Hải Phòng", month: "Tháng 4, 1930", order: 2,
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
    id: "thanh-hoa", name: "Thanh Hóa", month: "Tháng 7, 1930", order: 3,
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
    id: "nghe-an", name: "Nghệ An", month: "Tháng 3, 1930", order: 4,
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
    id: "ha-tinh", name: "Hà Tĩnh", month: "Tháng 4, 1930", order: 5,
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
    id: "hue", name: "Huế — Thừa Thiên", month: "Tháng 4, 1930", order: 6,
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
    id: "quang-nam", name: "Quảng Nam", month: "28/3/1930", order: 7,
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
    id: "binh-dinh", name: "Bình Định", month: "Tháng 6, 1930", order: 8,
    lon: 108.92, lat: 14.17,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=700&h=380&fit=crop&auto=format",
    cell: {
      district: "Huyện Tuy Phước",
      location: "Làng Nhơn Thành, huyện Tuy Phước",
      date: "Tháng 6 năm 1930",
      founders: ["Trần Lương", "Nguyễn Trân"],
      members: "4 đảng viên — giáo viên và nông dân",
      keyEvent: "Chỉ 6 tháng sau: Nông hội Đỏ bí mật có mặt ở 12 làng — tốc độ lan rộng nhanh nhất Nam Trung Bộ",
    },
    story: {
      opening: "Đất võ trời văn — tinh thần thượng võ hòa quyện ý chí cách mạng.",
      bullets: [
        "Hội tập võ và lễ hội đình làng là vỏ bọc cho các cuộc họp bí mật",
        "6 tháng: Nông hội Đỏ có mặt ở 12 làng xã — kỷ lục tốc độ lan rộng",
        "Cuối 1930: An Nhơn, Phù Cát, Hoài Ân đều có chi bộ Đảng",
      ],
    },
  },
  {
    id: "sai-gon", name: "Sài Gòn — Gia Định", month: "Tháng 3, 1930", order: 9,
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
    id: "my-tho", name: "Mỹ Tho", month: "Tháng 4, 1930", order: 10,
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
];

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
            if (gid === "_outline") {
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="#131008"
                  stroke="#2A1C0E"
                  strokeWidth={0.8}
                  style={{ default: { outline: "none" }, hover: { outline: "none" }, pressed: { outline: "none" } }}
                />
              );
            }
            const isLit = litProvinces.has(gid);
            const isActive = activeId === gid;
            const isHov = hovered === gid;
            return (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill={isActive ? "#C41E3A" : isLit ? "rgba(196,30,58,0.62)" : isHov ? "rgba(196,30,58,0.35)" : "#1C1408"}
                stroke={isLit || isHov ? "#C41E3A" : "#2A1C0E"}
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
      {PROVINCES.filter((p) => litProvinces.has(p.id)).map((p) => (
        <Marker key={p.id} coordinates={[p.lon, p.lat]}>
          <circle r={7} fill="rgba(196,30,58,0.18)" filter="url(#dot-glow)"
            style={{ animation: "pingPulse 2.2s ease-in-out infinite" }} />
          <circle r={3} fill="#C41E3A" filter="url(#dot-glow)" />
        </Marker>
      ))}

      {/* Province label on hover / active */}
      {(hovered || activeId) && (() => {
        const id = hovered || activeId;
        const p = PROVINCES.find((pr) => pr.id === id);
        if (!p) return null;
        return (
          <Marker key={p.id + "-lbl"} coordinates={[p.lon, p.lat]}>
            <text y={-14} textAnchor="middle" fill="#F0E6C8" fontSize="9"
              fontFamily="Be Vietnam Pro" fontWeight="700"
              style={{ pointerEvents: "none", userSelect: "none" }}>
              {p.name.split("—")[0].trim()}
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
        <div className="absolute top-0 left-0 bg-[#C41E3A] px-3 py-1.5">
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
          color: "rgba(196,30,58,0.2)", lineHeight: 1, userSelect: "none",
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
            Bản đồ lan rộng · 1930
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-px w-8" style={{ background: "#C41E3A" }} />
            <span style={{ fontFamily: "Be Vietnam Pro", fontSize: "8px", color: "#4A3520" }}>
              {litProvinces.size}/{PROVINCES.length} tỉnh thành lập
            </span>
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
                    background: isLit ? "#C41E3A" : "#2A1C0E",
                    boxShadow: isActive ? "0 0 10px rgba(196,30,58,0.7)" : "none",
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
