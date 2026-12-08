export default function YoutubePlayer({ video, title }) {
  if (!video) return null;
  return <figure className="lab-youtube">
    <iframe className="lab-youtube-frame" src={video.embed} title={`${title} · YouTube 영상`}
      loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen; web-share"
      allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    <figcaption><a href={video.watch} target="_blank" rel="noopener noreferrer">YouTube에서 보기 ↗</a></figcaption>
  </figure>;
}
