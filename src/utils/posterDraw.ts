// Vẽ phả đồ khổ lớn theo posterLayout (đơn vị mm). Dùng chung cho trình
// duyệt (printExport.renderPosterCanvas) và script xuất PNG bằng Node
// (@napi-rs/canvas) để hai đường vẽ giống hệt nhau. Lệnh CL 011 lần 3.
import type { Member } from '../types/genealogy';
import { GAP_6_14_ID, POSTER_MM, POSTER_TITLE_ZONE, POSTER_COUPLET_ZONE, cardHeaderHeightMm, isStandaloneDau, martyrBadgeHeightMm, type PosterBox, type PosterLayout } from './posterLayout';
import { isMartyrMember } from './genealogyRules';
import { POSTER_FONTS } from './posterFonts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctx = any;


// Tiêu đề trên dải chiếu thư đỏ của ảnh nền không chữ: vẽ chữ vàng
// "GIA PHẢ DÒNG TỘC HỌ <họ của Cụ Tổ>" để bản chia sẻ không trống tên họ.
export interface PosterTextSettings { ten_ho?: string; cau_doi_trai?: string; cau_doi_phai?: string }
export const DEFAULT_COUPLET_LEFT = 'Muôn Thuở Công Thành Danh Hiển Đạt';
export const DEFAULT_COUPLET_RIGHT = 'Nghìn Thu Đức Sáng Họ Phồn Vinh';
// Ảnh nền trống chữ (017): app tự viết cuộn thư + câu đối đúng vị trí cuộn thư và cột câu đối.
/** Vẽ chữ uốn cong theo vòng cung cuốn thư (tâm vòng tròn nằm dưới cuốn thư). */
function drawArchedText(
  ctx: Ctx,
  text: string,
  cx: number,
  apexY: number,
  radius: number,
  letterSpacingMm: number,
) {
  const chars = Array.from(text);
  if (!chars.length) return;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + letterSpacingMm * Math.max(0, chars.length - 1);
  const centerY = apexY + radius;
  let cursor = -totalW / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const w = widths[i];
    const angle = (cursor + w / 2) / radius;
    ctx.save();
    ctx.translate(cx, centerY);
    ctx.rotate(angle);
    ctx.translate(0, -radius);
    ctx.fillStyle = '#450a0a';
    ctx.fillText(ch, 0.75, 0.75);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    cursor += w + letterSpacingMm;
  }
}

export function drawPosterTitle(ctx: Ctx, members: Member[], text?: PosterTextSettings) {
  const root = [...members].sort((a, b) => a.doi - b.doi)[0];
  const surname = (text?.ten_ho?.trim() || (root?.ho_ten ?? '').trim().split(/\s+/)[0] || '').toUpperCase();
  const titleFont = (s: number) => { ctx.font = `700 ${s}px "Barlow Semi Condensed", "Be Vietnam Pro", sans-serif`; };
  const fitArc = (t: string, maxMm: number, maxW: number, spacing: number) => {
    let s = maxMm;
    titleFont(s);
    while (s > 10) {
      const w = Array.from(t).reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) + spacing * Math.max(0, t.length - 1);
      if (w <= maxW) break;
      s -= 0.8;
      titleFont(s);
    }
    return s;
  };
  const line1 = 'PHẢ ĐỒ';
  const line2 = surname ? `${surname} TỘC` : 'PHẠM TỘC';
  const titleCx = (POSTER_TITLE_ZONE.x0 + POSTER_TITLE_ZONE.x1) / 2; // tâm lòng cuốn thư đỏ son (1200mm)
  // Hai vòng cung đồng tâm (tâm tại y = 384mm) ôm khít đường cong cuốn thư:
  // "PHẢ ĐỒ" nhỏ hơn ở trên, "PHẠM TỘC" lớn trang trọng bên dưới.
  const arcCenterY = 384;
  const size1 = fitArc(line1, 18.5, POSTER_TITLE_ZONE.maxTextW * 0.78, 1.4);
  titleFont(size1);
  drawArchedText(ctx, line1, titleCx, POSTER_TITLE_ZONE.line1Y, arcCenterY - POSTER_TITLE_ZONE.line1Y, 1.4);

  const size2 = fitArc(line2, 28, POSTER_TITLE_ZONE.maxTextW, 1.2);
  titleFont(size2);
  drawArchedText(ctx, line2, titleCx, POSTER_TITLE_ZONE.line2Y, arcCenterY - POSTER_TITLE_ZONE.line2Y, 1.2);

  // Câu đối thư pháp dọc 2 bên kèm khung liễn cổ điển trang trọng (viền đỏ son - vàng kim + họa tiết hồi văn góc + đài sen).
  const drawCoupletFrame = (cx: number, topY: number, botY: number, halfW: number) => {
    const x0 = cx - halfW;
    const w = halfW * 2;
    const h = botY - topY;
    ctx.save();
    // Đổ bóng mềm tạo chiều sâu cho khung liễn
    ctx.shadowColor = 'rgba(69, 10, 10, 0.18)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    // Nền giấy lụa vàng kem cổ điển
    const bgGrad = ctx.createLinearGradient(x0, topY, x0 + w, botY);
    bgGrad.addColorStop(0, 'rgba(255, 251, 235, 0.90)');
    bgGrad.addColorStop(0.5, 'rgba(254, 243, 199, 0.78)');
    bgGrad.addColorStop(1, 'rgba(255, 251, 235, 0.90)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x0, topY, w, h);
    ctx.shadowColor = 'transparent';

    // Viền 3 lớp trang trọng: ngoài đỏ son, giữa vàng kim, trong nâu đồng
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(x0, topY, w, h);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x0 + 2.6, topY + 2.6, w - 5.2, h - 5.2);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 0.55;
    ctx.strokeRect(x0 + 4.8, topY + 4.8, w - 9.6, h - 9.6);

    // Họa tiết góc hồi văn (4 góc đối xứng)
    const drawCorner = (gx: number, gy: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 11);
      ctx.lineTo(0, 0);
      ctx.lineTo(11, 0);
      ctx.moveTo(3.5, 8.5);
      ctx.lineTo(3.5, 3.5);
      ctx.lineTo(8.5, 3.5);
      ctx.stroke();
      ctx.restore();
    };
    drawCorner(x0 + 5.2, topY + 5.2, 1, 1);
    drawCorner(x0 + w - 5.2, topY + 5.2, -1, 1);
    drawCorner(x0 + 5.2, botY - 5.2, 1, -1);
    drawCorner(x0 + w - 5.2, botY - 5.2, -1, -1);

    // Thanh trục liễn gỗ son viền vàng ở đầu & cuối khung
    for (const barY of [topY - 3.6, botY + 0.6]) {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x0 - 4, barY, w + 8, 3.0);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 0.65;
      ctx.strokeRect(x0 - 4, barY, w + 8, 3.0);
    }

    // Hoa văn đầu & đuôi câu đối (đài sen mây đối xứng sắc nét)
    const drawFinial = (fy: number, dir: 1 | -1) => {
      ctx.save();
      ctx.translate(cx, fy);
      ctx.scale(1, dir);
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.25;
      // Nụ hoa sen chính giữa
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(9, -10, 0, -2);
      ctx.quadraticCurveTo(-9, -10, 0, -20);
      ctx.fillStyle = 'rgba(217, 119, 6, 0.32)';
      ctx.fill();
      ctx.stroke();
      // Hai cánh mây uốn lượn hai bên
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 4, -5);
        ctx.bezierCurveTo(side * 14, -18, side * 27, -13, side * 24, -2);
        ctx.bezierCurveTo(side * 22, 2, side * 15, -1, side * 16, -6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(side * 6, -13);
        ctx.quadraticCurveTo(side * 16, -24, side * 11, -28);
        ctx.stroke();
      }
      // Hạt châu vàng đỉnh hoa văn
      ctx.beginPath();
      ctx.arc(0, -26, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawFinial(topY - 4, 1);
    drawFinial(botY + 4, -1);
    ctx.restore();
  };

  const coupletWords = (t: string) => t.trim().split(/\s+/).filter(Boolean);
  const toTitleCase = (w: string) => w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w;
  const coupletFontStr = (size: number) => `700 ${size}px "Charm", "Noto Serif", Georgia, serif`;
  const coupletSize = (words: string[]) => {
    if (!words.length) return 38;
    const step = Math.min(68, 560 / words.length);
    let size = Math.min(40, step * 0.72);
    do {
      ctx.font = coupletFontStr(size);
      if (Math.max(...words.map((w) => ctx.measureText(toTitleCase(w)).width)) <= POSTER_COUPLET_ZONE.maxTextW) break;
      size -= 1.5;
    } while (size > 18);
    return size;
  };
  const rawLeft = text?.cau_doi_trai?.trim() || '';
  const rawRight = text?.cau_doi_phai?.trim() || '';
  const leftWords = coupletWords(
    !rawLeft || rawLeft === 'Phúc Đức Tổ Tiên Gieo Trồng Từ Kiếp Trước' ? DEFAULT_COUPLET_LEFT : rawLeft
  );
  const rightWords = coupletWords(
    !rawRight || rawRight === 'Nhân Tâm Con Cháu Bồi Đắp Mãi Về Sau' ? DEFAULT_COUPLET_RIGHT : rawRight
  );
  const sharedSize = Math.min(coupletSize(leftWords), coupletSize(rightWords));
  const couplet = (words: string[], cx: number) => {
    if (!words.length) return;
    // Đẩy 2 câu đối lên cao 5cm (50mm: từ 285..915 lên 235..865)
    const frameTop = 235, frameBot = 865;
    drawCoupletFrame(cx, frameTop, frameBot, 32);
    const top = frameTop + 34, bottom = frameBot - 34;
    const step = Math.min(68, (bottom - top) / words.length);
    ctx.font = coupletFontStr(sharedSize);
    ctx.fillStyle = '#450a0a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y0 = (top + bottom) / 2 - ((words.length - 1) * step) / 2;
    words.forEach((w, i) => ctx.fillText(toTitleCase(w), cx, y0 + i * step));
  };
  couplet(leftWords, POSTER_COUPLET_ZONE.leftCx);
  couplet(rightWords, POSTER_COUPLET_ZONE.rightCx);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}


