import { useEffect, useState } from "react";
import type { Page } from "../App";
import {
  CountUpStat,
  CursorGlow,
  NeuraHeroFx,
  ScrollReveal,
  TiltGlassCard,
} from "../components/InteractiveEffects";

interface Props {
  onNavigate: (page: Page) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

const workflowSteps = [
  {
    num: "01",
    icon: "▣",
    color: "#00f5ff",
    title: "Tiếp nhận ảnh CT DICOM",
    copy: "Tải lên chuỗi lát cắt CT sọ não theo chuẩn DICOM và tự động sắp xếp đúng thứ tự giải phẫu của bệnh nhân.",
  },
  {
    num: "02",
    icon: "◎",
    color: "#00ff88",
    title: "AI sàng lọc & phân loại",
    copy: "Mô hình học sâu quét từng lát cắt, phát hiện dấu hiệu xuất huyết nội sọ và gán mức độ ưu tiên ca khẩn cấp.",
  },
  {
    num: "03",
    icon: "◈",
    color: "#a78bfa",
    title: "Bản đồ nhiệt Heatmap",
    copy: "Khoanh vùng tổn thương nghi ngờ bằng lớp phủ nhiệt trực quan giúp bác sĩ định vị nhanh vùng cần tập trung.",
  },
  {
    num: "04",
    icon: "✓",
    color: "#38bdf8",
    title: "Bác sĩ đánh giá & ký duyệt",
    copy: "Chuyên gia xem từng lát cắt, điều chỉnh cửa sổ CT, lưu ghi chú lâm sàng và xác nhận kết quả cuối cùng.",
  },
];

const hemorrhageSubtypes = [
  {
    code: "EDH",
    icon: "◐",
    color: "#00f5ff",
    title: "Ngoài màng cứng",
    subtitle: "EPIDURAL HEMORRHAGE",
    copy: "Tụ máu giữa bản trong xương sọ và màng cứng, thường có dạng thấu kính hai mặt lồi cần ưu tiên xử trí nhanh.",
    tags: ["KHẨN CẤP", "VÙNG SỌ"],
  },
  {
    code: "SDH",
    icon: "☾",
    color: "#ff5a79",
    title: "Dưới màng cứng",
    subtitle: "SUBDURAL HEMORRHAGE",
    copy: "Xuất huyết khoang dưới màng cứng có hình liềm dọc theo bề mặt bán cầu não, được AI nhấn rõ ở cửa sổ chuyên biệt.",
    tags: ["HÌNH LIỀM", "CỬA SỔ SDH"],
  },
  {
    code: "IPH",
    icon: "◉",
    color: "#a78bfa",
    title: "Trong nhu mô não",
    subtitle: "INTRAPARENCHYMAL",
    copy: "Ổ chảy máu trực tiếp bên trong tổ chức nhu mô não, hỗ trợ khoanh vùng vị trí và theo dõi nguy cơ lan rộng.",
    tags: ["NHU MÔ NÃO", "HEATMAP"],
  },
  {
    code: "IVH",
    icon: "❖",
    color: "#f59e0b",
    title: "Trong não thất",
    subtitle: "INTRAVENTRICULAR",
    copy: "Máu lan vào hệ thống não thất trung tâm, dễ nhận diện qua phân tích đồng bộ nhiều lát cắt dọc trục.",
    tags: ["NÃO THẤT", "CẢNH BÁO CAO"],
  },
  {
    code: "SAH",
    icon: "✦",
    color: "#38bdf8",
    title: "Dưới nhện",
    subtitle: "SUBARACHNOID",
    copy: "Xuất huyết lan tỏa trong các bể đáy và rãnh vỏ não, đòi hỏi độ tương phản cao và đối chiếu cẩn trọng.",
    tags: ["RÃNH VỎ NÃO", "SÀNG LỌC NHANH"],
  },
  {
    code: "NORMAL",
    icon: "✓",
    color: "#00ff88",
    title: "Sàng lọc ca bình thường",
    subtitle: "NO HEMORRHAGE DETECTED",
    copy: "Phân tách các ca chưa ghi nhận dấu hiệu xuất huyết giúp giảm tải hàng chờ để bác sĩ dồn ưu tiên cho ca nặng.",
    tags: ["GIẢM TẢI", "PHÂN LUỒNG"],
  },
];

const techFoundations = [
  {
    title: "Trình xem DICOM trực tiếp trên web",
    metric: "3 chế độ",
    color: "#00f5ff",
    copy: "Tích hợp CornerstoneJS cho phép cuộn mượt từng lát cắt CT và chuyển nhanh cửa sổ Nhu mô não, Dưới màng cứng, Xương.",
    cite: "CornerstoneJS · WebGL DICOM Renderer",
  },
  {
    title: "Cảnh báo khẩn cấp thời gian thực",
    metric: "SignalR",
    color: "#00ff88",
    copy: "Ngay khi AI phát hiện ca nghi ngờ xuất huyết mức ưu tiên cao, hệ thống đẩy thông báo tức thời tới bác sĩ trực ca.",
    cite: "ASP.NET SignalR Hub · WebSocket",
  },
  {
    title: "Hàng đợi xử lý đa trạng thái",
    metric: "6 hàng đợi",
    color: "#a78bfa",
    copy: "Theo dõi minh bạch toàn bộ vòng đời ca bệnh từ Chờ AI, Đang xử lý, Chờ bác sĩ duyệt đến Đã xác nhận hoặc Từ chối.",
    cite: "Queue Pipeline · Entity Framework Core",
  },
  {
    title: "Lớp phủ bản đồ nhiệt AI",
    metric: "Heatmap",
    color: "#ff5a79",
    copy: "Bật tắt tức thì bản đồ nhiệt CAM chồng khớp trên lát cắt CT gốc cùng xác suất dự đoán cho từng lát cắt.",
    cite: "CAM Overlay · Chuẩn hóa theo lát cắt",
  },
  {
    title: "Quản trị & giám sát trực ca",
    metric: "RBAC",
    color: "#f59e0b",
    copy: "Phân tách rõ Cổng Bác sĩ và Cổng Quản trị, theo dõi danh sách bác sĩ đang trực, thống kê tỷ lệ xác nhận và trạng thái API.",
    cite: "Cookie Auth · ASP.NET Core 10",
  },
  {
    title: "Kiến trúc sẵn sàng mở rộng",
    metric: "< 3s",
    color: "#38bdf8",
    copy: "Tách biệt dịch vụ AI suy luận độc lập qua HTTP API có cơ chế tự thử lại khi bận, không làm gián đoạn thao tác bác sĩ.",
    cite: "Background AiWorker · Async Processing",
  },
];

export default function HomePage({ onNavigate, theme, onToggleTheme }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [ctMode, setCtMode] = useState<"brain" | "heatmap" | "bone">("heatmap");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <main className="ns-page" id="home" data-theme={theme}>
      <CursorGlow variant={theme} />

      {/* Fixed Scrolled Glass Navbar */}
      <header className={`ns-navbar ${scrolled ? "is-scrolled" : ""}`}>
        <div className="ns-navbar-inner">
          <a className="ns-brand-link" href="#home" aria-label="NeuraScan AI - Trang chủ">
            <span className="ns-logo-ring" aria-hidden="true" />
            <span className="ns-brand-wordmark">NEURASCAN</span>
          </a>

          <nav className="ns-nav-links" aria-label="Điều hướng chính">
            <a href="#home">Trang chủ</a>
            <a href="#how">Quy trình</a>
            <a href="#viewer">Trình xem CT</a>
            <a href="#subtypes">Phân loại</a>
            <a href="#architecture">Công nghệ</a>
            <a href="#portals">Cổng làm việc</a>
          </nav>

          <div className="ns-nav-actions">
            <button
              type="button"
              className="ns-theme-btn"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
            >
              <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
            </button>
            <button type="button" className="ns-btn ns-btn-primary" onClick={() => onNavigate("auth-doctor")}>
              Cổng bác sĩ →
            </button>
            <button type="button" className="ns-btn ns-btn-outline" onClick={() => onNavigate("auth-admin")}>
              Cổng quản trị
            </button>
          </div>
        </div>
      </header>

      {/* 1. Full-Bleed Cinematic Hero */}
      <section className="ns-hero">
        <NeuraHeroFx src="/images/hero-neural-ct.jpg" />

        <div className="ns-hero-content">
          <div className="ns-pill nsfx-badge-pop">
            <span className="ns-pill-dot" />
            PHÂN TÍCH CT SỌ NÃO · DEEP LEARNING · CẢNH BÁO TỨC THỜI
          </div>

          <h1>
            <span className="nsfx-title-a">Nhìn Sâu Hơn.</span>
            <span className="nsfx-title-b">Chẩn Đoán Chính Xác.</span>
          </h1>

          <p className="ns-hero-lead nsfx-rise-c">
            NeuraScan AI hỗ trợ đội ngũ y tế sàng lọc xuất huyết não trên ảnh CT DICOM, trực quan hóa bản đồ nhiệt tổn
            thương và đẩy cảnh báo khẩn cấp theo thời gian thực — giúp bác sĩ rút ngắn thời gian vàng trong cấp cứu
            thần kinh.
          </p>

          <div className="ns-hero-cta nsfx-rise-d">
            <button type="button" className="ns-btn ns-btn-primary ns-btn-lg" onClick={() => onNavigate("auth-doctor")}>
              ◉ Vào Cổng Bác Sĩ
            </button>
            <a className="ns-btn ns-btn-outline ns-btn-lg" href="#how">
              Khám Phá Công Nghệ ↓
            </a>
          </div>
        </div>

        <a href="#stats" className="ns-scroll-cue" aria-label="Cuộn xuống xem thêm">
          <span className="ns-scroll-line" />
          <span>CUỘN XUỐNG</span>
        </a>
      </section>

      {/* 2. Stats Strip (Scroll-triggered count-up counters) */}
      <section className="ns-stats-strip" id="stats" aria-label="Thông số hệ thống">
        <div className="ns-stats-grid">
          <div className="ns-stat-item">
            <div className="ns-stat-value ns-grad-text">
              <CountUpStat target={5} />
            </div>
            <div className="ns-stat-title">Loại Xuất Huyết Não</div>
            <div className="ns-stat-sub">EDH · SDH · IPH · IVH · SAH</div>
          </div>

          <div className="ns-stat-item">
            <div className="ns-stat-value ns-grad-text">
              <CountUpStat target={3} />
            </div>
            <div className="ns-stat-title">Cửa Sổ Hiển Thị CT</div>
            <div className="ns-stat-sub">Nhu mô · Dưới màng cứng · Xương</div>
          </div>

          <div className="ns-stat-item">
            <div className="ns-stat-value ns-grad-text">
              <CountUpStat target={6} />
            </div>
            <div className="ns-stat-title">Trạng Thái Hàng Đợi</div>
            <div className="ns-stat-sub">theo dõi khép kín từng ca bệnh</div>
          </div>

          <div className="ns-stat-item">
            <div className="ns-stat-value ns-grad-text">
              <CountUpStat target={24} suffix="/7" />
            </div>
            <div className="ns-stat-title">Cảnh Báo SignalR</div>
            <div className="ns-stat-sub">đẩy thông báo ca khẩn cấp tức thì</div>
          </div>

          <div className="ns-stat-item">
            <div className="ns-stat-value ns-grad-text">
              <CountUpStat target={100} suffix="%" />
            </div>
            <div className="ns-stat-title">Bác Sĩ Quyết Định</div>
            <div className="ns-stat-sub">AI gợi ý · chuyên gia xác nhận</div>
          </div>
        </div>
      </section>

      {/* 3. How It Works — Joined Dark Glass Bento Strip */}
      <section className="ns-section" id="how">
        <div className="ns-container">
          <ScrollReveal>
            <div className="ns-section-head">
              <div className="ns-eyebrow">QUY TRÌNH CÔNG NGHỆ</div>
              <h2>
                NeuraScan AI <span className="ns-grad-text">Hoạt Động Như Thế Nào</span>
              </h2>
              <p>
                Bốn bước liền mạch kết nối từ dữ liệu lát cắt DICOM đầu vào đến quyết định phê duyệt lâm sàng của bác
                sĩ chuyên khoa.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={80}>
            <div className="ns-bento-strip">
              {workflowSteps.map(step => (
                <TiltGlassCard
                  key={step.num}
                  className="ns-bento-cell"
                  maxTilt={4}
                  scale={1.008}
                  glowColor={`${step.color}33`}
                >
                  <span className="ns-bento-num" aria-hidden="true">
                    {step.num}
                  </span>
                  <div className="ns-bento-icon" style={{ color: step.color }}>
                    {step.icon}
                  </div>
                  <div className="ns-bento-bar" style={{ background: step.color }} />
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                </TiltGlassCard>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 4. Interactive CT Viewer Split Section */}
      <section className="ns-section ns-section--deep" id="viewer">
        <div className="ns-container">
          <div className="ns-split-grid">
            <ScrollReveal>
              <TiltGlassCard
                className="ns-ct-card"
                maxTilt={7}
                scale={1.015}
                glowColor="rgba(0, 245, 255, 0.24)"
              >
                <div className="ns-ct-topbar">
                  <span className="ns-ct-status">
                    <span className="ns-pill-dot" />
                    MINH HỌA TRÌNH XEM CT
                  </span>
                  <div className="ns-ct-modes" role="group" aria-label="Chọn cửa sổ hiển thị CT">
                    <button
                      type="button"
                      className={ctMode === "brain" ? "active" : ""}
                      onClick={() => setCtMode("brain")}
                    >
                      Nhu mô
                    </button>
                    <button
                      type="button"
                      className={ctMode === "heatmap" ? "active" : ""}
                      onClick={() => setCtMode("heatmap")}
                    >
                      Heatmap
                    </button>
                    <button
                      type="button"
                      className={ctMode === "bone" ? "active" : ""}
                      onClick={() => setCtMode("bone")}
                    >
                      Xương
                    </button>
                  </div>
                </div>

                <div className="ns-ct-viewport">
                  <div className="ns-ct-laser" />
                  <div className="ns-ct-cross one" />
                  <div className="ns-ct-cross two" />
                  <div className={`ns-ct-brain mode-${ctMode}`}>
                    <div className="ns-ct-lesion-a" />
                    <div className="ns-ct-lesion-b" />
                  </div>
                  <span className="ns-ct-tag tl">AXIAL · LÁT 12 / 24</span>
                  <span className="ns-ct-tag tr">
                    {ctMode === "heatmap" ? "AI HEATMAP · BẬT" : ctMode === "bone" ? "WW 2800 / WL 600" : "WW 80 / WL 40"}
                  </span>
                  <span className="ns-ct-tag bl">DICOM · CT SỌ NÃO</span>
                </div>

                <div className="ns-ct-footer">
                  <div className="ns-ct-meta">
                    <small>GỢI Ý TỪ MÔ HÌNH AI</small>
                    <strong>Nghi ngờ xuất huyết dưới màng cứng · 97.4%</strong>
                  </div>
                  <span className="ns-alert-chip">● ƯU TIÊN KHẨN CẤP</span>
                </div>
              </TiltGlassCard>
            </ScrollReveal>

            <ScrollReveal delayMs={100}>
              <div className="ns-split-copy">
                <div className="ns-pill">
                  <span className="ns-pill-dot" />
                  TRÌNH XEM LÂM SÀNG TÍCH HỢP
                </div>
                <h2>
                  Quan Sát Từng Lát Cắt.
                  <br />
                  <span className="ns-grad-text">Không Bỏ Sót Tín Hiệu.</span>
                </h2>
                <p>
                  Bác sĩ có thể cuộn chuột xem liên tiếp từng lát cắt DICOM ngay trên trình duyệt, đối chiếu lớp phủ
                  nhiệt AI và ghi nhận kết luận ngay trong cùng một màn hình.
                </p>

                <ul className="ns-diamond-list">
                  <li>
                    <span>◈</span>
                    <span>Chuyển tức thì giữa 3 cửa sổ chuẩn y khoa: Nhu mô não (80/40), Dưới màng cứng (200/80) và Xương (2800/600).</span>
                  </li>
                  <li>
                    <span>◈</span>
                    <span>Sắp xếp lát cắt tự động theo tọa độ giải phẫu DICOM thay vì thứ tự tải file ngẫu nhiên.</span>
                  </li>
                  <li>
                    <span>◈</span>
                    <span>Bật/tắt lớp phủ Heatmap AI trực tiếp trên lát cắt nghi ngờ kèm tỷ lệ xác suất chi tiết.</span>
                  </li>
                  <li>
                    <span>◈</span>
                    <span>Gửi quyết định Xác nhận (Approve) hoặc Từ chối (Deny) cùng ghi chú lâm sàng chỉ bằng một thao tác.</span>
                  </li>
                </ul>

                <button type="button" className="ns-btn ns-btn-primary ns-btn-lg" onClick={() => onNavigate("auth-doctor")}>
                  ◉ Mở Không Gian Bác Sĩ
                </button>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 5. Science Banner */}
      <section className="ns-banner">
        <ScrollReveal>
          <div className="ns-banner-inner">
            <div className="ns-eyebrow">NỀN TẢNG HỖ TRỢ LÂM SÀNG</div>
            <h2>
              Từ dữ liệu CT thô.
              <br />
              <span className="ns-grad-text">Đến bản đồ cảnh báo trực quan.</span>
            </h2>
            <p>
              Mọi ca bệnh được hệ thống chuẩn hóa, phân luồng ưu tiên tự động và hiển thị tập trung giúp đội ngũ cấp cứu
              thần kinh phản ứng nhanh và đồng bộ hơn.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. 5 Subtypes Grid (Archetypes-inspired dark neon cards) */}
      <section className="ns-section ns-section--deep" id="subtypes">
        <div className="ns-container">
          <ScrollReveal>
            <div className="ns-section-head">
              <div className="ns-pill">
                <span className="ns-pill-dot" />
                PHÂN LOẠI TỔN THƯƠNG NỘI SỌ
              </div>
              <h2>
                Nhận Diện <span className="ns-grad-text">5 Nhóm Xuất Huyết</span>
              </h2>
              <p>
                Hệ thống phân tích từng lát cắt và phân tách rõ từng thể xuất huyết nội sọ nhằm hỗ trợ bác sĩ đánh giá
                chính xác và sắp xếp thứ tự ưu tiên.
              </p>
            </div>
          </ScrollReveal>

          <div className="ns-archetype-grid">
            {hemorrhageSubtypes.map((item, idx) => (
              <ScrollReveal key={item.code} delayMs={idx * 65}>
                <TiltGlassCard
                  as="article"
                  className="ns-archetype-card"
                  maxTilt={6}
                  scale={1.018}
                  glowColor={`${item.color}30`}
                >
                  <div className="ns-arch-top">
                    <div
                      className="ns-arch-icon"
                      style={{
                        color: item.color,
                        background: `${item.color}18`,
                        border: `1px solid ${item.color}44`,
                      }}
                    >
                      {item.icon}
                    </div>
                    <span className="ns-arch-code" style={{ color: item.color }}>
                      {item.code}
                    </span>
                  </div>
                  <div>
                    <h3>{item.title}</h3>
                    <div className="ns-arch-sub">{item.subtitle}</div>
                  </div>
                  <p>{item.copy}</p>
                  <div className="ns-arch-tags">
                    {item.tags.map(tag => (
                      <span key={tag} className="ns-arch-tag" style={{ color: item.color }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </TiltGlassCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Technical Foundations (2px colored top border + big metric) */}
      <section className="ns-section" id="architecture">
        <div className="ns-container">
          <ScrollReveal>
            <div className="ns-section-head">
              <div className="ns-eyebrow">KIẾN TRÚC & HIỆU NĂNG</div>
              <h2>
                Nền Tảng <span className="ns-grad-text">Kỹ Thuật Đồng Bộ</span>
              </h2>
              <p>
                Xây dựng trên bộ công nghệ hiện đại kết hợp React, CornerstoneJS, ASP.NET Core 10, SignalR và dịch vụ
                AI tách biệt.
              </p>
            </div>
          </ScrollReveal>

          <div className="ns-research-grid">
            {techFoundations.map((card, idx) => (
              <ScrollReveal key={card.title} delayMs={idx * 65}>
                <TiltGlassCard
                  as="article"
                  className="ns-research-card"
                  maxTilt={5}
                  scale={1.015}
                  glowColor={`${card.color}2b`}
                >
                  <div className="ns-research-top-accent" style={{ background: card.color }} />
                  <div className="ns-research-head">
                    <h3>{card.title}</h3>
                    <span className="ns-research-metric" style={{ color: card.color }}>
                      {card.metric}
                    </span>
                  </div>
                  <p>{card.copy}</p>
                  <div className="ns-research-cite">{card.cite}</div>
                </TiltGlassCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Two Portals Section (Dr. Neura violet/cyan 2-column aesthetic) */}
      <section className="ns-section ns-section--violet" id="portals">
        <div className="ns-container">
          <div className="ns-portals-grid">
            <ScrollReveal>
              <div className="ns-split-copy">
                <div className="ns-pill ns-pill--violet">
                  <span className="ns-pill-dot" />
                  KHÔNG GIAN LÀM VIỆC CHUYÊN BIỆT
                </div>
                <h2>
                  Hai Cổng Trực Quan.
                  <br />
                  <span className="ns-violet-text">Một Hệ Thống Thống Nhất.</span>
                </h2>
                <p>
                  Phân quyền rõ ràng giữa quy trình đọc phim lâm sàng của bác sĩ và công tác giám sát, điều phối hệ
                  thống của quản trị viên.
                </p>

                <ul className="ns-diamond-list ns-diamond-list--violet">
                  <li>
                    <span>✦</span>
                    <span>Cổng Bác sĩ: quản lý hàng đợi ca, tạo ca mới kèm ảnh CT, xem lát cắt DICOM và phê duyệt kết quả.</span>
                  </li>
                  <li>
                    <span>✦</span>
                    <span>Cổng Quản trị: theo dõi biểu đồ mức ưu tiên, danh sách bác sĩ đang trực, cấu hình ngưỡng cảnh báo và sức khỏe API.</span>
                  </li>
                  <li>
                    <span>✦</span>
                    <span>Tích hợp nút chuyển nhanh Giao diện Tối / Sáng ngay trong không gian làm việc phù hợp phòng đọc phim.</span>
                  </li>
                </ul>

                <div className="ns-hero-cta" style={{ justifyContent: "flex-start" }}>
                  <button type="button" className="ns-btn ns-btn-violet ns-btn-lg" onClick={() => onNavigate("auth-doctor")}>
                    ◉ Vào Cổng Bác Sĩ
                  </button>
                  <button type="button" className="ns-btn ns-btn-outline ns-btn-lg" onClick={() => onNavigate("auth-admin")}>
                    Vào Cổng Quản Trị →
                  </button>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={100}>
              <div className="ns-portal-stack">
                <TiltGlassCard
                  className="ns-portal-tier"
                  maxTilt={5}
                  scale={1.015}
                  glowColor="rgba(0, 245, 255, 0.25)"
                  onClick={() => onNavigate("auth-doctor")}
                  style={{ cursor: "pointer" }}
                >
                  <div>
                    <div className="ns-portal-tier-tag" style={{ color: "#00f5ff" }}>
                      CLINICAL WORKSPACE
                    </div>
                    <h3>Cổng Bác Sĩ Chẩn Đoán</h3>
                    <p>
                      Hàng đợi ca ProcDone & Pending, trình xem ảnh DICOM đa cửa sổ, bật Heatmap AI và xác nhận lâm
                      sàng trực tiếp.
                    </p>
                  </div>
                  <button type="button" className="ns-btn ns-btn-primary" onClick={() => onNavigate("auth-doctor")}>
                    Truy cập →
                  </button>
                </TiltGlassCard>

                <TiltGlassCard
                  className="ns-portal-tier"
                  maxTilt={5}
                  scale={1.015}
                  glowColor="rgba(167, 139, 250, 0.25)"
                  onClick={() => onNavigate("auth-admin")}
                  style={{ cursor: "pointer" }}
                >
                  <div>
                    <div className="ns-portal-tier-tag" style={{ color: "#a78bfa" }}>
                      SYSTEM ADMINISTRATION
                    </div>
                    <h3>Cổng Quản Trị Hệ Thống</h3>
                    <p>
                      Thống kê ca khẩn cấp, tỷ lệ xác nhận, giám sát ca trực bác sĩ, cấu hình ngưỡng cảnh báo và kiểm
                      tra kết nối API.
                    </p>
                  </div>
                  <button type="button" className="ns-btn ns-btn-outline" onClick={() => onNavigate("auth-admin")}>
                    Truy cập →
                  </button>
                </TiltGlassCard>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 9. Clinical Notices */}
      <section className="ns-section ns-section--black" id="notice">
        <div className="ns-container">
          <ScrollReveal>
            <div className="ns-amber-eyebrow">ⓘ LƯU Ý CHUYÊN MÔN & BẢO MẬT</div>
            <div className="ns-notice-grid">
              <div className="ns-notice-card">
                <h4>Công cụ hỗ trợ chẩn đoán</h4>
                <p>
                  Kết quả phân tích và bản đồ nhiệt từ mô hình AI đóng vai trò gợi ý tham khảo, không thay thế kết luận
                  chuyên môn của bác sĩ chẩn đoán hình ảnh.
                </p>
              </div>
              <div className="ns-notice-card">
                <h4>Kiểm soát truy cập phiên làm việc</h4>
                <p>
                  Tất cả thao tác xem hồ sơ bệnh nhân, tải ảnh CT và phê duyệt ca bệnh đều yêu cầu đăng nhập và xác thực
                  phiên trực tiếp với máy chủ.
                </p>
              </div>
              <div className="ns-notice-card">
                <h4>Minh bạch nhật ký xử lý</h4>
                <p>
                  Mỗi ca bệnh đều lưu lại thời điểm tiếp nhận, mức ưu tiên, người duyệt và ghi chú chuyên môn để phục vụ
                  tra cứu và theo dõi liên tục.
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="ns-footer">
        <div className="ns-footer-top">
          <div>
            <a className="ns-brand-link" href="#home">
              <span className="ns-logo-ring" aria-hidden="true" />
              <span className="ns-brand-wordmark">NEURASCAN AI</span>
            </a>
            <p className="ns-footer-desc">
              Nền tảng hỗ trợ sàng lọc xuất huyết não trên ảnh CT sọ não, trực quan hóa DICOM và cảnh báo ca khẩn cấp
              theo thời gian thực cho đội ngũ y tế.
            </p>
          </div>

          <div className="ns-footer-col">
            <h5>Nền tảng</h5>
            <ul>
              <li><a href="#home">Trang chủ</a></li>
              <li><a href="#how">Quy trình hoạt động</a></li>
              <li><a href="#viewer">Trình xem CT</a></li>
            </ul>
          </div>

          <div className="ns-footer-col">
            <h5>Công nghệ</h5>
            <ul>
              <li><a href="#subtypes">5 nhóm xuất huyết</a></li>
              <li><a href="#architecture">Kiến trúc hệ thống</a></li>
              <li><a href="#notice">Lưu ý chuyên môn</a></li>
            </ul>
          </div>

          <div className="ns-footer-col">
            <h5>Truy cập nhanh</h5>
            <ul>
              <li><button type="button" onClick={() => onNavigate("auth-doctor")}>Cổng Bác sĩ</button></li>
              <li><button type="button" onClick={() => onNavigate("auth-admin")}>Cổng Quản trị</button></li>
            </ul>
          </div>
        </div>

        <div className="ns-disclaimer-box">
          LƯU Ý LÂM SÀNG: NEURASCAN AI LÀ HỆ THỐNG HỖ TRỢ SÀNG LỌC VÀ TRỰC QUAN HÓA HÌNH ẢNH CT PHỤC VỤ NGHIÊN CỨU &amp;
          HỖ TRỢ CHUYÊN MÔN. MỌI QUYẾT ĐỊNH CHẨN ĐOÁN VÀ ĐIỀU TRỊ PHẢI DO BÁC SĨ CHUYÊN KHOA XÁC NHẬN.
        </div>

        <div className="ns-footer-credit">© 2026 NEURASCAN AI · DỰ ÁN CHẨN ĐOÁN HÌNH ẢNH THẦN KINH PBL6</div>
      </footer>
    </main>
  );
}
