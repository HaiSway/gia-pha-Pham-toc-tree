// Vẽ "Xuất bản in gia phả" hàng ngang (lệnh CL 012) theo posterRowLayout,
// đơn vị mm. Dùng chung trình duyệt + script xuất PNG Node để giống hệt.
// Cách vẽ ô/nhãn/chân trang như bản theo cành 011 (posterDraw), chỉ khác
// line: nét 0,9mm, đỏ/xanh xen kẽ theo nhà, nối theo mẹ đứt nét cam.
import type { Member } from '../types/genealogy';
import { A0_MM, GAP_6_14_ID, POSTER_MM } from './posterLayout';
import { ROW_GAPS, type RowLayout } from './posterRowLayout';
import { POSTER_FONTS } from './posterFonts';
import { drawPosterTitle, type PosterTextSettings } from './posterDraw';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = any;

export function drawRowPoster(
  ctx: Ctx,
  layout: RowLayout,
  members: Member[],
  frameImg: unknown | null,
  dateStr: string,
  text?: PosterTextSettings,
) {
  const isA0 = layout.paper === 'a0';
  const pageW = isA0 ? A0_MM.w : POSTER_MM.w;
  const pageH = isA0 ? A0_MM.h : POSTER_MM.h;
  const fontSpec = POSTER_FONTS[layout.font];
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(0, 0, pageW, pageH);
  const mmFont = (weight: number, mm: number, family = fontSpec.family) => {
    ctx.font = `${weight} ${mm}px "${family}", "Be Vietnam Pro", sans-serif`;
  };
  if (isA0) {
    // Khung kép cổ điển trang trọng cho khổ A0 ngang
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(5, 5, pageW - 10, pageH - 10);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(8.5, 8.5, pageW - 17, pageH - 17);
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

  // Ô: nền trắng ngà đặc, viền đỏ; chồng đỏ, vợ đen, con gái xanh dương.
  // Ô cùng hàng cao bằng nhau (layout đã cho h = chiều cao hàng).
  const byId = new Map(members.map((m) => [m.id, m]));
  for (const box of layout.boxes) {
    const isGapBanner = box.id === GAP_6_14_ID;
    const isA0RootScroll = isA0 && box.doi === 1;
    const isA0Early = isA0 && box.doi >= 2 && box.doi <= 5;
    if (isA0RootScroll) {
      if (frameImg) {
        ctx.drawImage(frameImg, box.x, box.y, box.w, box.h);
      } else {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(box.x, box.y, box.w, box.h);
      }
      // Viết tên Cụ Tổ màu vàng kim trang trọng ngay giữa cuốn thư đỏ
      const cx = box.x + box.w / 2;
      const cy = box.y + box.h * 0.50;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde68a';
      mmFont(700, 5.0, 'Be Vietnam Pro');
      ctx.fillText('THỦY TỔ', cx, cy - 12);
      ctx.fillStyle = '#fef08a';
      mmFont(800, 8.0, 'Be Vietnam Pro');
      ctx.fillText(`CỤ ${box.member.ho_ten.toUpperCase()}`, cx, cy + 1.5);
      const rootLife = box.textLines.find((l) => l.kind === 'life')?.text;
      if (rootLife) {
        ctx.fillStyle = '#fde68a';
        mmFont(600, 4.6, 'Be Vietnam Pro');
        ctx.fillText(rootLife, cx, cy + 13.5);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      continue;
    }
    ctx.fillStyle = isGapBanner ? '#991b1b' : isA0Early ? '#fffbeb' : '#fffdf5';
    ctx.strokeStyle = isGapBanner ? '#f59e0b' : isA0Early ? '#991b1b' : '#b91c1c';
    ctx.lineWidth = isGapBanner ? 1.1 : isA0Early ? 1.0 : (box.doi <= 4 ? 0.7 : 0.5);
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.fill();
    ctx.stroke();
    if (isA0Early) {
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 0.45;
      ctx.strokeRect(box.x + 1.4, box.y + 1.4, box.w - 2.8, box.h - 2.8);
    }
    // Khối cột dọc: chia chiều cao theo nội dung từng người (không chia đều —
    // người có vợ nhiều dòng hơn, chia đều làm chữ tràn đáy ô, vd
    // một ô vợ chồng đời sâu tràn năm 2004 ra ngoài, 14/12).
    // Phần tự nhiên = tổng dòng + đệm 4mm; chiều cao dư của hàng chia tỉ lệ.
    const personLines = box.persons.map((person) => {
      const ids = new Set([person.member.id, ...person.wives.map((w) => w.id)]);
      return box.textLines.filter((l) => ids.has(l.memberId));
    });
    const natural = personLines.map(
      (lines) => 4 + lines.reduce((s, l) => s + l.fontMm * 1.25 + l.gapBeforeMm, 0),
    );
    const naturalTotal = natural.reduce((a, b) => a + b, 0) + (box.persons.length - 1) * 2;
    const slotScale = box.kind === 'block' && naturalTotal > 0 ? box.h / naturalTotal : 1;
    const slotTops: number[] = [];
    const slotHeights: number[] = [];
    {
      let acc = box.y;
      natural.forEach((h, i) => {
        if (i > 0) acc += 2 * slotScale;
        slotTops.push(acc);
        slotHeights.push(h * slotScale);
        acc += h * slotScale;
      });
    }
    if (box.kind === 'block') {
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 0.35;
      for (let i = 1; i < slotTops.length; i++) {
        const y = slotTops[i] - 1 * slotScale;
        ctx.beginPath();
        ctx.moveTo(box.x + 1, y);
        ctx.lineTo(box.x + box.w - 1, y);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // Chữ căn giữa chiều cao ô (ô cùng hàng cao bằng nhau); khối cột dọc
    // chia chiều cao theo nội dung từng người, chữ căn giữa phần của mình.
    const drawLines = (lines: typeof box.textLines, top: number, slotH: number) => {
      const totalH = lines.reduce((sum, l) => sum + l.fontMm * 1.25 + l.gapBeforeMm, 0);
      let cursor = top + Math.max(2, (slotH - totalH) / 2);
      for (const line of lines) {
        cursor += line.gapBeforeMm;
        const person = byId.get(line.memberId);
        const color =
          line.memberId === GAP_6_14_ID ? '#fef3c7'
          : line.kind === 'placeholder' ? '#e60000'
          : line.kind === 'wife' ? '#1c1917'
          : person?.vai_tro === 'con_gai' ? '#0000cc'
          : line.kind === 'life' && person?.vai_tro === 'vo_dau' ? '#1c1917'
          : '#e60000';
        mmFont(fontSpec.weight, line.fontMm);
        ctx.fillStyle = color;
        ctx.fillText(line.text, box.x + box.w / 2, cursor + line.fontMm * fontSpec.capHeightEm + line.fontMm * 0.12);
        cursor += line.fontMm * 1.25;
      }
    };
    if (box.kind === 'block') {
      personLines.forEach((lines, i) => drawLines(lines, slotTops[i], slotHeights[i]));
    } else {
      drawLines(box.textLines, box.y, box.h);
    }
    ctx.textAlign = 'left';
  }

  // Nhãn đời 2 dòng ở làn trái (toạ độ layout đã tránh chồng ô/line).
  ctx.textAlign = 'center';
  for (const label of layout.labels) {
    const labelStr = label.text ?? String(label.doi);
    const isRange = labelStr.includes('–');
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

  // Chân trang trong khung, phía trên viền hoa văn.
  const totalDisplay = layout.originalCount ?? members.length;
  mmFont(600, isA0 ? 4.5 : 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    isA0
      ? `Khổ A0 (118,9×84,1 cm) • ${totalDisplay} người • Đỏ: Suất đinh • Xanh: Con gái • Đen: Vợ/Dâu • In ngày ${dateStr}`
      : `Khổ 120×240 cm • ${totalDisplay} người • In ngày ${dateStr}`,
    pageW / 2,
    isA0 ? pageH - 13 : POSTER_MM.h - 38,
  );
  ctx.textAlign = 'left';
}
