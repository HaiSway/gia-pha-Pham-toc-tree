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
export const DEFAULT_COUPLET_LEFT = 'Phúc Đức Tổ Tiên Gieo Trồng Từ Kiếp Trước';
export const DEFAULT_COUPLET_RIGHT = 'Nhân Tâm Con Cháu Bồi Đắp Mãi Về Sau';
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

  // Câu đối dọc đỏ 2 bên: mỗi từ một dòng trong cột câu đối của khung.
  ctx.fillStyle = '#b91c1c';
  const coupletWords = (t: string) => t.trim().split(/\s+/).filter(Boolean);
  const coupletSize = (words: string[]) => {
    if (!words.length) return 40;
    const step = Math.min(72, 600 / words.length);
    let size = Math.min(40, step * 0.72);
    do { ctx.font = `600 ${size}px "Barlow Semi Condensed", "Be Vietnam Pro", sans-serif`; if (Math.max(...words.map((w) => ctx.measureText(w.toUpperCase()).width)) <= POSTER_COUPLET_ZONE.maxTextW) break; size -= 2; } while (size > 18);
    return size;
  };
  const leftWords = coupletWords(text?.cau_doi_trai?.trim() || DEFAULT_COUPLET_LEFT);
  const rightWords = coupletWords(text?.cau_doi_phai?.trim() || DEFAULT_COUPLET_RIGHT);
  const sharedSize = Math.min(coupletSize(leftWords), coupletSize(rightWords));
  const couplet = (words: string[], cx: number) => {
    if (!words.length) return;
    const top = 300, bottom = 900, step = Math.min(72, (bottom - top) / words.length);
    ctx.font = `600 ${sharedSize}px "Barlow Semi Condensed", "Be Vietnam Pro", sans-serif`;
    const y0 = (top + bottom) / 2 - ((words.length - 1) * step) / 2;
    words.forEach((w, i) => ctx.fillText(w.toUpperCase(), cx, y0 + i * step));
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
  const cy = box.y + box.h * 0.52; // chính giữa vùng lụa đỏ cuốn thư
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
  const titleMm = isA0 ? 6.4 : 9.0;
  // Dòng 1: THỦY TỔ
  ctx.font = `700 ${titleMm}px "Noto Serif", Georgia, serif`;
  ctx.fillStyle = '#450a0a';
  ctx.fillText('THỦY TỔ', cx + 0.45, cy - box.h * 0.17 + 0.45);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('THỦY TỔ', cx, cy - box.h * 0.17);
  // Dòng 2: CỤ PHẠM VĂN HÙNG — kéo cao thanh thoát 1,32× chuẩn chữ đại tự cuốn thư
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 1.32);
  ctx.font = `800 ${nameMm}px "Noto Serif", Georgia, serif`;
  ctx.fillStyle = '#450a0a';
  ctx.fillText(displayName, 0.5, 0.45);
  ctx.fillStyle = '#fef08a';
  ctx.fillText(displayName, 0, 0);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}


