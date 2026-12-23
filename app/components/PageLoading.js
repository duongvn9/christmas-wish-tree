import Icon from './Icon';
import PageFade from './PageFade';

// Shown the moment a link is tapped, while the server prepares the page. Pass className="wizard" for wizard pages,
// so the music button stays hidden like on the page that follows (body:has(.wizard) in globals.css).
export default function PageLoading({ className = '' }) {
  return (
    <PageFade>
      <div className={`page-loading ${className}`} role="status" aria-label="Đang tải">
        <Icon e="🎄" />
      </div>
    </PageFade>
  );
}