/** Vẽ ô Cụ Tổ (Đời 1) trong cuốn thư lưỡng long đỏ: CHỈ viết tên Cụ cỡ lớn, rõ nét màu vàng kim. */
export function drawRootScrollBox(
  ctx: Ctx,
  box: PosterBox,
  rootScrollImg: unknown | null,
  isA0: boolean,
) {
  if (rootScrollImg) {
    ctx.drawImage(rootScrollImg, box.x, box.y, box.w, box.h);
  } else {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(box.x + 1.5, box.y + 1.5, box.w - 3, box.h - 3);
  }
  const rawName = (box.member.ho_ten || '').trim().toUpperCase();
  const displayName = rawName.startsWith('CỤ ') ? rawName : `CỤ ${rawName}`;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h * 0.46; // vị trí cân đối chữ chính trong lòng cuốn thư
  const maxTextW = box.w * 0.72;
  let nameMm = isA0 ? 12.5 : 17.5;
  const minMm = isA0 ? 7.5 : 10.5;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  while (nameMm > minMm) {
    ctx.font = `800 ${nameMm}px "Noto Serif", Georgia, serif`;
    if (ctx.measureText(displayName).width <= maxTextW) break;
    nameMm -= 0.4;
  }
  const titleMm = isA0 ? 5.8 : 8.2;
  let subMm = isA0 ? 7.8 : 11.2;
  const subLabel = 'PHẠM HÙNG (范雄)';
  while (subMm > (isA0 ? 5.2 : 7.5)) {
    ctx.font = `700 ${subMm}px "Noto Serif", "Noto Serif CJK SC", Georgia, serif`;
    if (ctx.measureText(subLabel).width <= maxTextW * 0.92) break;
    subMm -= 0.3;
  }
  // Dòng 1: THỦY TỔ
  ctx.font = `700 ${titleMm}px "Noto Serif", Georgia, serif`;
  ctx.fillStyle = '#450a0a';
  ctx.fillText('THỦY TỔ', cx + 0.45, box.y + box.h * 0.28 + 0.45);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('THỦY TỔ', cx, box.y + box.h * 0.28);
  // Dòng 2: CỤ PHẠM VĂN HÙNG - kéo cao thanh thoát chuẩn chữ đại tự cuốn thư
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 1.22);
  ctx.font = `800 ${nameMm}px "Noto Serif", Georgia, serif`;
  ctx.fillStyle = '#450a0a';
  ctx.fillText(displayName, 0.5, 0.45);
  ctx.fillStyle = '#fef08a';
  ctx.fillText(displayName, 0, 0);
  ctx.restore();
  // Dòng 3: PHẠM HÙNG (范雄) viết hoa, cao thanh thoát sát chữ chính
  ctx.save();
  ctx.translate(cx, box.y + box.h * 0.65);
  ctx.scale(1, 1.16);
  ctx.font = `700 ${subMm}px "Noto Serif", "Noto Serif CJK SC", Georgia, serif`;
  ctx.fillStyle = '#450a0a';
  ctx.fillText(subLabel, 0.45, 0.4);
  ctx.fillStyle = '#fde68a';
  ctx.fillText(subLabel, 0, 0);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}


/** Vẽ 1 ô thành viên (hoặc băng Đời 6-14) đồng bộ giao diện thẻ trong app:
 *  bo góc, thanh tiêu đề màu "Đời X" (đỏ suất đinh / xanh con gái / xám con dâu),
 *  tên ngắt tiếng sắc nét, năm sinh-mất gọn, gạch ngang mảnh ngăn cách vợ/chồng. */
