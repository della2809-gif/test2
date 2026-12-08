import { labCanonicalOrigin, labHomePath } from './lab-host.mjs';

export { labCanonicalOrigin };
export const labBrand = '28데이즈랩';
export const labHeroImage = '/assets/images/9b4b2a90d9b65.png';
export const labHomeTitle = '28데이즈랩 | 생활습관 아티클과 28일 루틴프로그램';
export const labHomeDescription = '28데이즈랩은 생활습관 아티클과 함께하는 챌린지, 수면·식사·장 리듬·휴식을 기록하는 28일 루틴프로그램을 소개합니다.';

export const publicLabSections = {
  articles: { name: '아티클', title: '생활습관·웰니스 아티클', description: '수면, 식사, 활동, 휴식과 일상 기록에 관한 28데이즈랩의 아티클을 읽고 오늘의 작은 실천을 찾아보세요.' },
  challenges: { name: '챌린지', title: '일상 실천 챌린지', description: '걷기, 플로깅, 일상 기록처럼 가볍게 시작할 수 있는 28데이즈랩 챌린지와 참여 안내를 확인하세요.' },
  store: { name: '28일 루틴프로그램', title: '28일 루틴프로그램', description: '수면리듬, 식사편안, 장리듬, 쉼과회복의 네 가지 루틴프로그램에서 나에게 맞는 28일 습관을 찾아보세요.' },
};

export const privateLabRobots = { index: false, follow: false };
export const labPostId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const labPreviewId = /^(?:28000000|29000000)-0000-4000-8000-00000000000[1-3]$/i;
export const labUrl = (path) => new URL(path, labCanonicalOrigin).href;
const brandId = labUrl(labHomePath + '#organization');
const websiteId = labUrl(labHomePath + '#website');

export function labMetadata({ path, title, description, image = labHeroImage, type = 'website' }) {
  const url = labUrl(path);
  const imageUrl = labUrl(image);
  const brandedTitle = path === labHomePath ? title : `${title} | ${labBrand}`;
  return {
    title: brandedTitle,
    description,
    alternates: { canonical: url },
    openGraph: { type, url, title: brandedTitle, description, siteName: labBrand, locale: 'ko_KR', images: [{ url: imageUrl }] },
    twitter: { card: 'summary_large_image', title: brandedTitle, description, images: [imageUrl] },
  };
}

export function labBreadcrumbs(path, trail) {
  return {
    '@type': 'BreadcrumbList',
    '@id': labUrl(`${path}#breadcrumb`),
    itemListElement: [[labBrand, labHomePath], ...trail].map(([name, item], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: labUrl(item),
    })),
  };
}

export function labWebPage({ path, title, description, trail, type = 'WebPage' }) {
  return {
    '@type': type, '@id': labUrl(`${path}#webpage`), url: labUrl(path), name: title, description,
    inLanguage: 'ko-KR', isPartOf: { '@id': websiteId },
    ...(trail ? { breadcrumb: { '@id': labUrl(`${path}#breadcrumb`) } } : {}),
  };
}

export function labHomeGraph() {
  return [
    { '@type': 'Organization', '@id': brandId, name: labBrand, alternateName: '28DAYSLAB', url: labUrl(labHomePath) },
    { '@type': 'WebSite', '@id': websiteId, name: labBrand, url: labUrl(labHomePath), inLanguage: 'ko-KR', publisher: { '@id': brandId } },
    labWebPage({ path: labHomePath, title: labHomeTitle, description: labHomeDescription }),
  ];
}

export function labBlogPosting({ path, title, description, image }) {
  return {
    '@type': 'BlogPosting', '@id': labUrl(`${path}#article`), mainEntityOfPage: { '@id': labUrl(`${path}#webpage`) },
    headline: title, description, image: [labUrl(image)], inLanguage: 'ko-KR',
    publisher: { '@type': 'Organization', '@id': brandId, name: labBrand, url: labUrl(labHomePath) },
  };
}
