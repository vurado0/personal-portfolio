import type { ReactNode } from 'react';
import { Link } from 'react-router';
import backgrounds from '../generated/backgrounds.json';
import { ArticleRow, KnowhowRow, ProjectCard } from '../components/Cards';
import { MusicCard } from '../components/feed/MusicCard';
import { PostTile } from '../components/feed/PostCard';
import { isEnabled } from '../config/site';
import { useContent, usePageText } from '../lib/content';
import { AddButton, EditButton, useEdit } from '../lib/edit';
import { SortableList } from '../components/Sortable';
import { usePublishedPosts } from '../lib/feed';
import { Seo } from '../lib/head';
import { useT } from '../i18n';

function LatestFeed() {
  const state = usePublishedPosts(100);
  const editing = Boolean(useEdit());
  const t = useT();
  const posts = state.status === 'ready' ? state.data : [];
  if (!posts.length && !editing) return null;
  // The newest music post gets the "now playing" card; the grid shows the other posts (no duplicates).
  const music = posts.find((p) => p.type === 'music' && p.music);
  const tiles = posts.filter((p) => p !== music).slice(0, 6);
  const both = Boolean(music) && tiles.length > 0;
  return (
    <section className="container-page mt-20" aria-labelledby="feed-title">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="feed-title" className="section-title">
          {t('home.latestFeed')}
        </h2>
        <div className="flex items-center gap-3">
          <EditButton target={{ kind: 'post-new' }} label="new post" />
          <Link to="/blog" className="font-mono text-xs">
            {t('home.openFeed')}
          </Link>
        </div>
      </div>
      <div className={`mt-6 grid gap-6 ${both ? 'lg:grid-cols-[minmax(0,1fr)_26rem]' : ''}`}>
        {tiles.length > 0 && (
          <div className={`grid grid-cols-3 gap-1 self-start overflow-hidden rounded-lg ${both ? '' : 'sm:grid-cols-6'}`}>
            {tiles.map((p) => (
              <PostTile key={p.id} post={p} />
            ))}
          </div>
        )}
        {music?.music ? (
          <div className={`font-blog ${both ? '' : 'max-w-xl'}`}>
            <p className="section-title mb-3">{t('home.nowPlaying')}</p>
            <MusicCard music={music.music} comment={music.text} mood={music.mood} />
          </div>
        ) : null}
        {!posts.length ? <AddButton target={{ kind: 'post-new' }} label="Write your first post" /> : null}
      </div>
    </section>
  );
}

