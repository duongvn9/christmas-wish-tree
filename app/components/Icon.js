// 'svg:<file>' → kit SVG in public/ornaments; anything else is an emoji → Fluent emoji (webp) in public/icons named by codepoints.
const code = (e) => [...e].map((c) => c.codePointAt(0).toString(16)).filter((c) => c !== 'fe0f').join('-');
const src = (e) => (e.startsWith('svg:') ? `/ornaments/${e.slice(4)}.svg` : `/icons/${code(e)}.webp`);

export default function Icon({ e, className = '', alt = '', style }) {
  return <img src={src(e)} alt={alt} className={`icon ${className}`} style={style} draggable={false} />;
}
