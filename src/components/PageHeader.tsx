import type { ReactNode } from 'react';
import { useContentText, usePageText } from '../lib/content';
import { EditButton } from '../lib/edit';

/**
 * Page header: spaced mono eyebrow, display headline (Syne) and intro, straight on the background.
 * With `pageId`, label/title/intro come from content/pages.json and are editable in edit mode.
 */
export function PageHeader({ pageId, label, title, children }: { pageId?: string; label: string; title: string; children?: ReactNode }) {
  const text = usePageText(pageId ?? '', { label, title });
  const tr = useContentText();
  const intro = pageId && text.intro !== undefined ? text.intro : null;
  const fallback = typeof children === 'string' ? tr(children) : children;
  return (
    <header className="container-page pt-10 sm:pt-14">
      <div className="flex items-center justify-between gap-3">
        <p className="section-title">{text.label ?? label}</p>
        {pageId ? <EditButton target={{ kind: 'page', id: pageId }} label="page text" /> : null}
      </div>
      <h1 className="mt-4 text-4xl leading-[1.04] text-fg sm:text-6xl">{text.title}</h1>
      {intro || fallback ? <div className="mt-5 max-w-2xl whitespace-pre-line text-lg leading-7 text-muted">{intro || fallback}</div> : null}
    </header>
  );
}
