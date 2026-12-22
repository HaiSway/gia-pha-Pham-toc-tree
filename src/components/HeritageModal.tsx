import React, { useEffect } from 'react';
import { BookOpen, Landmark, MapPin, ScrollText, X } from 'lucide-react';

interface HeritageModalProps {
  open: boolean;
  onClose: () => void;
}

export const HeritageModal: React.FC<HeritageModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[260] bg-black/55 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Sử liệu và Địa chí dòng họ Phạm"
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-[#fdfbf7] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-amber-200/80 text-stone-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3.5 bg-gradient-to-r from-[#6b1414] via-[#7f1d1d] to-[#6b1414] text-amber-50 border-b border-amber-400/30">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wide">
                Sử liệu &amp; Địa chí cổ dòng họ Phạm
              </h2>
              <p className="text-[11px] sm:text-xs text-amber-200/90">
                Đối chiếu Văn bia Tiến sĩ Văn Miếu (1481) và Địa dư chí tỉnh Nam Định
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-50 transition cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-5 text-sm leading-relaxed">
          {/* Ảnh Bia Tiến sĩ Văn Miếu */}
          <figure className="rounded-xl overflow-hidden border border-amber-200 bg-amber-50/50 shadow-sm">
            <img
              src="/images/bia-tien-si-van-mieu.jpg"
              alt="Hàng bia đá Tiến sĩ đặt trên lưng rùa tại Văn Miếu - Quốc Tử Giám Hà Nội"
              className="w-full max-h-[280px] object-cover"
              loading="lazy"
            />
            <figcaption className="px-4 py-2.5 text-xs italic text-stone-600 border-t border-amber-200/70 bg-[#faf5e8]">
              Hàng bia đá Tiến sĩ đặt trên lưng rùa tại Văn Miếu - Quốc Tử Giám Hà Nội - nơi dựng Bia số 7 (1484) khắc danh Cụ Thái Tổ Phạm Hùng (范雄), đỗ Hoàng giáp khoa Tân Sửu năm Hồng Đức thứ 12 (1481).
            </figcaption>
          </figure>

          {/* Mục 1: Cụ Thái Tổ Phạm Hùng */}
          <section className="rounded-xl border border-amber-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-2.5">
            <div className="flex items-center gap-2 text-[#7f1d1d] font-bold text-base">
              <Landmark className="w-4 h-4 shrink-0" />
              <h3>1. Cụ Thái Tổ Hoàng giáp Phạm Hùng (Phạm Thụy Văn Hùng - Đời 1)</h3>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-stone-700">
              <li>
                <strong className="text-stone-900">Bia số 7 Văn Miếu - Quốc Tử Giám Hà Nội:</strong> Khoa Tân Sửu, niên hiệu Hồng Đức năm thứ 12 (<strong>năm 1481</strong>), đời vua Lê Thánh Tông, dựng bia năm 1484. Chính văn khắc rõ: <strong>Phạm Hùng (范雄)</strong>, người huyện Thiên Bản, phủ Kiến Hưng (nay là huyện Vụ Bản, tỉnh Nam Định), đỗ <strong>Đệ nhị giáp Tiến sĩ xuất thân (Hoàng giáp)</strong>. <em>(Viện Nghiên cứu Hán Nôm - Thác bản ký hiệu 1350).</em>
              </li>
              <li>
                <strong className="text-stone-900">Sách địa chí cổ tỉnh Nam Định:</strong> Sách <em>Tân biên Nam Định tỉnh địa dư chí lược</em> (Khiếu Năng Tĩnh, trang 37) ghi rõ cụ Phạm Hùng người <strong>xã Hổ Sơn</strong>, huyện Thiên Bản, đỗ Hoàng giáp năm Hồng Đức Tân Sửu (1481), làm quan tới <strong>Hàn lâm viện Biện lý, Hình bộ Hữu thị lang</strong> - khớp với chức quan trong bản Gia phả 2012. <em>(Lưu ý khảo cứu: chú thích Viện Hán Nôm dẫn theo Đăng khoa lục ghi xã Đường Sơn, trong khi danh mục tổng - xã huyện Thiên Bản chỉ có xã Hổ Sơn; nhiều khả năng Đường Sơn là tên cổ hoặc lỗi chép tự dạng Hán tự).</em>
              </li>
              <li>
                <strong className="text-stone-900">Đính chính niên đại (1478 - 1481):</strong> Bản dịch Gia phả tháng 10/2012 ghi đúng khoa thi <em>"Sắc tứ Tân Sửu khoa Đệ nhị giáp Tiến sĩ"</em>, nhưng dòng dưới tính nhầm năm dương lịch là 1478 (năm Mậu Tuất). Đối chiếu chính sử và Bia số 7 Văn Miếu, năm đúng của khoa Tân Sửu niên hiệu Hồng Đức thứ 12 là <strong>năm 1481</strong>.
              </li>
            </ul>
          </section>

          {/* Mục 2: Địa lý hành chính xưa */}
          <section className="rounded-xl border border-amber-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-2.5">
            <div className="flex items-center gap-2 text-[#7f1d1d] font-bold text-base">
              <MapPin className="w-4 h-4 shrink-0" />
              <h3>2. Địa lý hành chính xưa (Tổng Hổ Sơn &amp; Tổng Hào Kiệt)</h3>
            </div>
            <p className="text-stone-700">
              Theo sách <em>Tân biên Nam Định tỉnh địa dư chí lược</em> (Khiếu Năng Tĩnh), hai tổng cổ vùng xã Liên Minh, huyện Vụ Bản nằm sát liền kề nhau:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 p-3">
                <div className="font-bold text-[#7f1d1d] mb-1">Tổng Hổ Sơn (8 xã)</div>
                <p className="text-xs sm:text-sm text-stone-700">
                  Hổ Sơn, Vân Bảng, Cựu Hào, Ngọ Trang, Hồ Sen, Vĩnh Lại, Đại Lại, Tiên Hào.
                </p>
              </div>
              <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 p-3">
                <div className="font-bold text-[#7f1d1d] mb-1">Tổng Hào Kiệt (8 xã liền kề)</div>
                <p className="text-xs sm:text-sm text-stone-700">
                  Hào Kiệt, Đống Xuyên, Cao Phương, Định Trạch, Lương Kiệt thượng thôn, Lương Kiệt thôn, Lương Kiệt tiền thôn, Tổ Cầu.
                </p>
              </div>
            </div>
            <p className="text-stone-700 pt-1">
              Toàn bộ địa danh cổ chép trong Gia phả 2012 - gồm <strong>Vân Bảng</strong> (quê gốc), <strong>Hổ Sơn</strong> (quê Cụ Thái Tổ), <strong>Lương Kiệt</strong> (nơi an táng Cụ Thái Tổ tại Nội Bài) và <strong>Đống Xuyên</strong> (nơi Cụ Phạm Trọng Biên Đời 5 thiên cư) - đều nằm thành một cụm làng xã liền kề.
            </p>
          </section>

          {/* Mục 3: Đầu mối khảo cứu Cụ Phạm Duy Chất */}
          <section className="rounded-xl border border-amber-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-[#7f1d1d] font-bold text-base">
              <ScrollText className="w-4 h-4 shrink-0" />
              <h3>3. Đầu mối khảo cứu 9 đời thất truyền (Cụ Tiến sĩ Phạm Duy Chất)</h3>
            </div>
            <p className="text-stone-700">
              Cùng sách <em>Tân biên Nam Định tỉnh địa dư chí lược</em> (trang 36) chép cụ <strong>Phạm Duy Chất</strong> (1615 - 1665, tên thật Phạm Duy Hiền), người <strong>xã Ngọ Trang</strong> (nay là thôn Ngõ Trang, xã Liên Minh - vốn là Giá ấp do tiên tổ họ Phạm lập sớm), đỗ <strong>Đệ tam giáp đồng Tiến sĩ khoa Kỷ Hợi 1659</strong>, giữ chức <strong>Đông các Đại học sĩ</strong>, có công tu sửa chùa Tiên Sơn và đền chùa Hổ Sơn tại quê hương.
            </p>
            <p className="text-xs text-stone-600 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
              <strong>Nguyên tắc lập phả:</strong> Đây là đầu mối địa phương rất có giá trị để con cháu khảo cứu nối dải 9 đời thất truyền (Đời 6 - Đời 14), nhưng chưa ghép vào cây huyết thống khi chưa có phả ký xác thực.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
