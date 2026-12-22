// Vẽ "Xuất bản in gia phả" hàng ngang (lệnh CL 012) theo posterRowLayout,
// đơn vị mm. Dùng chung trình duyệt + script xuất PNG Node để giống hệt.
// Cách vẽ ô/nhãn/chân trang như bản theo cành 011 (posterDraw), chỉ khác
// line: nét 0,9mm, đỏ/xanh xen kẽ theo nhà, nối theo mẹ đứt nét cam.
import type { Member } from '../types/genealogy';
import { A0_MM, GAP_6_14_ID, POSTER_MM } from './posterLayout';
import { ROW_GAPS, type RowLayout } from './posterRowLayout';
import { POSTER_FONTS } from './posterFonts';
import { drawAppStyleCard, drawPosterCornerQR, drawPosterLegendCard, drawPosterTitle, drawRootScrollBox, type PosterTextSettings } from './posterDraw';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = any;

export function drawRowPoster(
  ctx: Ctx,
  layout: RowLayout,
  members: Member[],
  frameImg: unknown | null,
  dateStr: string,
  text?: PosterTextSettings,
  rootScrollImg?: unknown | null,
  martyrBadgeImg?: unknown | null,
  qrImg?: unknown | null,
  sealImg?: unknown | null,
  whiteBackground = false,
  driveQrImg?: unknown | null,
) {
  const isA0 = layout.paper === 'a0';
  const pageW = isA0 ? A0_MM.w : POSTER_MM.w;
  const pageH = isA0 ? A0_MM.h : POSTER_MM.h;
  const fontSpec = POSTER_FONTS[layout.font];
  ctx.fillStyle = whiteBackground ? '#ffffff' : '#f7ead0';
  ctx.fillRect(0, 0, pageW, pageH);
  const mmFont = (weight: number, mm: number, family = fontSpec.family) => {
    ctx.font = `${weight} ${mm}px "${family}", "Be Vietnam Pro", sans-serif`;
  };
  if (isA0) {
    // Phông nền lụa cổ đồng bộ 3 mẫu in (viền hồi văn + hoa văn chìm) cho khổ A0 ngang
    if (frameImg) {
      ctx.drawImage(frameImg, 0, 0, pageW, pageH);
    } else {
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(5, 5, pageW - 10, pageH - 10);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(8.5, 8.5, pageW - 17, pageH - 17);
    }
    const root = [...members].sort((a, b) => a.doi - b.doi)[0];
    const surname = (text?.ten_ho?.trim() || (root?.ho_ten ?? '').trim().split(/\s+/)[0] || '').toUpperCase();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleStr = surname ? `PHẢ ĐỒ ${surname} TỘC` : 'PHẢ ĐỒ DÒNG TỘC';
    ctx.fillStyle = '#991b1b';
    mmFont(800, 18, 'Be Vietnam Pro');
    ctx.fillText(titleStr, pageW / 2, 26);
    // Đường kẻ chỉ vàng trang nghiêm dưới tiêu đề
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(pageW / 2 - 140, 40);
    ctx.lineTo(pageW / 2 + 140, 40);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  } else if (whiteBackground) {
    // Bản 240x120 nền trắng sạch để dễ chỉnh sửa / ghép phông nền về sau
    const root = [...members].sort((a, b) => a.doi - b.doi)[0];
    const surname = (text?.ten_ho?.trim() || (root?.ho_ten ?? '').trim().split(/\s+/)[0] || '').toUpperCase();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleStr = surname ? `PHẢ ĐỒ ${surname} TỘC` : 'PHẢ ĐỒ DÒNG TỘC';
    ctx.fillStyle = '#991b1b';
    mmFont(800, 32, 'Be Vietnam Pro');
    ctx.fillText(titleStr, pageW / 2, 74);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pageW / 2 - 220, 98);
    ctx.lineTo(pageW / 2 + 220, 98);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  } else {
    if (frameImg) ctx.drawImage(frameImg, 0, 0, POSTER_MM.w, POSTER_MM.h);
    drawPosterTitle(ctx, members, text);
  }

  // Line gấp khúc vuông góc, vẽ trước ô.
  ctx.lineCap = 'square';
  for (const line of layout.lines) {
    ctx.beginPath();
    for (const seg of line.segments) {
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.lineWidth = ROW_GAPS.lineWidth;
    ctx.strokeStyle = line.color;
    ctx.setLineDash(line.motherLink ? [4, 3] : []);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Ô đồng bộ kiểu thẻ app: Đời 1 cuốn thư đỏ, Đời 2–5 & 15–21 thẻ bo góc có thanh tiêu đề Đời X.
  const byId = new Map(members.map((m) => [m.id, m]));
  const labelByDoi = new Map(layout.labels.map((l) => [l.doi, l.text ?? String(l.doi)]));
  for (const box of layout.boxes) {
    if (box.doi === 1) {
      drawRootScrollBox(ctx, box, rootScrollImg ?? (isA0 ? frameImg : null), isA0);
      continue;
    }
    drawAppStyleCard(ctx, box, byId, fontSpec, isA0, labelByDoi, martyrBadgeImg);
  }

  // Nhãn đời 2 dòng ở làn trái (toạ độ layout đã tránh chồng ô/line).
  ctx.textAlign = 'center';
  for (const label of layout.labels) {
    const labelStr = label.text ?? String(label.doi);
    const isRange = labelStr.includes('-') || labelStr.includes('–');
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    if (isRange) {
      ctx.roundRect(label.cx - label.r * 1.35, label.cy - label.r, label.r * 2.7, label.r * 2, label.r);
    } else {
      ctx.arc(label.cx, label.cy, label.r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    mmFont(700, isA0 ? 3.2 : 4.2, 'Be Vietnam Pro');
    ctx.fillText('ĐỜI', label.cx, label.cy - 0.5);
    mmFont(800, isRange ? (isA0 ? 4.4 : 5.2) : (isA0 ? 5.2 : 7), 'Be Vietnam Pro');
    ctx.fillText(labelStr, label.cx, label.cy + (isA0 ? 4.8 : 6.5));
  }
  ctx.textAlign = 'left';

  drawPosterLegendCard(ctx, isA0, martyrBadgeImg, driveQrImg);
  drawPosterCornerQR(ctx, isA0, qrImg, sealImg);

  // Chân trang trong khung, phía trên viền hoa văn.
  const totalDisplay = layout.originalCount ?? members.length;
  mmFont(600, isA0 ? 4.5 : 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    isA0
      ? `Khổ A0 (118,9×84,1 cm) • ${totalDisplay} người • Đỏ: Suất đinh • Xanh: Con gái • Đen: Vợ/Dâu • In ngày ${dateStr}`
      : `Khổ 240×120 cm • ${totalDisplay} người • In ngày ${dateStr}`,
    pageW / 2,
    isA0 ? pageH - 18 : POSTER_MM.h - 10,
  );
  ctx.textAlign = 'left';
}
