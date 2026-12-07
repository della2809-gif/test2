import ContentDetail, { contentMetadata } from '../../content-detail';

export async function generateMetadata({ params }) {
  return contentMetadata('challenges', (await params).id);
}

export default function ChallengePage({ params }) {
  return <ContentDetail params={params} section="challenges" />;
}