export function drawAppStyleCard(
  ctx: Ctx,
  box: PosterBox,
  byId: Map<string, Member>,
  fontSpec: { family: string; weight: number; capHeightEm: number },
  isA0: boolean,
  labelByDoi?: Map<number, string>,
  martyrBadgeImg?: unknown | null,
) {
  const mmFont = (weight: number, mm: number, family = fontSpec.family) => {
    ctx.font = `${weight} ${mm}px "${family}", "Be Vietnam Pro", sans-serif`;
  };
  const isGapBanner = box.id === GAP_6_14_ID;
  const isEarly = box.doi >= 2 && box.doi <= 5;
  const radius = isGapBanner ? (isA0 ? 4.0 : 5.6) : (isA0 ? 1.4 : 2.0);
  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  };

  if (isGapBanner) {
    // Băng Đời 6 - Đời 14 đồng bộ hệt giao diện app: nền chuyển sắc đỏ gụ sang trọng,
    // viền vàng kim bo tròn, dòng 1 "ĐỜI 6 - ĐỜI 14" chữ vàng, dòng 2 chữ trắng đậm.
    ctx.save();
    ctx.shadowColor = 'rgba(69, 10, 10, 0.25)';
    ctx.shadowBlur = isA0 ? 2.2 : 3.2;
    ctx.shadowOffsetY = isA0 ? 0.8 : 1.2;
    const grad = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y);
    grad.addColorStop(0, '#450a0a');
    grad.addColorStop(0.5, '#7f1d1d');
    grad.addColorStop(1, '#450a0a');
    ctx.fillStyle = grad;
    drawRoundRect(box.x, box.y, box.w, box.h, radius);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = isA0 ? 1.0 : 1.45;
    drawRoundRect(box.x, box.y, box.w, box.h, radius);
    ctx.stroke();

    const cx = box.x + box.w / 2;
    const maxW = box.w - (isA0 ? 12 : 20);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Dòng 1: ĐỜI 6 - ĐỜI 14 (vàng kim, giãn chữ nhẹ như trong app)
    const topLabel = 'ĐỜI 6 - ĐỜI 14';
    const topSize = isA0 ? 3.4 : 4.8;
    const tracking = isA0 ? 0.55 : 0.85;
    mmFont(700, topSize, 'Be Vietnam Pro');
    ctx.fillStyle = '#fbbf24';
    const topChars = Array.from(topLabel);
    const topWidths = topChars.map((ch) => ctx.measureText(ch).width);
    const topTotalW = topWidths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, topChars.length - 1);
    let tx = cx - topTotalW / 2;
    const topY = box.y + box.h * 0.31;
    for (let i = 0; i < topChars.length; i++) {
      ctx.fillText(topChars[i], tx + topWidths[i] / 2, topY);
      tx += topWidths[i] + tracking;
    }

    // Dòng 2: 9 ĐỜI THẤT TRUYỀN PHẢ KÝ - ĐANG TIẾP TỤC TRA CỨU (trắng đậm, tự co vừa khung)
    const mainLabel = '9 ĐỜI THẤT TRUYỀN PHẢ KÝ - ĐANG TIẾP TỤC TRA CỨU';
    let mainSize = isA0 ? 4.8 : 6.8;
    mmFont(800, mainSize, 'Be Vietnam Pro');
    while (mainSize > 3.0 && ctx.measureText(mainLabel).width > maxW) {
      mainSize -= 0.2;
      mmFont(800, mainSize, 'Be Vietnam Pro');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mainLabel, cx, box.y + box.h * 0.68);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return;
  }

  const origMember = byId.get(box.member.id) ?? box.member;
  const role = origMember.vai_tro;
  const theme =
    role === 'con_gai'
      ? { bg: '#f0f9ff', border: '#0369a1', bar: '#0369a1', barText: '#f0f9ff', name: '#0c4a6e' }
      : role === 'vo_dau'
        ? { bg: '#fafaf9', border: '#44403c', bar: '#292524', barText: '#fafaf9', name: '#1c1917' }
        : { bg: isEarly ? '#fffbeb' : '#fffdf5', border: isEarly ? '#991b1b' : '#b91c1c', bar: '#991b1b', barText: '#fef3c7', name: '#7f1d1d' };

  const headerH = cardHeaderHeightMm(box.doi, false, isA0 ? 'a0' : '120x240');
  const realDoi = labelByDoi?.get(box.doi) ?? String(origMember.doi ?? box.doi);

  // 1. Nền ô bo góc
  ctx.fillStyle = theme.bg;
  drawRoundRect(box.x, box.y, box.w, box.h, radius);
  ctx.fill();

  // 2. Thanh tiêu đề màu "Đời X" cắt khít bo góc trên
  if (headerH > 0) {
    ctx.save();
    drawRoundRect(box.x, box.y, box.w, box.h, radius);
    ctx.clip();
    ctx.fillStyle = theme.bar;
    ctx.fillRect(box.x, box.y, box.w, headerH);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.barText;
    mmFont(700, isA0 ? 1.95 : 2.7, 'Be Vietnam Pro');
    ctx.fillText(`Đời ${realDoi}`, box.x + box.w / 2, box.y + headerH * 0.54);
  }

  // 3. Viền bo góc theo giới tính/vai trò
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = isEarly ? (isA0 ? 0.85 : 1.05) : (isA0 ? 0.5 : 0.65);
  drawRoundRect(box.x, box.y, box.w, box.h, radius);
  ctx.stroke();

  // 4. Vùng nội dung dưới thanh tiêu đề
  const bodyY = box.y + headerH;
  const bodyH = Math.max(1, box.h - headerH);

  const drawPersonLines = (lines: typeof box.textLines, top: number, slotH: number, personMember?: Member) => {
    const targetM = personMember ?? origMember;
    const showMartyr = Boolean(martyrBadgeImg && isMartyrMember(targetM));
    const badgeSpaceH = showMartyr ? martyrBadgeHeightMm(targetM, isA0 ? 'a0' : '120x240') : 0;
    const totalH = lines.reduce((sum, l) => sum + l.fontMm * 1.25 + l.gapBeforeMm, 0) + badgeSpaceH;
    let cursor = top + Math.max(1.2, (slotH - totalH) / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let prevMemberId = '';
    for (const line of lines) {
      const isWifeDivider =
        line.kind === 'wife' &&
        line.gapBeforeMm > 0 &&
        prevMemberId !== '' &&
        line.memberId !== prevMemberId &&
        !isStandaloneDau(origMember);
      if (isWifeDivider) {
        const divY = cursor + line.gapBeforeMm * 0.45;
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = isA0 ? 0.28 : 0.38;
        ctx.beginPath();
        ctx.moveTo(box.x + 1.4, divY);
        ctx.lineTo(box.x + box.w - 1.4, divY);
        ctx.stroke();
      }
      cursor += line.gapBeforeMm;
      const person = byId.get(line.memberId);
      const color =
        line.kind === 'placeholder' ? '#991b1b'
        : line.kind === 'wife' ? '#292524'
        : line.kind === 'life' ? (person?.vai_tro === 'vo_dau' ? '#78716c' : '#57534e')
        : person?.vai_tro === 'con_gai' ? '#0c4a6e'
        : '#7f1d1d';
      mmFont(fontSpec.weight, line.fontMm);
      ctx.fillStyle = color;
      ctx.fillText(line.text, box.x + box.w / 2, cursor + line.fontMm * fontSpec.capHeightEm + line.fontMm * 0.12);
      cursor += line.fontMm * 1.25;
      prevMemberId = line.memberId;
    }
    if (showMartyr && martyrBadgeImg) {
      const maxH = isA0 ? 4.8 : 6.4;
      const maxW = Math.max(3, box.w - 2.2);
      const aspect = 256 / 228;
      let drawH = maxH;
      let drawW = drawH * aspect;
      if (drawW > maxW) {
        drawW = maxW;
        drawH = drawW / aspect;
      }
      const imgX = box.x + (box.w - drawW) / 2;
      const imgY = cursor + Math.max(0.4, (badgeSpaceH - drawH) / 2);
      ctx.drawImage(martyrBadgeImg, imgX, imgY, drawW, drawH);
    }
    ctx.textAlign = 'left';
  };

  if (box.kind === 'block' && box.persons.length > 1) {
    const personLines = box.persons.map((person) => {
      const ids = new Set([person.member.id, ...person.wives.map((w) => w.id)]);
      return box.textLines.filter((l) => ids.has(l.memberId));
    });
    const natural = personLines.map(
      (lines) => 3 + lines.reduce((sum, l) => sum + l.fontMm * 1.25 + l.gapBeforeMm, 0),
    );
    const naturalTotal = natural.reduce((a, b) => a + b, 0) + (box.persons.length - 1) * 1.8;
    const slotScale = naturalTotal > 0 ? bodyH / naturalTotal : 1;
    let acc = bodyY;
    personLines.forEach((lines, i) => {
      if (i > 0) {
        const divY = acc + 0.9 * slotScale;
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = isA0 ? 0.3 : 0.4;
        ctx.beginPath();
        ctx.moveTo(box.x + 1.2, divY);
        ctx.lineTo(box.x + box.w - 1.2, divY);
        ctx.stroke();
        acc += 1.8 * slotScale;
      }
      const sh = natural[i] * slotScale;
      drawPersonLines(lines, acc, sh, box.persons[i]?.member);
      acc += sh;
    });
  } else {
    drawPersonLines(box.textLines, bodyY, bodyH);
  }
}


