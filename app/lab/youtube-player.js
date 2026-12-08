export default function YoutubePlayer({ video, title }) {
  if (!video) return null;
  return <div className="lab-youtube">
    <iframe className="lab-youtube-frame" src={video.embed} title={`${title} · YouTube 영상`}
      loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen; web-share"
      allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
  </div>;
}
