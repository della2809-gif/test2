import { labPostId } from '../../../lib/lab-seo';
import './member-list.css';

const href = '/lab/admin?view=members';
const pageSize = 50;
// Preserve fractional seconds from PostgREST so cursor comparisons don't skip tied rows.
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const validDate = (s) => typeof s === 'string' && timestamp.test(s) && Number.isFinite(Date.parse(s));
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul',
});

export default async function MemberList({ supabase, before, member }) {
  const hasCursor = typeof member === 'string' && labPostId.test(member) && validDate(before);
  const { data, error } = await supabase.rpc('lab_list_members', hasCursor ? {
    before_joined_at: before,
    before_member_id: member,
  } : {});
  const members = Array.isArray(data) ? data : [];
  const page = members.slice(0, pageSize);
  const last = page.at(-1);
  const next = members.length > pageSize && last
    ? `${href}&before=${encodeURIComponent(last.joined_at)}&member=${encodeURIComponent(last.member_id)}`
    : null;

  return <section className="lab-panel admin-member-panel" aria-labelledby="member-list-title">
    <h2 id="member-list-title">가입 회원</h2>
    <p>카카오로 가입한 일반 회원을 최신순으로 보여줍니다. 회원 번호는 28데이즈랩에서 사용하는 내부 식별값입니다.</p>
    {error ? <p role="alert">회원 목록을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</p>
      : !page.length ? <p>{hasCursor ? '더 이상 표시할 회원이 없습니다.' : '아직 카카오로 가입한 회원이 없습니다.'}</p>
      : <table className="admin-member-table" aria-label="가입 회원 목록">
        <thead><tr><th scope="col">회원 번호</th><th scope="col">가입일 (한국 시간)</th></tr></thead>
        <tbody>{page.map(({ member_id, joined_at }) =>
          <tr key={member_id}><td>{member_id}</td><td><time dateTime={joined_at}>{dateFormat.format(new Date(joined_at))}</time></td></tr>)}</tbody>
      </table>}
    {!error && (hasCursor || next) && <nav className="admin-member-pages" aria-label="회원 목록 페이지">
      {hasCursor && <a href={href}>최신 목록</a>}
      {next && <a href={next}>다음 50명 →</a>}
    </nav>}
  </section>;
}
