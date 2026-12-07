import { notFound } from 'next/navigation';
import { labPublicClient, usanaLink } from '../../../../lib/lab';
import { routines } from '../../../../lib/routines';
import RoutineCards, { RoutineCard } from '../../routine-cards';
import StructuredData from '../../structured-data';
import { labBreadcrumbs, labMetadata, labWebPage } from '../../../../lib/lab-seo';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const routine = routines.find((item) => item.slug === slug);
  if (!routine) notFound();
  return labMetadata({ path: `/lab/store/${slug}`, title: `${routine.name} · 28일 루틴프로그램`, description: routine.description });
}

export default async function RoutineDetail({ params }) {
  const { slug } = await params;
  const routine = routines.find((item) => item.slug === slug);
  if (!routine) notFound();
  const db = labPublicClient();
  const checkout = db ? await db.from('lab_routine_checkout').select('checkout_url').eq('slug', slug).maybeSingle() : null;
  const checkoutUrl = usanaLink(checkout?.data?.checkout_url);
  const path = `/lab/store/${slug}`;
  const trail = [['28일 루틴프로그램', '/lab/store'], [routine.name, path]];
  return <article className="routine-section routine-detail">
    <StructuredData nodes={[
      labWebPage({ path, title: routine.name, description: routine.description, trail }),
      labBreadcrumbs(path, trail),
    ]} />
    <a className="routine-back" href="/lab/store">← 프로그램 목록</a>
    <p className="routine-kicker">28일 루틴프로그램</p>
    <div className="routine-detail-grid">
      <RoutineCard routine={routine} cover />
      <div className="routine-info">
        <h2>작은 실천으로 채우는 28일</h2>
        <p>{routine.description}</p>
        <h3>이렇게 실천해요</h3>
        <ol>{routine.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <div className="routine-notice">
          {checkoutUrl ? <a className="routine-purchase" href={checkoutUrl}>프로그램 구매하기 ↗</a> :
            <button className="routine-purchase" type="button" disabled>프로그램 구매하기</button>}
          <p>{checkoutUrl ? '유사나 공식 사이트에서 결제합니다.' : '유사나 구매 링크를 준비 중입니다.'}</p>
        </div>
      </div>
    </div>
    <div className="routine-related"><h2>28일 루틴프로그램</h2><RoutineCards current={slug} /></div>
  </article>;
}
