import { SCENES } from '../catalog';

const FLAKES = Array.from({ length: 36 }, (_, i) => i);

// The backdrop is a painted image per scene (see .scene-* in globals.css); only the falling snow is drawn here.
export default function Scene({ scene, children, className = '' }) {
  const id = SCENES.some((s) => s.id === scene) ? scene : 'pines';
  return (
    <div className={`scene scene-${id} ${className}`}>
      <div className="scene-bg" aria-hidden>
        <div className="snow">
          {FLAKES.map((i) => (
            <span
              key={i}
              style={{ left: `${(i * 37) % 100}%`, animationDelay: `-${(i * 0.9) % 12}s`, animationDuration: `${9 + (i % 7)}s`, fontSize: `${6 + (i % 4) * 2}px` }}
            >
              ●
            </span>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}