/** Vẽ khung mã QR + hướng dẫn vào App & mật khẩu thành viên công khai ("phamtoc")
 *  vào góc trên bên phải còn trống của bản in (tự căn kích thước cho khổ A0 và 120×240). */

/** Vẽ bảng "QUY ƯỚC LẬP VÀ CÁCH XEM PHẢ ĐỒ HỌ PHẠM TỘC" ở góc trống trên bên trái
 *  của bản in (đối xứng với khung QR ở góc trên bên phải). */
export function drawPosterLegendCard(
  ctx: Ctx,
  isA0: boolean,
  martyrBadgeImg?: unknown | null,
  driveQrImg?: unknown | null,
) {
  // Bố cục cân đối theo bản xuất in chuẩn: cách thoáng làn nhãn Đời bên trái
  // và không chạm Đời 17-18 ở dưới, kèm mã QR Kho tài liệu Google Drive cạnh Lời tri ân.
  const x = isA0 ? 46 : 224;
  const y = isA0 ? 48 : 234;
  const w = isA0 ? 278 : 340;
  const h = isA0 ? 340 : 446;
  const r = isA0 ? 4.2 : 5.5;

  const roundRect = (rx: number, ry: number, rw: number, rh: number, rr: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(rx, ry, rw, rh, rr);
    else ctx.rect(rx, ry, rw, rh);
  };

  // Nền giấy dó vàng ngà & viền kép cổ điển
  ctx.fillStyle = '#fffbeb';
  roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = isA0 ? 1.2 : 1.6;
  ctx.stroke();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = isA0 ? 0.5 : 0.7;
  roundRect(x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(1, r - 1.4));
  ctx.stroke();

  // Dải tiêu đề đỏ son trên cùng
  const hdrH = isA0 ? 20 : 26;
  ctx.save();
  roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x, y, w, hdrH);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = `700 ${isA0 ? 6.0 : 8.1}px "Noto Serif", Georgia, serif`;
  ctx.fillText('QUY ƯỚC LẬP PHẢ & CÁCH XEM PHẢ ĐỒ', x + w / 2, y + hdrH * 0.37);
  ctx.fillStyle = '#fde68a';
  ctx.font = `italic 500 ${isA0 ? 3.35 : 4.4}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('Kính trình các cụ cao niên & con cháu họ Phạm - Liên Minh, Vụ Bản, Nam Định', x + w / 2, y + hdrH * 0.76);

  const padX = isA0 ? 7.5 : 9.5;
  const innerW = w - padX * 2;
  const textX = x + padX;
  let cy = y + hdrH + (isA0 ? 4.8 : 6.0);
  const bodyColor = '#29150c';
  const brownWarm = '#5c2d12';

  const drawWrapped = (txt: string, startX: number, maxW: number, fontStr: string, color: string, step: number) => {
    ctx.font = fontStr;
    ctx.fillStyle = color;
    const words = txt.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, startX, cy);
        cy += step;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, startX, cy);
      cy += step;
    }
  };

  const drawRichSegments = (segs: { text: string; font: string; color: string }[], startX: number, yPos: number) => {
    let cx = startX;
    for (const seg of segs) {
      ctx.font = seg.font;
      ctx.fillStyle = seg.color;
      ctx.fillText(seg.text, cx, yPos);
      cx += ctx.measureText(seg.text).width;
    }
  };

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // 1. KHỐI NỔI BẬT: NGÀY LỄ TRỌNG & KỴ NHẬT TIỀN NHÂN (ÂM LỊCH)
  const leBoxTop = cy;
  const leBoxH = isA0 ? 57 : 72;
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = isA0 ? 0.65 : 0.9;
  roundRect(textX - (isA0 ? 1.8 : 2.4), leBoxTop, innerW + (isA0 ? 3.6 : 4.8), leBoxH, isA0 ? 2.2 : 3.0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  roundRect(textX - (isA0 ? 1.8 : 2.4), leBoxTop, isA0 ? 1.9 : 2.5, leBoxH, isA0 ? 0.9 : 1.2);
  ctx.fill();

  const leX = textX + (isA0 ? 2.6 : 3.8);
  const leW = innerW - (isA0 ? 4.2 : 6.0);
  const leHdrSize = isA0 ? 4.65 : 6.0;
  const leTxtSize = isA0 ? 3.7 : 4.75;
  const leStep = isA0 ? 4.85 : 6.15;
  cy = leBoxTop + (isA0 ? 6.4 : 8.4);
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${leHdrSize}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('NGÀY LỄ TRỌNG & KỴ NHẬT TIỀN NHÂN (ÂM LỊCH)', leX, cy);
  cy += isA0 ? 5.4 : 7.0;

  drawRichSegments([
    { text: '• ', font: `800 ${leTxtSize}px "Be Vietnam Pro", sans-serif`, color: '#991b1b' },
    { text: 'Tiết Thanh Minh ', font: `700 ${leTxtSize}px "Be Vietnam Pro", sans-serif`, color: '#7f1d1d' },
    { text: 'tại Từ đường họ Phạm (theo Bản văn tế Thanh Minh).', font: `500 ${leTxtSize}px "Be Vietnam Pro", sans-serif`, color: bodyColor },
  ], leX, cy);
  cy += leStep;

  drawWrapped(
    '• Con cháu các chi về dâng hương tưởng niệm tiền nhân và cập nhật nhân đinh mới trong năm.',
    leX, leW, `500 ${leTxtSize}px "Be Vietnam Pro", sans-serif`, bodyColor, leStep,
  );
  cy += isA0 ? 0.8 : 1.2;

  ctx.fillStyle = '#7f1d1d';
  ctx.font = `700 ${isA0 ? 3.65 : 4.7}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('6 ngày giỗ (Âm lịch) cụ thể của các cụ Đời 2-4:', leX, cy);
  cy += isA0 ? 5.0 : 6.4;

  const col2X = leX + (isA0 ? 132 : 164);
  const leReg = `500 ${leTxtSize}px "Be Vietnam Pro", sans-serif`;
  const leBold = `800 ${leTxtSize}px "Be Vietnam Pro", sans-serif`;
  const anniversaries: [string, string, string, string][] = [
    ['• Cụ Trọng Tiến (Đời 2): ', '18/8 ÂL', '• Cụ bà Từ Chiến (Đời 2): ', '12/5 ÂL'],
    ['• Cụ Trọng Tứ / Phúc Nghiêm (Đời 3): ', '16/7 ÂL', '• Cụ bà Từ Cẩn (Đời 3): ', '16/12 ÂL'],
    ['• Cụ Trọng Nội / Phúc Liêm (Đời 4): ', '11/8 ÂL', '• Cụ bà Từ Hiền (Đời 4): ', '4/4 ÂL'],
  ];
  for (const [lLbl, lDate, rLbl, rDate] of anniversaries) {
    drawRichSegments([{ text: lLbl, font: leReg, color: bodyColor }, { text: lDate, font: leBold, color: '#991b1b' }], leX, cy);
    drawRichSegments([{ text: rLbl, font: leReg, color: bodyColor }, { text: rDate, font: leBold, color: '#991b1b' }], col2X, cy);
    cy += isA0 ? 5.1 : 6.4;
  }

  // 2. MỤC I, II, III: QUY ƯỚC LẬP PHẢ & CÁCH XEM
  const secFont = isA0 ? 3.9 : 5.15;
  const bodyFont = isA0 ? 3.15 : 4.05;
  const lineStep = isA0 ? 4.05 : 5.15;

  cy = leBoxTop + leBoxH + (isA0 ? 5.8 : 7.6);
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${secFont}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('I. Thứ tự và cách đọc phả đồ', textX, cy);
  cy += lineStep + (isA0 ? 0.35 : 0.5);
  drawWrapped(
    '• Sắp xếp từ trên xuống dưới theo thứ tự các đời, từ Đời thứ 1 (Thủy Tổ) đến Đời thứ 21; trong mỗi thế hệ, từ trái sang phải theo con trưởng đến con thứ.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, bodyColor, lineStep,
  );
  drawWrapped(
    '• Đường nối liền: Quan hệ huyết thống từ cha xuống các con; phối màu đỏ, xanh để thuận tiện tra cứu từng nhánh.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, bodyColor, lineStep,
  );
  drawWrapped(
    '• Đường nối đứt nét màu cam: Nhánh con gái họ Phạm và dòng con cháu bên ngoại.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, bodyColor, lineStep,
  );

  cy += isA0 ? 1.4 : 2.0;
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${secFont}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('II. Quy ước màu sắc và ký hiệu', textX, cy);
  cy += lineStep + (isA0 ? 0.35 : 0.5);

  const swatches: { kind: 'box' | 'star' | 'm' | 'martyr'; color: string; bold: string; desc: string }[] = [
    { kind: 'box', color: '#b91c1c', bold: 'Khung đỏ:', desc: 'Nam giới thuộc dòng họ Phạm, nối dòng huyết thống.' },
    { kind: 'box', color: '#0369a1', bold: 'Khung xanh:', desc: 'Nữ giới sinh ra trong họ Phạm.' },
    { kind: 'box', color: '#292524', bold: 'Chữ đen dưới gạch ngang:', desc: 'Ghi tên người phối ngẫu (vợ) của nam giới.' },
    { kind: 'star', color: '#dc2626', bold: 'Sao đỏ:', desc: 'Đánh dấu người trưởng nhánh hoặc người đảm nhiệm gìn giữ hương hỏa theo từng nhánh.' },
    { kind: 'm', color: '#92400e', bold: '[M]:', desc: 'Người đã khuất - kính ghi để tưởng nhớ các bậc tiền nhân.' },
    { kind: 'martyr', color: '#b91c1c', bold: 'Quân hiệu QĐNDVN:', desc: 'Ghi nhận liệt sĩ, những người đã hy sinh vì độc lập, tự do của Tổ quốc.' },
  ];

  const iconW = isA0 ? 4.2 : 5.3;
  for (const sw of swatches) {
    const iy = cy - (isA0 ? 2.8 : 3.6);
    if (sw.kind === 'box') {
      ctx.fillStyle = sw.color;
      roundRect(textX, iy, iconW - 0.8, iconW - 0.8, 0.7);
      ctx.fill();
    } else if (sw.kind === 'star') {
      ctx.fillStyle = sw.color;
      ctx.font = `800 ${isA0 ? 3.9 : 5.0}px "Be Vietnam Pro", sans-serif`;
      ctx.fillText('★', textX + 0.15, cy);
    } else if (sw.kind === 'm') {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = isA0 ? 0.35 : 0.45;
      roundRect(textX, iy, iconW - 0.6, iconW - 0.6, 0.7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.font = `800 ${isA0 ? 2.6 : 3.3}px "Be Vietnam Pro", sans-serif`;
      ctx.fillText('M', textX + (isA0 ? 0.55 : 0.75), cy - (isA0 ? 0.3 : 0.4));
    } else if (sw.kind === 'martyr') {
      if (martyrBadgeImg) {
        ctx.drawImage(martyrBadgeImg, textX - 0.15, iy - 0.3, iconW + 0.2, (iconW + 0.2) * (228 / 256));
      } else {
        ctx.fillStyle = '#b91c1c';
        ctx.fillText('✪', textX + 0.15, cy);
      }
    }
    drawWrapped(
      `${sw.bold} ${sw.desc}`,
      textX + iconW + (isA0 ? 1.2 : 1.6),
      innerW - iconW - (isA0 ? 1.2 : 1.6),
      `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`,
      bodyColor,
      lineStep,
    );
    cy += isA0 ? 0.15 : 0.25;
  }

  cy += isA0 ? 1.2 : 1.8;
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${secFont}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('III. Nguyên tắc lập phả và lưu giữ gia phả', textX, cy);
  const p3Font = isA0 ? 2.8 : 3.65;
  const p3Step = isA0 ? 3.55 : 4.6;
  cy += p3Step + (isA0 ? 0.25 : 0.35);
  const principles = [
    '• Tôn trọng sự thật lịch sử: Việc lập phả căn cứ vào các nguồn tư liệu đã được đối chiếu, xác minh. Không suy diễn hoặc tự ý xác lập quan hệ huyết thống khi chưa đủ căn cứ.',
    '• Con gái và dòng ngoại: Trân trọng ghi nhận các thành viên nữ cùng con cháu bên ngoại để gìn giữ tình thân nội - ngoại. Bản in chung trình bày dòng ngoại đến đời cháu ngoại; các thế hệ tiếp theo được tiếp tục lưu giữ trong gia phả điện tử.',
    '• Tư liệu thất truyền: Phả ký từ Đời 6 đến Đời 14 hiện chưa tìm lại được, ghi nhận tại mục "9 ĐỜI THẤT TRUYỀN PHẢ KÝ". Kính mong các bậc cao niên và con cháu tiếp tục sưu tầm, đối chiếu để từng bước phục dựng.',
    '• Các nhánh chưa nối phả: Những chi, nhánh đã xác định được hậu duệ nhưng chưa đủ căn cứ xác định liên kết với các đời trước được ghi nhận và trình bày riêng, chờ bổ sung tư liệu xác thực.',
    '• Bổ sung và đính chính: Con cháu các chi có trách nhiệm cung cấp, bổ sung thông tin. Mọi đính chính cần được xem xét, xác minh trước khi cập nhật vào gia phả chính thức.',
    '• Lưu giữ và kế thừa: Gia phả là di sản chung của dòng họ, được bảo tồn bằng bản in và bản điện tử, trao truyền qua các thế hệ nhằm gìn giữ nguồn cội, gia phong và tình thân nội tộc.',
  ];
  for (const item of principles) {
    drawWrapped(
      item,
      textX, innerW, `500 ${p3Font}px "Be Vietnam Pro", sans-serif`, bodyColor, p3Step,
    );
  }

  // 3. LỜI TRI ÂN + MÃ QR KHO TÀI LIỆU GOOGLE DRIVE (đặt song song như bản in chuẩn)
  cy += isA0 ? 1.4 : 2.0;
  const triBoxTop = cy;
  const bottomPad = isA0 ? 9.5 : 12.5;
  const triBoxH = Math.max(isA0 ? 58 : 78, (y + h - bottomPad) - triBoxTop);
  const hasDriveQr = Boolean(driveQrImg);
  const qrBoxGap = hasDriveQr ? (isA0 ? 3.5 : 4.5) : 0;
  const qrBoxW = hasDriveQr ? (isA0 ? 64 : 84) : 0;
  const triOuterX = textX - (isA0 ? 1.8 : 2.4);
  const triOuterW = innerW + (isA0 ? 3.6 : 4.8) - (hasDriveQr ? qrBoxW + qrBoxGap : 0);

  ctx.fillStyle = '#fef9e7';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = isA0 ? 0.55 : 0.75;
  roundRect(triOuterX, triBoxTop, triOuterW, triBoxH, isA0 ? 2.0 : 2.8);
  ctx.fill();
  ctx.stroke();

  const triX = triOuterX + (isA0 ? 3.2 : 4.4);
  const triW = triOuterW - (isA0 ? 6.4 : 8.8);
  const triHdrFont = `italic 700 ${isA0 ? 3.6 : 4.7}px "Noto Serif", Georgia, serif`;
  const triFont = `italic 700 ${isA0 ? 2.75 : 3.55}px "Noto Serif", Georgia, serif`;
  const triStep = isA0 ? 3.55 : 4.55;

  cy = triBoxTop + (isA0 ? 4.8 : 6.4);
  ctx.fillStyle = brownWarm;
  ctx.font = triHdrFont;
  ctx.fillText('LỜI TRI ÂN', triX, cy);
  cy += isA0 ? 4.0 : 5.2;

  const gratitudeParas = [
    'Trân trọng tri ân các bậc cao niên đã gìn giữ những tư liệu quý báu cùng toàn thể con cháu các chi, nhánh đã đóng góp công sức và thông tin để hoàn thành bản phả đồ này.',
    'Phả đồ được phục dựng trên cơ sở bản Gia phả họ Phạm Tộc dịch Quốc văn tháng 10 năm 2012 (thôn Vân Bảng, xã Liên Minh, huyện Vụ Bản, tỉnh Nam Định), với công lao sưu tầm của Cụ Phạm Văn Úy và Cụ Phạm Văn Nhận (Đời 18), đồng thời đối chiếu, bổ sung tư liệu thực tế của các chi đến năm 2026.',
    'Biên soạn bởi gia đình Cụ Phạm Viết Song - Cụ Phạm Khánh Hội (Đời 18), kế thừa phả đồ đã lưu hành, ấn hành năm Bính Ngọ (2026).',
    'Kính mong các thế hệ con cháu tiếp tục gìn giữ, bổ sung và trao truyền gia phả, để nguồn cội được sáng tỏ, tình thân được bền chặt, gia phong được lưu truyền muôn đời.',
  ];
  for (let i = 0; i < gratitudeParas.length; i++) {
    drawWrapped(gratitudeParas[i], triX, triW, triFont, brownWarm, triStep);
    if (i < gratitudeParas.length - 1) cy += isA0 ? 0.5 : 0.7;
  }

  // Khung QR Kho tài liệu Google Drive bên phải Lời tri ân
  if (hasDriveQr && driveQrImg) {
    const qx = triOuterX + triOuterW + qrBoxGap;
    ctx.fillStyle = '#fef9e7';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = isA0 ? 0.55 : 0.75;
    roundRect(qx, triBoxTop, qrBoxW, triBoxH, isA0 ? 2.0 : 2.8);
    ctx.fill();
    ctx.stroke();

    const qrSz = Math.min(qrBoxW - (isA0 ? 12 : 16), triBoxH * 0.54);
    const qrImgX = qx + (qrBoxW - qrSz) / 2;
    const qrImgY = triBoxTop + (isA0 ? 5.5 : 7.5);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = isA0 ? 0.45 : 0.6;
    roundRect(qrImgX - 1.8, qrImgY - 1.8, qrSz + 3.6, qrSz + 3.6, isA0 ? 1.5 : 2.0);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(driveQrImg, qrImgX, qrImgY, qrSz, qrSz);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#991b1b';
    const qLblSize = isA0 ? 3.1 : 4.0;
    ctx.font = `800 ${qLblSize}px "Be Vietnam Pro", sans-serif`;
    const qCenterX = qx + qrBoxW / 2;
    let qy = qrImgY + qrSz + (isA0 ? 5.8 : 7.6);
    ctx.fillText('KHO TÀI LIỆU GOOGLE', qCenterX, qy);
    qy += isA0 ? 3.8 : 4.8;
    ctx.fillText('DRIVE', qCenterX, qy);

    ctx.fillStyle = '#5c2d12';
    ctx.font = `500 ${isA0 ? 2.55 : 3.25}px "Be Vietnam Pro", sans-serif`;
    qy += isA0 ? 4.2 : 5.4;
    ctx.fillText('Quét mã xem file PDF gia phả,', qCenterX, qy);
    qy += isA0 ? 3.3 : 4.2;
    ctx.fillText('ảnh phả đồ & tư liệu gốc', qCenterX, qy);
    ctx.textAlign = 'left';
  }

  // Lời dặn cuối khung
  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.font = `italic 700 ${isA0 ? 3.45 : 4.45}px "Noto Serif", Georgia, serif`;
  ctx.fillText('“Cây có cội, nước có nguồn - Muôn đời gìn giữ gia phong, tiếp nối truyền thống họ Phạm.”', x + w / 2, y + h - (isA0 ? 4.8 : 6.4));
  ctx.textAlign = 'left';
}

