import type { Member, PendingRequest } from '../types/genealogy';

/** Thành viên tích chọn con: chỉ tạo đề xuất id_me, Admin duyệt mới áp dụng. */
export function motherProposalChange(child: Member, motherId: string) {
  return { id_me: { old: child.id_me || '', new: motherId } };
}
export function pendingMotherProposal(requests: PendingRequest[], childId: string) {
  return requests.find((r) => r.status === 'PENDING' && r.target_id === childId && r.changes.id_me);
}
export function motherProposalNote(child: Member, mother: Member | null) {
  return mother
    ? `Đề xuất gán mẹ cho ${child.ho_ten}: ${mother.ho_ten} (${mother.id}). Chờ Admin xác nhận.`
    : `Đề xuất gỡ gán mẹ của ${child.ho_ten}. Chờ Admin xác nhận.`;
}
