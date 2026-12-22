import assert from 'node:assert/strict';
import { parseCSVToMembers } from '../src/utils/csv.ts';
import { checkDataRules, KNOWN_UNLINKED_BRANCH_ROOTS } from '../src/utils/dataRules.mjs';

// 1. BUG-02: Invalid vai_tro, gioi_tinh, doi, thu_tu, trang_thai must return errors (not silently coerce)
const header26 =
  'id,ho_ten,vai_tro,gioi_tinh,doi,id_bo,id_chong,thu_tu,trang_thai,nam_sinh,ngay_mat,ngay_gio_am,thong_tin_chong,nghe_nghiep,noi_cong_tac,hoc_vi,hoc_ham,giai_thuong,so_dien_thoai,dia_chi,ghi_chu,chua_xac_minh,id_me,biet_danh,noi_an_tang,link_ban_do';

const badCases = [
  { field: 'vai_tro', row: 'D1_BAD1,TEST A,WRONG,Nam,1,,,1,con_song,,,,,,,,,,,,,,,,,' },
  { field: 'gioi_tinh', row: 'D1_BAD2,TEST B,xuat_dinh,WRONG,1,,,1,con_song,,,,,,,,,,,,,,,,,' },
  { field: 'doi', row: 'D1_BAD3,TEST C,xuat_dinh,Nam,oops,,,1,con_song,,,,,,,,,,,,,,,,,' },
  { field: 'thu_tu', row: 'D1_BAD4,TEST D,xuat_dinh,Nam,1,,,oops,con_song,,,,,,,,,,,,,,,,,' },
  { field: 'trang_thai', row: 'D1_BAD5,TEST E,xuat_dinh,Nam,1,,,1,WRONG,,,,,,,,,,,,,,,,,' },
];

for (const tc of badCases) {
  const res = parseCSVToMembers(`${header26}\n${tc.row}`);
  assert.equal(res.members.length, 0, `Expected invalid ${tc.field} row to be rejected`);
  assert.ok(
    res.errors.some((e) => e.includes(tc.field)),
    `Expected error message mentioning ${tc.field}, got: ${JSON.stringify(res.errors)}`,
  );
}

// Valid 26-column row must parse cleanly
const goodRow =
  'D1_001,PHẠM VĂN HÙNG,xuat_dinh,Nam,1,,,1,da_mat,,,,,Quan lại,,,,,,,,0,,Hoàng giáp,Nội Bài - Lương Kiệt,';
const goodRes = parseCSVToMembers(`${header26}\n${goodRow}`);
assert.equal(goodRes.errors.length, 0, `Unexpected errors: ${JSON.stringify(goodRes.errors)}`);
assert.equal(goodRes.members.length, 1);
assert.equal(goodRes.members[0].biet_danh, 'Hoàng giáp');
assert.equal(goodRes.members[0].noi_an_tang, 'Nội Bài - Lương Kiệt');

// 2. DATA-01: 4 known historical unlinked branch roots -> warn (not block), other missing link -> block
assert.deepEqual(
  [...KNOWN_UNLINKED_BRANCH_ROOTS].sort(),
  ['D16_006', 'D16_007', 'D17_016', 'D17_017'],
);
const sampleMembers = [
  { id: 'D1_001', ho_ten: 'PHẠM VĂN HÙNG', vai_tro: 'xuat_dinh', gioi_tinh: 'Nam', doi: 1, id_bo: '', id_chong: '', id_me: '', thu_tu: 1, trang_thai: 'da_mat' },
  { id: 'D16_006', ho_ten: 'PHẠM VĂN TỊCH', vai_tro: 'xuat_dinh', gioi_tinh: 'Nam', doi: 16, id_bo: '', id_chong: '', id_me: '', thu_tu: 1, trang_thai: 'da_mat' },
  { id: 'D17_999', ho_ten: 'LỖI THIẾU BỐ', vai_tro: 'xuat_dinh', gioi_tinh: 'Nam', doi: 17, id_bo: '', id_chong: '', id_me: '', thu_tu: 1, trang_thai: 'da_mat' },
];
const { issues: ruleIssues } = checkDataRules(sampleMembers);
const r2Tich = ruleIssues.filter((i: { memberId: string; rule: string }) => i.memberId === 'D16_006' && i.rule === 'R2');
const r2Bad = ruleIssues.filter((i: { memberId: string; rule: string }) => i.memberId === 'D17_999' && i.rule === 'R2');
assert.equal(r2Tich.length, 1);
assert.equal(r2Tich[0].level, 'warn', 'D16_006 should be warn, not block');
assert.equal(r2Bad.length, 1);
assert.equal(r2Bad[0].level, 'block', 'Accidental unlinked member must still block');

console.log('✅ test-v322-fixes.ts: ALL PASSED (BUG-02 + DATA-01 regression verified)');
