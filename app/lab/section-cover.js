export default function SectionCover({ media }) {
  if (!media) return null;
  return <figure className="lab-cover">
    {/\.(mp4|webm)$/.test(media.object_path)
      ? <video src={media.url} controls playsInline preload="metadata" aria-label={media.alt_text || '메뉴 동영상'} />
      : <img src={media.url} alt={media.alt_text} loading="lazy" />}
  </figure>;
}