export function drawPosterCornerQR(
  ctx: Ctx,
  isA0: boolean,
  qrImg?: unknown | null,
  sealImg?: unknown | null,
  driveQrImg?: unknown | null,
) {
  if (!qrImg) return;
  // Căn thẳng hàng đỉnh trên với khung Quy ước bên trái và giữ lề thoáng so với câu đối phải
  const w = isA0 ? 220 : 310;
  const h = isA0 ? 318 : 414;
  const x = isA0 ? (1144 - w) : (2176 - w);
  const y = isA0 ? 48 : 234;
  const r = isA0 ? 4.2 : 5.5;

  const roundRect = (rx: number, ry: number, rw: number, rh: number, rr: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(rx, ry, rw, rh, rr);
    else ctx.rect(rx, ry, rw, rh);
  };

  // Nền giấy dó & viền kép cổ điển
  ctx.fillStyle = '#fffbeb';
  roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = isA0 ? 1.2 : 1.6;
  ctx.stroke();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = isA0 ? 0.5 : 0.7;
  roundRect(x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(1, r - 1.4));
  ctx.stroke();

  // Dải tiêu đề đỏ son trên cùng
  const hdrH = isA0 ? 20 : 26;
  ctx.save();
  roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x, y, w, hdrH);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = `700 ${isA0 ? 6.4 : 9.1}px "Noto Serif", Georgia, serif`;
  ctx.fillText('PHẢ ĐỒ TRỰC TUYẾN', x + w / 2, y + hdrH * 0.37);
  ctx.fillStyle = '#fde68a';
  ctx.font = `italic 500 ${isA0 ? 3.65 : 5.1}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('Kết nối các thế hệ - Gìn giữ cội nguồn', x + w / 2, y + hdrH * 0.76);

  // Khung ảnh QR lớn, khoảng trắng chuẩn dễ quét
  const qrSize = isA0 ? 82 : 114;
  const qrX = x + (w - qrSize) / 2;
  const qrY = y + hdrH + (isA0 ? 6.0 : 8.2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = isA0 ? 0.7 : 0.95;
  roundRect(qrX - 3.4, qrY - 3.4, qrSize + 6.8, qrSize + 6.8, isA0 ? 2.2 : 3.0);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Dòng dẫn & link website đầy đủ có https://
  const capY = qrY + qrSize + (isA0 ? 6.5 : 9.0);
  ctx.fillStyle = '#7f1d1d';
  ctx.font = `700 ${isA0 ? 3.7 : 5.1}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('QUÉT MÃ QR ĐỂ TRA CỨU GIA PHẢ', x + w / 2, capY);
  const urlY = capY + (isA0 ? 5.0 : 7.0);
  ctx.fillStyle = '#991b1b';
  ctx.font = `700 ${isA0 ? 4.0 : 5.5}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('https://gia-pha-pham-toc-tree.vercel.app/', x + w / 2, urlY);

  // Khối ký bản quyền nhỏ gọn căn giữa (dấu triện đỏ + 2 dòng bản quyền)
  const crTop = urlY + (isA0 ? 4.2 : 5.8);
  const sealSz = isA0 ? 13.5 : 18.5;
  const crFont1 = `italic 700 ${isA0 ? 3.2 : 4.4}px "Noto Serif", Georgia, serif`;
  const crFont2 = `italic 700 ${isA0 ? 3.1 : 4.25}px "Noto Serif", Georgia, serif`;
  const crLine1 = 'Bản quyền © 2026 Nguyễn Phương Hải (Hai Sway)';
  const crLine2 = 'cháu Ngoại họ Phạm - Đời 20';

  ctx.font = crFont1;
  const w1 = ctx.measureText(crLine1).width;
  ctx.font = crFont2;
  const w2 = ctx.measureText(crLine2).width;
  const txtBlockW = Math.max(w1, w2);
  const gapSeal = sealImg ? (isA0 ? 2.8 : 3.8) : 0;
  const totalCrW = (sealImg ? sealSz : 0) + gapSeal + txtBlockW;
  const crX0 = x + (w - totalCrW) / 2;
  const divW = Math.min(w - (isA0 ? 20 : 28), totalCrW + (isA0 ? 10 : 14));
  const divX0 = x + (w - divW) / 2;

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
  ctx.lineWidth = isA0 ? 0.35 : 0.45;
  ctx.beginPath();
  ctx.moveTo(divX0, crTop);
  ctx.lineTo(divX0 + divW, crTop);
  ctx.stroke();

  const crContentY = crTop + (isA0 ? 1.9 : 2.6);
  if (sealImg) {
    ctx.drawImage(sealImg, crX0, crContentY, sealSz, sealSz);
  }
  const txCrCenter = crX0 + (sealImg ? sealSz + gapSeal : 0) + txtBlockW / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5c2d12';
  ctx.font = crFont1;
  ctx.fillText(crLine1, txCrCenter, crContentY + sealSz * 0.32);
  ctx.fillStyle = '#7f1d1d';
  ctx.font = crFont2;
  ctx.fillText(crLine2, txCrCenter, crContentY + sealSz * 0.72);

  const crBot = crContentY + sealSz + (isA0 ? 1.9 : 2.6);
  ctx.beginPath();
  ctx.moveTo(divX0, crBot);
  ctx.lineTo(divX0 + divW, crBot);
  ctx.stroke();

  // Ô thông tin truy cập bảo mật (Chế độ Khách)
  const pwY = crBot + (isA0 ? 4.0 : 5.5);
  const pwH = isA0 ? 16.5 : 22.0;
  const pwX = x + (isA0 ? 8.0 : 11.5);
  const pwW = w - (isA0 ? 16.0 : 23.0);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = isA0 ? 0.65 : 0.85;
  roundRect(pwX, pwY, pwW, pwH, isA0 ? 2.0 : 2.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7f1d1d';
  ctx.font = `700 ${isA0 ? 3.55 : 4.8}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('XEM KHÔNG CẦN MẬT KHẨU (CHẾ ĐỘ KHÁCH)', x + w / 2, pwY + pwH * 0.34);
  ctx.fillStyle = '#29150c';
  ctx.font = `600 ${isA0 ? 3.5 : 4.7}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('Tài khoản Thành viên: Liên hệ Ban Quản trị họ Phạm', x + w / 2, pwY + pwH * 0.73);

  // 4 bước hướng dẫn sử dụng ngắn gọn, rõ ràng
  const padX = isA0 ? 8.0 : 11.5;
  const sx = x + padX;
  const maxW = w - padX * 2;
  let sy = pwY + pwH + (isA0 ? 6.4 : 8.8);
  const stepFont = isA0 ? 3.2 : 4.45;
  const stepLine = isA0 ? 4.15 : 5.65;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${isA0 ? 3.8 : 5.3}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('HƯỚNG DẪN SỬ DỤNG', sx, sy);
  sy += stepLine + (isA0 ? 0.35 : 0.5);

  const drawStep = (txt: string, startX = sx, availW = maxW) => {
    ctx.font = `500 ${stepFont}px "Be Vietnam Pro", sans-serif`;
    ctx.fillStyle = '#29150c';
    const words = txt.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > availW && line) {
        ctx.fillText(line, startX, sy);
        sy += stepLine;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, startX, sy);
      sy += stepLine;
    }
    sy += isA0 ? 0.4 : 0.65;
  };

  drawStep('1. TRUY CẬP: Dùng Camera hoặc Zalo quét mã QR, chạm đường dẫn để mở phả đồ.');
  drawStep('2. XEM NHANH & ĐĂNG NHẬP: Chọn "Xem chế độ Khách" để xem ngay không cần mật khẩu; đăng nhập Thành viên để xác nhận hoặc bổ sung.');
  drawStep('3. TRA CỨU: Tìm họ tên (có thể gõ không dấu); xem ngày giỗ, ảnh mộ phần, Lịch giỗ & Xưng hô.');
  drawStep('4. CHUNG TAY GÌN GIỮ: Thông tin đúng gửi Xác nhận; thiếu hoặc sai gửi Đề xuất để Ban Quản trị cập nhật.');

  // Hộp Ghi chú tra cứu nhanh
  sy += isA0 ? 1.2 : 1.8;
  const noteTop = sy;
  const noteH = Math.max(isA0 ? 36 : 48, (y + h - (isA0 ? 10 : 13.5)) - noteTop);
  ctx.fillStyle = '#fef9e7';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = isA0 ? 0.55 : 0.75;
  roundRect(sx - (isA0 ? 1.1 : 1.6), noteTop, maxW + (isA0 ? 2.2 : 3.2), noteH, isA0 ? 2.0 : 2.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  roundRect(sx - (isA0 ? 1.1 : 1.6), noteTop, isA0 ? 1.6 : 2.2, noteH, isA0 ? 0.8 : 1.1);
  ctx.fill();

  const nx = sx + (isA0 ? 2.5 : 3.6);
  const nw = maxW - (isA0 ? 3.6 : 5.2);
  sy = noteTop + (isA0 ? 5.2 : 7.2);
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${isA0 ? 3.5 : 4.8}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('GHI CHÚ TRA CỨU NHANH', nx, sy);
  sy += stepLine + (isA0 ? 0.25 : 0.4);
  drawStep('• Không nhớ mật khẩu vẫn bấm “Xem chế độ Khách” để tra cứu cây phả đồ và lịch giỗ (riêng SĐT và địa chỉ người còn sống được ẩn để bảo mật).', nx, nw);
  drawStep('• Khi cần bổ sung nhân đinh mới, ảnh bia mộ hoặc đính chính thông tin, vui lòng gửi đề xuất ngay trong ứng dụng hoặc liên hệ tại Từ Đường.', nx, nw);

  // Câu chốt trang trọng dưới cùng
  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${isA0 ? 3.5 : 4.8}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('MỖI NGƯỜI MỘT THÔNG TIN - MUÔN ĐỜI MỘT CỘI NGUỒN', x + w / 2, y + h - (isA0 ? 4.8 : 6.6));
  ctx.textAlign = 'left';
}

export function drawPoster(
  ctx: Ctx,
  layout: PosterLayout,
  members: Member[],
  frameImg: unknown | null,
  dateStr: string,
  text?: PosterTextSettings,
  rootScrollImg?: unknown | null,
  martyrBadgeImg?: unknown | null,
  qrImg?: unknown | null,
  sealImg?: unknown | null,
  driveQrImg?: unknown | null,
) {
  const fontSpec = POSTER_FONTS[layout.font];
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(0, 0, POSTER_MM.w, POSTER_MM.h);
  if (frameImg) ctx.drawImage(frameImg, 0, 0, POSTER_MM.w, POSTER_MM.h);
  drawPosterTitle(ctx, members, text);
  const mmFont = (weight: number, mm: number, family = fontSpec.family) => {
    ctx.font = `${weight} ${mm}px "${family}", "Be Vietnam Pro", sans-serif`;
  };

  // Line gấp khúc vuông góc, vẽ trước ô. Nét 1,2mm đỏ đậm; nối theo mẹ đứt nét cam.
  ctx.lineCap = 'square';
  for (const line of layout.lines) {
    ctx.beginPath();
    for (const seg of line.segments) {
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.lineWidth = 1.2;
    if (line.motherLink) {
      ctx.strokeStyle = '#ea580c';
      ctx.setLineDash([4, 3]);
    } else {
      ctx.strokeStyle = '#b91c1c';
      ctx.setLineDash([]);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Ô/khối đồng bộ kiểu thẻ app: Đời 1 cuốn thư đỏ, Đời 2-5 & 15-21 thẻ bo góc có thanh tiêu đề Đời X.
  const byId = new Map(members.map((m) => [m.id, m]));
  const labelByDoi = new Map(layout.labels.map((l) => [l.doi, l.text ?? String(l.doi)]));
  for (const box of layout.boxes) {
    if (box.doi === 1) {
      drawRootScrollBox(ctx, box, rootScrollImg ?? null, false);
      continue;
    }
    drawAppStyleCard(ctx, box, byId, fontSpec, false, labelByDoi, martyrBadgeImg);
  }

  // Nhãn đời: toạ độ từ posterLayout (đã tránh chồng ô/line, script kiểm
  // kiem-pha-do kiểm cùng toạ độ này).
  ctx.textAlign = 'center';
  for (const label of layout.labels) {
    const { cx, cy } = label;
    const labelStr = label.text ?? String(label.doi);
    const isRange = labelStr.includes('-');
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    if (isRange) {
      ctx.roundRect(cx - label.r * 1.35, cy - label.r, label.r * 2.7, label.r * 2, label.r);
    } else {
      ctx.arc(cx, cy, label.r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    mmFont(700, 4.2, 'Be Vietnam Pro');
    ctx.fillText('ĐỜI', cx, cy - 0.5);
    mmFont(800, isRange ? 5.2 : 7, 'Be Vietnam Pro');
    ctx.fillText(labelStr, cx, cy + 6.5);
  }
  ctx.textAlign = 'left';

  drawPosterLegendCard(ctx, false, martyrBadgeImg, driveQrImg);
  drawPosterCornerQR(ctx, false, qrImg, sealImg);

  // Chân trang trong khung, phía trên viền hoa văn.
  mmFont(600, 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Khổ 240×120 cm • ${layout.originalCount ?? members.length} người • In ngày ${dateStr}`,
    POSTER_MM.w / 2,
    POSTER_MM.h - 10, // căn gọn ở lề dưới ngoài khung viền hoa văn
  );
  ctx.textAlign = 'left';
}
