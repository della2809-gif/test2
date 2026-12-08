import 'server-only';
import { postImage } from './lab-post-images';
import { youtubeVideo } from './lab-youtube.mjs';
import { bodySegments, bodyWithoutImages } from './lab-inline-images.mjs';

export { articleSummary } from './lab-writing';

const images = [
  '/assets/images/a9d632ffe057d.png',
  '/assets/images/bcd59dc5ea004.png',
  '/assets/images/c0911975218db.png',
];

export function previewArticles(section = 'articles') {
  if (process.env.LAB_ARTICLE_PREVIEW !== 'true' || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(process.env.LAB_SITE_URL ?? '')) return [];
  const examples = section === 'challenges' ? [
    ['우리 동네 플로깅', '가벼운 산책과 함께 주변을 정리하는 챌린지입니다.\n\n## 준비하기\n편한 신발, 장갑, 봉투를 챙기세요.\n\n## 실천하기\n익숙한 산책길에서 안전한 장소를 골라 시작해 보세요.'],
    ['일주일 한 줄 기록', '일주일 동안 매일 기억에 남는 실천을 한 줄씩 남겨 보세요.\n\n## 기록 방법\n마이노트에 날짜와 오늘의 한 줄을 적습니다.'],
    ['가까운 길 걷기', '이번 주에는 동네 길을 천천히 걸어 보세요.\n\n## 돌아보기\n산책 후 기억에 남는 장면을 적어 주세요.'],
  ] : [
    ['매일의 작은 실천을 기록하는 법', '하루에 있었던 작은 변화를 하나 골라 기록해 보세요.\n\n## 오늘의 한 줄\n길게 쓰지 않아도 됩니다. 기억하고 싶은 장면이나 오늘 실천한 행동 하나를 적어 보세요.\n\n## 일주일 뒤 돌아보기\n지난 기록을 다시 읽고 반복하고 싶은 행동을 골라 보세요.'],
    ['우리 동네에서 플로깅 시작하기', '가까운 길에서 산책하며 쓰레기를 줍는 작은 실천을 시작해 보세요.\n\n## 준비하기\n장갑과 봉투를 챙겨 익숙한 산책로에서 시작하세요.'],
    ['한 달의 변화를 돌아보는 질문', '어떤 실천이 편했고, 무엇을 다음 달에도 이어가고 싶었나요?\n\n## 다음 달에 이어갈 행동\n지난 기록을 살펴보고 다시 시도할 작은 행동을 한 가지 골라 보세요.'],
  ];
  return examples.map(([title, body], i) => ({
    id: `${section === 'challenges' ? '29000000' : '28000000'}-0000-4000-8000-00000000000${i + 1}`,
    title: `[미리보기 예시] ${title}`, body, created_at: `2026-12-0${7 - i}T00:00:00Z`,
  }));
}

export function articleImage(article, cover) {
  const video = youtubeVideo(article.youtube_id);
  if (video) return video.thumbnail;
  return articleCoverImage(article, cover);
}

export function articleCoverImage(article, cover) {
  const image = postImage(article);
  if (image) return image.src;
  if (cover && /\.(jpg|png|webp)$/.test(cover.object_path)) return cover.url;
  const index = Array.from(article.id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % images.length;
  return images[index];
}

export function articleMinutes(body) {
  return Math.max(1, Math.ceil(bodyWithoutImages(body).trim().length / 550));
}

export function articleDate(value) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(value));
}

export function articleBlocks(body) {
  return bodySegments(body).flatMap((segment) => {
    if (segment.path) return [{ image: segment }];
    return segment.text.trim().split(/\r?\n\s*\r?\n|\r?\n(?=#{1,3}\s)/).flatMap((block) => {
      const [first, ...rest] = block.split(/\r?\n/);
      const heading = first.match(/^#{1,3}\s+(.+)/);
      return heading ? [{ heading: heading[1] }, ...(rest.length ? [{ text: rest.join('\n') }] : [])] : [{ text: block }];
    });
  }).filter((block) => block.image || block.heading || block.text.trim()).map((block, index) => ({ ...block, id: `part-${index + 1}` }));
}
