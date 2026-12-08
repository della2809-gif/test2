import { bodyWithoutImages } from './lab-inline-images.mjs';

export const writingGuides = {
  articles: {
    prompt: '독자가 실제로 묻는 질문 하나를 고르고 첫 문단에서 답해 보세요.',
    titleExample: '수면 루틴을 시작할 때 무엇을 기록하면 좋을까요?',
    sections: ['이렇게 시작하세요', '실제 기록 예시', '참고한 자료'],
    checks: ['독자가 어떤 상황에서 이 글을 찾는지 제목에 드러내세요.', '직접 경험한 예시와 인용한 자료를 구분하세요.', '건강 관련 수치나 주장은 확인한 출처와 적용 조건을 함께 적으세요.'],
  },
  challenges: {
    prompt: '누가 참여할 수 있고 무엇을 하면 완료되는지 먼저 알려 주세요.',
    titleExample: '7일 동네 걷기 챌린지: 참여 방법과 인증 기준',
    sections: ['참여 대상과 기간', '실천 방법', '인증과 완료 기준', '리워드와 유의사항'],
    checks: ['시작일과 종료일, 대상, 준비물을 확인하세요.', '인증 방식과 완료 기준을 구체적으로 쓰세요.', '확정된 리워드만 지급 조건과 함께 안내하세요.'],
  },
  store: {
    prompt: '상품 이름과 구성, 이용 방법, 외부 구매처를 명확히 안내하세요.',
    titleExample: '상품명 — 구성과 이용 안내',
    sections: ['상품 구성', '이용 방법과 유의사항', '구매와 결제 안내'],
    checks: ['정확한 상품명과 구성을 적고 확인하지 않은 효과는 약속하지 마세요.', '구매·결제는 28데이즈랩이 아닌 유사나에서 진행된다고 안내하세요.', '공식 구매 링크가 해당 상품으로 연결되는지 확인하세요.'],
  },
};

// Shared with public articles so the editor shows the same description.
export function articleSummary(body) {
  const text = bodyWithoutImages(body).replace(/^#{1,3}\s+/gm, '').replace(/\s+/g, ' ').trim();
  return text.length > 140 ? `${text.slice(0, 140)}…` : text;
}

export function inspectWriting(title, body, section) {
  const substantive = bodyWithoutImages(body).replaceAll('[작성할 내용]', '').trim();
  const first = substantive.split(/\r?\n\s*\r?\n/)[0]?.trim() ?? '';
  return {
    description: articleSummary(body),
    headings: section === 'store' ? [] : [...substantive.matchAll(/^#{1,3}[ \t]+(.+)$/gm)].map((match) => match[1].trim()),
    hasLead: !first.startsWith('#') && first.length >= 20,
    hasSource: /https?:\/\/\S+|(?:출처|참고 자료)[ \t]*[:：][ \t]*\S+/i.test(substantive),
    hasSpecificTitle: title.trim().length >= 8,
  };
}
