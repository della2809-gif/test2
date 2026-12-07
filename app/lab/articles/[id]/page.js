import ContentDetail, { contentMetadata } from '../../content-detail';

export async function generateMetadata({ params }) {
  return contentMetadata('articles', (await params).id);
}

export default function ArticlePage({ params }) {
  return <ContentDetail params={params} />;
}
