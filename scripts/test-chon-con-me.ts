import { motherProposalChange, motherProposalNote, pendingMotherProposal } from '../src/utils/motherProposal.ts';
let pass=0; const ok=(c,m)=>{if(!c) throw new Error(m); pass++;};
const child={id:'D6_001',ho_ten:'CON',id_me:''}; const mother={id:'D5_006_V2',ho_ten:'ME'};
ok(motherProposalChange(child,mother.id).id_me.new===mother.id,'gan');
ok(motherProposalChange({...child,id_me:mother.id},'').id_me.new==='','go');
ok(motherProposalNote(child,mother).includes('Chờ Admin xác nhận'),'note');
ok(pendingMotherProposal([{status:'PENDING',target_id:child.id,changes:{id_me:{old:'',new:mother.id}}}],child.id),'pending');
ok(!pendingMotherProposal([{status:'APPROVED',target_id:child.id,changes:{id_me:{old:'',new:mother.id}}}],child.id),'approved not pending');
console.log(`test-chon-con-me: ${pass}/${pass} PASS`);
