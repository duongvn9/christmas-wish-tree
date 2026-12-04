import { TOPPER_ART } from '../catalog';
import Icon from './Icon';

// Painted topper for a stored emoji; unknown values fall back to the emoji icon.
// --mx shifts .topper so the image's mount, not its centre, lands on the tree tip.
export default function Topper({ e, className = '' }) {
  const art = TOPPER_ART[e];
  if (!art) return <Icon e={e} className={className} />;
  return <img src={`/toppers/topper-${art[0]}.webp`} alt="" className={`icon ${className}`} style={art[2] ? { '--mx': `${art[2]}%` } : undefined} draggable={false} />;
}
