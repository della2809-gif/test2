import { labAdmin, labPublicClient, labSession } from '../../../../lib/lab';
import { isPostImageName, postImageBucket, postImageFiles, postImageMaxBytes } from '../../../../lib/lab-post-images';

const privacy = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const missing = () => new Response(null, { status: 404, headers: privacy });

export async function GET(request, { params }) {
  const { file } = await params;
  if (!isPostImageName(file)) return missing();
  const preview = request.nextUrl.searchParams.get('preview') === '1';
  let db = labPublicClient();
  if (preview) {
    const session = await labSession();
    if (!session || await labAdmin(session) !== 'admin') return missing();
    db = session.supabase;
  }
  if (!db) return missing();
  const { data, error } = await db.storage.from(postImageBucket).download(file, {}, { signal: AbortSignal.timeout(10000) });
  if (error || !data || data.size > postImageMaxBytes
    || postImageFiles.get(data.type) !== file.split('.').at(-1)) return missing();
  return new Response(data, { headers: { ...privacy, 'Content-Type': data.type, 'Content-Length': String(data.size),
    ...(preview && { 'X-Robots-Tag': 'noindex, nofollow' }),
  } });
}
