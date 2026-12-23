import { ViewTransition } from 'react';

// Crossfade between pages (.page in globals.css). Goes in each page and loading file, not the layout: a layout stays
// mounted across navigations, so enter/exit would never fire there. Browser Back/Forward never animates (React skips it).
export default function PageFade({ children }) {
  return <ViewTransition enter="page" exit="page" default="none">{children}</ViewTransition>;
}
