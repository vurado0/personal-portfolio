import type { ReactNode } from 'react';
import backgrounds from '../generated/backgrounds.json';

export type BackgroundName = keyof typeof backgrounds;

/**
 * A page header straight on the site background (`page`), or a small card. The coffee textures
 * are no longer used here, so `name` and `position` only remain for the call sites.
 */
export function Background({
  className = '',
  page = false,
  children,
}: {
  name: BackgroundName;
  className?: string;
  overlay?: boolean;
  position?: string;
  /** A page header: inside the page container, with room below. */
  page?: boolean;
  children?: ReactNode;
}) {
  const pane = (
    <div className={`${page ? 'pb-2' : 'material-thin overflow-hidden rounded-[20px]'} ${className}`}>
      <div className="relative">{children}</div>
    </div>
  );
  return page ? <div className="container-page pt-6">{pane}</div> : pane;
}
