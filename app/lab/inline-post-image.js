import { postImage } from '../../lib/lab-post-images';

export default function InlinePostImage({ path, alt }) {
  const image = postImage({ image_path: path, image_alt: alt });
  return image && <figure className="lab-inline-image"><img src={image.src} alt={image.alt.trim()} loading="lazy" decoding="async" /></figure>;
}
