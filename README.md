# ZIGULAB landing page concept

ZIGULAB을 소개하는 독립 실행형 반응형 랜딩페이지입니다.

## 확인 방법

`index.html`을 더블클릭하거나 아래 명령으로 기본 브라우저에서 엽니다.

```powershell
Start-Process .\index.html
```

사이트 이미지는 저장소의 `assets/images` 폴더에서 직접 관리합니다.

## WELLSET 카카오 로그인

1. `.env.example`을 `.env.local`로 복사하고 Supabase 프로젝트 URL, 공개 키, 현재 사이트 주소를 입력합니다.
2. Supabase 인증 설정에서 Kakao 공급자를 켜고, 카카오 REST API 키와 로그인 Client Secret을 공급자 설정에 입력합니다. 이메일을 필수로 받지 않는 경우 **Allow users without an email**을 켭니다.
3. Kakao Developers의 Redirect URI에 Supabase가 표시하는 Kakao 콜백 주소를 등록합니다. Supabase Redirect URLs에는 `http://localhost:3000/wellset/auth/callback` 및 실제 배포의 콜백 주소를 등록합니다. 환경마다 `WELLSET_SITE_URL`을 동일한 사이트 주소로 설정합니다.
4. 개발용 Supabase SQL Editor에서 `supabase/wellset-profile.sql`을 한 번 적용합니다. 이 스크립트는 본인 프로필의 생성과 조회만 허용합니다.
5. `npm ci` 후 `npm run dev`를 실행하고 `/wellset/login`에서 카카오 로그인, 첫 프로필 등록, 재로그인, 취소 및 로그아웃을 확인합니다.

운영 배포에서 Vercel 배포 보호가 적용되면 카카오 로그인 테스트에 사용하는 브라우저에도 해당 배포 페이지에 접근할 권한이 필요합니다.

[Supabase Kakao 설정 안내](https://supabase.com/docs/guides/auth/social-sign-in/auth-kakao)

## Vercel 배포

기존 Vercel 프로젝트 `test2`에서 Git 저장소 `della2809-gif/test2`의 루트를 빌드합니다. 이 저장소의 `vercel.json`은 Next.js 프레임워크, `npm ci`, `npm run build`, `.next` 출력 경로를 지정합니다. 위치는 저장소 루트이며, 빌드 중 기존 지구랩 HTML과 이미지를 Next.js 공개 폴더로 복사합니다.

Vercel의 **Settings → Environment Variables**에 아래 값을 등록합니다.

| 키 | Production 값 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 같은 Supabase 프로젝트의 공개 키 |
| `WELLSET_SITE_URL` | `https://test2-geniea.vercel.app` |

카카오 Client Secret은 Supabase의 Kakao 공급자 설정에 둡니다. Supabase에 `https://test2-geniea.vercel.app/wellset/auth/callback`을 허용 주소로 추가하고, 실제로 운영에 쓸 Supabase 프로젝트에도 프로필 SQL을 한 번 적용합니다.

Preview에서 로그인까지 시험하려면 해당 Preview의 정확한 사이트 주소를 Preview 범위의 `WELLSET_SITE_URL`에 지정하고, 같은 주소에 `/wellset/auth/callback`을 붙여 테스트용 Supabase의 허용 목록에 등록한 뒤 다시 배포합니다. 환경변수 설정이 없으면 지구랩 홈과 WELLSET 소개는 열리고 로그인 화면에는 준비 중 안내가 표시됩니다.

배포 후 `/`에서 지구랩과 WELLSET 진입 링크, `/wellset/login`에서 카카오 로그인 버튼을 확인합니다. 실제 카카오 계정으로 신규 프로필 등록, 재로그인, 로그아웃을 한 번씩 확인합니다.