/** Vẽ 1 ô thành viên (hoặc băng Đời 6–14) đồng bộ giao diện thẻ trong app:
 *  bo góc, thanh tiêu đề màu "Đời X" (đỏ suất đinh / xanh con gái / xám con dâu),
 *  tên ngắt tiếng sắc nét, năm sinh–mất gọn, gạch ngang mảnh ngăn cách vợ/chồng. */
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
  const radius = isGapBanner ? (isA0 ? 2.0 : 2.8) : (isA0 ? 1.4 : 2.0);
  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  };

  if (isGapBanner) {
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = isA0 ? 1.1 : 1.4;
    drawRoundRect(box.x, box.y, box.w, box.h, radius);
    ctx.fill();
    ctx.stroke();
    const totalH = box.textLines.reduce((sum, l) => sum + l.fontMm * 1.25 + l.gapBeforeMm, 0);
    let cursor = box.y + Math.max(1.5, (box.h - totalH) / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const line of box.textLines) {
      cursor += line.gapBeforeMm;
      mmFont(fontSpec.weight, line.fontMm);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(line.text, box.x + box.w / 2, cursor + line.fontMm * fontSpec.capHeightEm + line.fontMm * 0.12);
      cursor += line.fontMm * 1.25;
    }
    ctx.textAlign = 'left';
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
) {
  const x = isA0 ? 36 : 148;
  const y = isA0 ? 48 : 282;
  const w = isA0 ? 280 : 312;
  const h = isA0 ? 290 : 315;
  const r = isA0 ? 4.0 : 5.0;

  const roundRect = (rx: number, ry: number, rw: number, rh: number, rr: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(rx, ry, rw, rh, rr);
    else ctx.rect(rx, ry, rw, rh);
  };

  // Nền & viền kép cổ điển
  ctx.fillStyle = '#fffbeb';
  roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = isA0 ? 1.2 : 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = isA0 ? 0.5 : 0.6;
  roundRect(x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(1, r - 1.5));
  ctx.stroke();

  // Dải tiêu đề đỏ trên cùng
  const hdrH = isA0 ? 20 : 23;
  ctx.save();
  roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x, y, w, hdrH);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = `700 ${isA0 ? 6.2 : 7.0}px "Noto Serif", Georgia, serif`;
  ctx.fillText('QUY ƯỚC & CÁCH XEM PHẢ ĐỒ', x + w / 2, y + hdrH * 0.36);
  ctx.fillStyle = '#fde68a';
  ctx.font = `600 ${isA0 ? 4.1 : 4.6}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('Kính trình các cụ cao niên & con cháu họ Phạm', x + w / 2, y + hdrH * 0.74);

  const padX = isA0 ? 8.5 : 10;
  const innerW = w - padX * 2;
  const textX = x + padX;
  let cy = y + hdrH + (isA0 ? 7.5 : 8.5);
  const secFont = isA0 ? 4.8 : 5.3;
  const bodyFont = isA0 ? 4.15 : 4.55;
  const lineStep = isA0 ? 5.65 : 6.15;

  const drawWrapped = (txt: string, startX: number, maxW: number, fontStr: string, color: string) => {
    ctx.font = fontStr;
    ctx.fillStyle = color;
    const words = txt.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, startX, cy);
        cy += lineStep;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, startX, cy);
      cy += lineStep;
    }
  };

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Mục I
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${secFont}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('I. Quy ước màu sắc & ký hiệu', textX, cy);
  cy += lineStep + 0.8;

  const swatches: { kind: 'box' | 'star' | 'm' | 'martyr'; color: string; bold: string; desc: string }[] = [
    { kind: 'box', color: '#b91c1c', bold: 'Khung Đỏ — Nam giới (Suất đinh):', desc: 'Các cụ ông, anh em trai họ Phạm nối dõi tông đường.' },
    { kind: 'box', color: '#0369a1', bold: 'Khung Xanh — Nữ giới (Con gái):', desc: 'Các cụ bà, cô, chị em gái sinh ra trong họ Phạm.' },
    { kind: 'box', color: '#292524', bold: 'Chữ Đen — Thê phụ (Vợ / Dâu):', desc: 'Đặt ngay dưới tên chồng, ngăn cách gạch ngang mảnh.' },
    { kind: 'star', color: '#dc2626', bold: 'Sao Đỏ (★) — Trưởng tộc / Trưởng nam:', desc: 'Con trai trưởng nối giữ hương hỏa qua từng đời.' },
    { kind: 'm', color: '#92400e', bold: 'Ký hiệu [M] — Đã khuất:', desc: 'Kính ghi các bậc tiền nhân đã về với tiên tổ.' },
    { kind: 'martyr', color: '#b91c1c', bold: 'Quân hiệu QĐNDVN — Liệt sỹ:', desc: 'Tri ân các bậc anh hùng liệt sỹ hy sinh vì nước.' },
  ];

  const iconW = isA0 ? 5.2 : 5.8;
  for (const sw of swatches) {
    const iy = cy - (isA0 ? 3.5 : 3.9);
    if (sw.kind === 'box') {
      ctx.fillStyle = sw.color;
      roundRect(textX, iy, iconW - 1, iconW - 1, 0.8);
      ctx.fill();
    } else if (sw.kind === 'star') {
      ctx.fillStyle = sw.color;
      ctx.font = `800 ${isA0 ? 4.8 : 5.3}px "Be Vietnam Pro", sans-serif`;
      ctx.fillText('★', textX + 0.3, cy);
    } else if (sw.kind === 'm') {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 0.4;
      roundRect(textX, iy, iconW - 0.8, iconW - 0.8, 0.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.font = `800 ${isA0 ? 3.2 : 3.6}px "Be Vietnam Pro", sans-serif`;
      ctx.fillText('M', textX + (isA0 ? 0.7 : 0.8), cy - 0.3);
    } else if (sw.kind === 'martyr') {
      if (martyrBadgeImg) {
        ctx.drawImage(martyrBadgeImg, textX - 0.3, iy - 0.4, iconW + 0.2, (iconW + 0.2) * (228 / 256));
      } else {
        ctx.fillStyle = '#b91c1c';
        ctx.fillText('✪', textX + 0.2, cy);
      }
    }
    drawWrapped(
      `${sw.bold} ${sw.desc}`,
      textX + iconW + 1.5,
      innerW - iconW - 1.5,
      `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`,
      '#292524',
    );
    cy += 0.6;
  }

  cy += 1.5;
  // Mục II
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${secFont}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('II. Nguyên tắc ghi con gái họ Phạm & họ Ngoại', textX, cy);
  cy += lineStep + 0.5;
  drawWrapped(
    '• Con gái họ Phạm ghi đầy đủ tên tuổi và các người con (cháu ngoại) ngay dưới nhánh mình để con cháu luôn nhớ cội nguồn, biết rõ họ Ngoại là họ Phạm.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, '#292524',
  );
  drawWrapped(
    '• Để phả đồ gọn sáng và đúng tôn ti trực hệ, không mở thêm nhánh cháu, chắt ngoại ở các đời tiếp theo trên bản in chung.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, '#292524',
  );

  cy += 1.5;
  // Mục III
  ctx.fillStyle = '#991b1b';
  ctx.font = `800 ${secFont}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('III. Thê phụ & các đời thất truyền', textX, cy);
  cy += lineStep + 0.5;
  drawWrapped(
    '• Các đời nam giới nếu rõ danh tính cụ bà / người vợ đều kính ghi dưới tên chồng cùng năm sinh, năm mất.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, '#292524',
  );
  drawWrapped(
    '• Đời 6 – Đời 14 bị thất lạc gia phả cũ, xin gộp vào băng "9 Đời Thất Truyền Phả Ký" để con cháu tiếp tục tra cứu, bổ sung.',
    textX, innerW, `500 ${bodyFont}px "Be Vietnam Pro", sans-serif`, '#292524',
  );

  // Lời dặn cuối khung
  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.font = `700 ${isA0 ? 4.2 : 4.6}px "Noto Serif", Georgia, serif`;
  ctx.fillText('“Cây có cội, nước có nguồn — Muôn đời giữ gìn gia phong họ Phạm”', x + w / 2, y + h - (isA0 ? 6.5 : 7.5));
  ctx.textAlign = 'left';
}