/** "01   PROJECTS" eyebrow, display headline and intro, as on mos.caldis.me. */
function SectionHead({ n, label, title, intro, action }: { n: string; label: string; title: string; intro?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="section-title">
          {n}
          <span className="ml-6">{label}</span>
        </p>
        <h2 className="mt-4 text-4xl leading-[1.05] text-fg sm:text-5xl">{title}</h2>
        {intro ? <p className="mt-4 max-w-xl whitespace-pre-line text-muted">{intro}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Hairline across the page with a small mono label in the middle. */
function Divider({ label }: { label?: string }) {
  return (
    <div aria-hidden="true" className="container-page relative my-14 flex items-center justify-center sm:my-20">
      <div className="hairline absolute inset-x-4 sm:inset-x-6" />
      {label ? <span className="relative bg-bg px-4 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{label}</span> : null}
    </div>
  );
}

/** Hand-drawn stroke under the name. */
function Underline() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 18" fill="none" className="mt-1 h-[18px] w-[min(300px,70%)] text-accent">
      <path d="M3 11c38-6 77-8 116-6 39 2 70 4 104 3 28-1 50-4 74-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  const { content } = useContent();
  const site = content.profile;
  const t = useT();
  const nav = new Map(content.navigation.map((n) => [n.id, n.label]));
  const projectsText = usePageText('projects', { label: 'projects', title: 'Things I built' });
  const knowhowText = usePageText('knowhow', { label: 'know-how', title: 'Knowledge base' });
  const blogText = usePageText('blog', { title: 'Blog' });
  const featured = content.projects.filter((p) => p.featured).slice(0, 6);
  // Edit mode: the featured cards can be dragged into the order they should have here.
  const edit = useEdit();
  const featuredIds = featured.map((p) => p.slug);
  const bySlug = new Map(featured.map((p) => [p.slug, p]));
  const espresso = backgrounds['espresso-shot'];
  return (
    <>
      <Seo path="/" image={site.photo || espresso.src} />
      <section className="container-page flex min-h-[calc(100svh-104px)] flex-col justify-center py-12">
        <div className="grid items-center gap-12 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[13px] text-muted">
                <span className="text-accent">$</span> whoami
              </p>
              <EditButton target={{ kind: 'profile' }} label="edit profile" />
            </div>
            <h1 className="mt-5 text-[56px] leading-[1.02] text-fg sm:text-[80px] lg:text-[96px]">
              {site.name}
              <span className="text-accent">.</span>
            </h1>
            <Underline />
            <p className="mt-4 font-mono text-sm text-muted">{site.role}</p>
            <p className="mt-6 max-w-xl text-lg leading-7 text-fg/80">{site.tagline}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/projects" className="btn-primary">
                {t('home.viewProjects')}
              </Link>
              <Link to="/skills" className="btn-ghost">
                {t('home.skills')}
              </Link>
              {isEnabled('about') && (
                <Link to="/about" className="btn-ghost">
                  {t('home.cv')}
                </Link>
              )}
            </div>
            {site.highlights?.length ? (
              <ul aria-label={t('home.highlights')} className="mt-5 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[11px] text-muted">
                {site.highlights.map((h, i) => (
                  <li key={i} className="flex items-center gap-x-2">
                    {i > 0 ? (
                      <span aria-hidden="true" className="text-accent">
                        ·
                      </span>
                    ) : null}
                    {h.replace('{projects}', String(content.projects.length))}
                  </li>
                ))}
              </ul>
            ) : null}
            <p aria-hidden="true" className="mt-14 font-mono text-[11px] tracking-[0.3em] text-muted">
              SCROLL ↓
            </p>
          </div>

          <div className="mx-auto w-full max-w-xs md:mx-0 md:ml-auto md:max-w-sm">
            {site.photo ? (
              <img
                src={site.photo}
                width={886}
                height={886}
                alt={t('home.portraitAlt', { name: site.name })}
                fetchPriority="high"
                className="aspect-square w-full rounded-[24px] border border-fg/10 object-cover shadow-[0_32px_120px_-24px_rgb(0_0_0/0.8)]"
              />
            ) : (
              <img
                src={espresso.src}
                width={espresso.width}
                height={espresso.height}
                alt=""
                fetchPriority="high"
                className="aspect-[4/5] w-full rounded-[24px] border border-fg/10 object-cover"
                style={{ backgroundImage: `url(${espresso.placeholder})`, backgroundSize: 'cover' }}
              />
            )}
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <>
          <Divider label={nav.get('projects') ?? 'Projects'} />
          <section className="container-page" aria-label={t('home.featured')}>
            <SectionHead
              n="01"
              label={t('home.featured')}
              title={projectsText.title}
              intro={projectsText.intro}
              action={
                <Link to="/projects" className="font-mono text-xs">
                  {t('home.allProjects')}
                </Link>
              }
            />
            <SortableList
              className="stagger mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
              ids={featuredIds}
              onReorder={(next) => edit?.reorderProjects?.(featuredIds, next)}
              label={(id) => bySlug.get(id)!.title}
              renderItem={(id) => <ProjectCard key={id} project={bySlug.get(id)!} among={featuredIds} />}
            />
          </section>
        </>
      )}

      <Divider />

      <section className="container-page grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <SectionHead n="02" label={knowhowText.label ?? 'know-how'} title={knowhowText.title} intro={knowhowText.intro} />
          <div className="mt-8">
            <p className="section-title">{t('home.focus')}</p>
            <ul className="mt-4 space-y-3">
              {site.currentFocus.map((f) => (
                <li key={f} className="flex items-center gap-3">
                  <span className="focus-dot" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="card p-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="section-title">{t('home.recentKnowhow')}</p>
            <Link to="/knowhow" className="font-mono text-xs">
              {t('home.knowledgeBase')}
            </Link>
          </div>
          <div className="mt-2 [&_article:last-child]:border-b-0">
            {content.knowhow.slice(0, 4).map((d) => (
              <KnowhowRow key={d.url} doc={d} />
            ))}
          </div>
        </div>
      </section>

      {content.articles.length > 0 && (
        <>
          <Divider />
          <section className="container-page">
            <SectionHead
              n="03"
              label={nav.get('blog') ?? 'Blog'}
              title={blogText.title}
              intro={blogText.intro}
              action={
                <Link to="/blog/articles" className="font-mono text-xs">
                  {t('home.allArticles')}
                </Link>
              }
            />
            <div data-side="personal" className="card mt-10 p-6">
              <p className="section-title">{t('home.latestArticle')}</p>
              <div className="mt-2 [&_article]:border-b-0 [&_h3]:text-3xl sm:[&_h3]:text-4xl">
                <ArticleRow article={content.articles[0]} />
              </div>
            </div>
          </section>
        </>
      )}

      <LatestFeed />

      <Divider />
      <section className="container-page pb-8">
        <h2 className="max-w-2xl text-4xl leading-[1.08] text-fg sm:text-5xl">{t('home.ctaTitle')}</h2>
        <div className="mt-8 flex flex-wrap gap-3">
          {isEnabled('about') ? (
            <Link to="/about#cv-request" className="btn-primary">
              {t('cvreq.send')}
            </Link>
          ) : null}
          {isEnabled('contact') ? (
            <Link to="/contact" className="btn-ghost">
              {nav.get('contact') ?? 'Contact'}
            </Link>
          ) : null}
        </div>
      </section>
    </>
  );
}