export function drawPosterCornerQR(
  ctx: Ctx,
  isA0: boolean,
  qrImg?: unknown | null,
) {
  if (!qrImg) return;
  const x = isA0 ? 980 : 2060;
  const y = isA0 ? 48 : 282;
  const w = isA0 ? 186 : 210;
  const h = isA0 ? 276 : 310;
  const r = isA0 ? 4.0 : 5.0;

  const roundRect = (rx: number, ry: number, rw: number, rh: number, rr: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(rx, ry, rw, rh, rr);
    else ctx.rect(rx, ry, rw, rh);
  };

  // Nền & viền kép cổ điển
  ctx.fillStyle = '#fffbeb';
  roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = isA0 ? 1.2 : 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = isA0 ? 0.5 : 0.6;
  roundRect(x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(1, r - 1.5));
  ctx.stroke();

  // Dải tiêu đề đỏ trên cùng
  const hdrH = isA0 ? 20 : 23;
  ctx.save();
  roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(x, y, w, hdrH);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = `700 ${isA0 ? 6.8 : 7.8}px "Noto Serif", Georgia, serif`;
  ctx.fillText('PHẢ ĐỒ TRỰC TUYẾN', x + w / 2, y + hdrH * 0.36);
  ctx.fillStyle = '#fde68a';
  ctx.font = `600 ${isA0 ? 4.3 : 4.9}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('Quét mã QR để xem trên điện thoại', x + w / 2, y + hdrH * 0.74);

  // Khung ảnh QR ở giữa
  const qrSize = isA0 ? 132 : 148;
  const qrX = x + (w - qrSize) / 2;
  const qrY = y + hdrH + (isA0 ? 7 : 8);
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = isA0 ? 0.7 : 0.85;
  roundRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, isA0 ? 2.5 : 3.2);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Link ngắn dưới QR
  const urlY = qrY + qrSize + (isA0 ? 9 : 10.5);
  ctx.fillStyle = '#991b1b';
  ctx.font = `700 ${isA0 ? 4.5 : 5.1}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('gia-pha-pham-toc-tree.vercel.app', x + w / 2, urlY);

  // Ô mật khẩu thành viên công khai
  const pwY = urlY + (isA0 ? 5.5 : 6.5);
  const pwH = isA0 ? 25 : 28;
  const pwX = x + (isA0 ? 10 : 12);
  const pwW = w - (isA0 ? 20 : 24);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = isA0 ? 0.7 : 0.85;
  roundRect(pwX, pwY, pwW, pwH, isA0 ? 2.5 : 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7f1d1d';
  ctx.font = `700 ${isA0 ? 4.4 : 5.0}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('MẬT KHẨU THÀNH VIÊN (CÔNG KHAI)', x + w / 2, pwY + pwH * 0.30);
  ctx.fillStyle = '#b91c1c';
  ctx.font = `800 ${isA0 ? 8.0 : 9.0}px "Be Vietnam Pro", sans-serif`;
  ctx.fillText('phamtoc', x + w / 2, pwY + pwH * 0.72);

  // 3 bước hướng dẫn ngắn gọn
  const stepFont = isA0 ? 4.3 : 4.9;
  const stepGap = isA0 ? 7.8 : 8.8;
  let sy = pwY + pwH + (isA0 ? 9 : 10.5);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#292524';
  ctx.font = `600 ${stepFont}px "Be Vietnam Pro", sans-serif`;
  const sx = x + (isA0 ? 9 : 10);
  for (const step of [
    '1. Mở Camera hoặc Zalo → quét mã QR trên.',
    '2. Chạm link hiện ra để vào Phả đồ họ Phạm.',
    '3. Cần xem/sửa chi tiết: Đăng nhập → phamtoc',
  ]) {
    ctx.fillText(step, sx, sy);
    sy += stepGap;
  }
  ctx.textBaseline = 'alphabetic';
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

  // Ô/khối đồng bộ kiểu thẻ app: Đời 1 cuốn thư đỏ, Đời 2–5 & 15–21 thẻ bo góc có thanh tiêu đề Đời X.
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
    const isRange = labelStr.includes('–');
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

  drawPosterLegendCard(ctx, false, martyrBadgeImg);
  drawPosterCornerQR(ctx, false, qrImg);

  // Chân trang trong khung, phía trên viền hoa văn.
  mmFont(600, 5.5, 'Be Vietnam Pro');
  ctx.fillStyle = '#57534e';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Khổ 120×240 cm • ${layout.originalCount ?? members.length} người • In ngày ${dateStr}`,
    POSTER_MM.w / 2,
    POSTER_MM.h - 38, // trên viền hoa văn, dưới vùng cây
  );
  ctx.textAlign = 'left';
}
