'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Copy, ExternalLink, Link2, Play } from 'lucide-react';
import { SiGmail, SiWhatsapp, SiZalo } from 'react-icons/si';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type {
  Category,
  Language,
  PortfolioContent,
  Project,
  SocialLink,
} from '@/lib/types';
import { SocialGlyph } from '@/components/social-glyph';
import { CutBrand, cutMark } from '@/components/cut-brand';
import { pickFeaturedProjects } from '@/lib/featured-projects';
import { isPostEmbed, parseVideoUrl, platformName } from '@/lib/video';

type CategoryFilter = 'All' | Category;

const categories: CategoryFilter[] = [
  'All',
  'Motion Graphics',
  'AMV / MMV',
  'Music Video',
  'Other',
];

const ui = {
  en: {
    work: 'Works',
    contact: 'Contact',
    navLabel: 'Main navigation',
    homeLabel: 'Yuuta home',
    languageLabel: 'Language',
    categoriesLabel: 'Project categories',
    socialLabel: 'Social links',
    closeChat: 'Close chat',
    openChat: 'FAQ chat',
    backToTop: 'Back to top',
    copyContact: 'Copy',
    share: 'Share',
    shared: 'Website link copied!',
    showMore: 'Show More',
    showLess: 'Show less',
    play: 'Play video',
    browse: 'See the projects',
    cutList: 'Highlights',
    studio: 'Motion graphics & music edits',
    empty: 'New work is being prepared!',
    emptyNote:
      'Yuuta is adding projects to this category. Please come back soon ✦',
    contactSub:
      'For commissions and collaboration, tap a card to copy the contact.',
    copied: 'Copied to clipboard!',
    copyFailed: 'Could not copy. Please copy it manually.',
    watchOn: 'Watch on',
    openOn: 'Open on',
    previewPost: 'Preview post',
    postEmbedHint: 'Use Play in the post. If playback is unavailable, open the original post.',
    embedAudioHint: 'Press Play inside the Reel to start. Use the speaker button if Instagram starts muted.',
    reloadPlayer: 'Reload player',
    unavailable: 'This video cannot be embedded.',
    botName: 'YUUTA BOT',
    online: 'Online',
    botHello: 'Hi! I’m Yuuta Bot ✦ What would you like to know?',
    faq: [
      {
        q: 'How do I send a request?',
        a: 'Send your brief, references, video length, deadline and expected budget by Email ({email}), Zalo ({zaloPhone}) or WhatsApp ({phone}).',
      },
      {
        q: 'What is the price?',
        a: 'The price depends on video length, visual complexity, style and deadline. Send a short brief and Yuuta will provide a clear quote before starting.',
      },
      {
        q: 'What kinds of videos can you create?',
        a: 'Motion Graphics: Logo Intro, SaaS Explainer Video, Kinetic Typography... MV Edit: Anime MV, Manga Animation, Lyric Video... AI Video: Short Commercials, Short Concept Visuals, fully AI-generated short videos...',
      },
      {
        q: 'I have another question.',
        a: 'You can contact Yuuta directly by Email ({email}), Zalo ({zaloPhone}) or WhatsApp ({phone}).',
      },
    ],
  },
  vi: {
    work: 'Tác phẩm',
    contact: 'Liên hệ',
    navLabel: 'Điều hướng chính',
    homeLabel: 'Trang chủ Yuuta',
    languageLabel: 'Ngôn ngữ',
    categoriesLabel: 'Danh mục dự án',
    socialLabel: 'Liên kết mạng xã hội',
    closeChat: 'Đóng trò chuyện',
    openChat: 'Trò chuyện hỏi đáp',
    backToTop: 'Về đầu trang',
    copyContact: 'Sao chép',
    share: 'Chia sẻ',
    shared: 'Đã sao chép liên kết website!',
    showMore: 'Xem thêm',
    showLess: 'Thu gọn',
    play: 'Phát video',
    browse: 'Xem tác phẩm',
    cutList: 'Tác phẩm nổi bật',
    studio: 'Motion graphics và edit theo nhạc',
    empty: 'Dự án mới đang được chuẩn bị!',
    emptyNote:
      'Yuuta đang cập nhật tác phẩm cho danh mục này. Hãy quay lại sớm nhé ✦',
    contactSub:
      'Để đặt dự án hoặc hợp tác, hãy bấm vào thẻ để sao chép liên hệ.',
    copied: 'Đã sao chép!',
    copyFailed: 'Không thể sao chép. Vui lòng sao chép thủ công.',
    watchOn: 'Xem trên',
    openOn: 'Mở trên',
    previewPost: 'Xem bài đăng',
    postEmbedHint: 'Bấm Phát trong bài đăng. Nếu video không phát được, hãy mở bài gốc.',
    embedAudioHint: 'Bấm nút Phát trong Reel để bắt đầu. Nếu Instagram tắt tiếng, hãy bấm biểu tượng loa.',
    reloadPlayer: 'Tải lại trình phát',
    unavailable: 'Video này không thể nhúng trực tiếp.',
    botName: 'YUUTA BOT',
    online: 'Trực tuyến',
    botHello: 'Xin chào! Mình là Yuuta Bot ✦ Bạn muốn biết điều gì?',
    faq: [
      {
        q: 'Tôi gửi yêu cầu bằng cách nào?',
        a: 'Hãy gửi brief, video tham khảo, thời lượng, thời hạn và ngân sách dự kiến qua Email ({email}), Zalo ({zaloPhone}) hoặc WhatsApp ({phone}).',
      },
      {
        q: 'Giá bao nhiêu?',
        a: 'Chi phí tùy vào thời lượng, độ phức tạp, phong cách và thời hạn. Bạn gửi brief ngắn, Yuuta sẽ báo giá rõ ràng trước khi bắt đầu.',
      },
      {
        q: 'Bạn có thể tạo ra những loại video nào?',
        a: 'Motion Graphics: Logo Intro, SaaS Explainer Video, Kinetic Typography... MV Edit: Anime MV, Manga Animation, Lyric Video... AI Video: Quảng cáo ngắn, Concept Visual ngắn, video ngắn được tạo hoàn toàn bằng AI...',
      },
      {
        q: 'Tôi có một câu hỏi khác.',
        a: 'Bạn có thể liên hệ trực tiếp với Yuuta qua Email ({email}), Zalo ({zaloPhone}) hoặc WhatsApp ({phone}).',
      },
    ],
  },
};

function SocialDock({
  socials,
  ariaLabel,
}: {
  socials: SocialLink[];
  ariaLabel: string;
}) {
  if (!socials.length) return null;
  return (
    <TooltipProvider delay={250}>
      <div className="social-dock" aria-label={ariaLabel}>
        {socials.map((social) => {
          const external =
            !social.url.startsWith('mailto:') && !social.url.startsWith('tel:');
          return (
            <Tooltip key={social.id}>
              <TooltipTrigger
                render={
                  <a
                    href={social.url}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noreferrer' : undefined}
                    aria-label={social.label}
                  />
                }
              >
                <SocialGlyph platform={social.platform} />
              </TooltipTrigger>
              <TooltipContent>{social.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

function ProjectCard({
  project,
  language,
  index,
  onOpen,
}: {
  project: Project;
  language: Language;
  index: number;
  onOpen: () => void;
}) {
  const title = language === 'en' ? project.titleEn : project.titleVi;
  const isPost = isPostEmbed(project.platform);
  const t = ui[language];
  return (
    <article
      className="portfolio-card reveal-item"
      style={{ transitionDelay: `${Math.min(index, 5) * 55}ms` }}
    >
      <button
        className={`project-thumb platform-${project.platform}`}
        onClick={onOpen}
        aria-label={`${isPost ? t.previewPost : t.play}: ${title}`}
        style={
          project.thumbnailUrl
            ? { backgroundImage: `url(${project.thumbnailUrl})` }
            : undefined
        }
      >
        {!project.thumbnailUrl && (
          <Image
            src={cutMark}
            alt=""
            width={1399}
            height={1124}
            unoptimized
          />
        )}
        <span className="play-bubble">
          <i>
            <Play fill="currentColor" />
          </i>
        </span>
      </button>
      <div className="portfolio-card-body">
        <div className="card-caption">
          <p className="card-category">{project.category}</p>
          <h3>{title}</h3>
        </div>
        <div className="portfolio-card-actions">
          <a href={project.videoUrl} target="_blank" rel="noreferrer" aria-label={`${isPost ? t.openOn : t.watchOn} ${platformName(project.platform)}: ${title}`}>
            {platformName(project.platform)} <ExternalLink aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

function VideoDialog({
  project,
  open,
  onOpenChange,
  language,
}: {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
}) {
  const parsed = project ? parseVideoUrl(project.videoUrl) : null;
  const playerRef = useRef<HTMLIFrameElement>(null);
  const [playerAttempt, setPlayerAttempt] = useState(0);
  const [postSize, setPostSize] = useState<{ key: string; height: number } | null>(null);
  const isPost = Boolean(parsed && isPostEmbed(parsed.platform));
  const canReloadPlayer = isPost || parsed?.platform === 'vimeo' || parsed?.platform === 'instagram';
  const t = ui[language];
  const embedUrl = parsed?.platform === 'x'
    ? parsed.embedUrl + '&lang=' + language
    : parsed?.embedUrl;
  const playerKey = canReloadPlayer ? `${embedUrl}:${playerAttempt}` : embedUrl;
  const postPlatform = parsed?.platform;
  const title = project
    ? language === 'en'
      ? project.titleEn
      : project.titleVi
    : '';
  const description = project
    ? language === 'en'
      ? project.descriptionEn
      : project.descriptionVi
    : '';
  const watchLink = project && (
    <a href={project.videoUrl} target="_blank" rel="noreferrer">
      {isPost ? t.openOn : t.watchOn} {platformName(project.platform)} <ExternalLink />
    </a>
  );

  useEffect(() => {
    if (!open || parsed?.platform !== 'tiktok') return;
    let requestedSoundOnPlayback = false;

    const handlePlayerMessage = (event: MessageEvent) => {
      const player = playerRef.current?.contentWindow;
      if (
        !player ||
        event.origin !== 'https://www.tiktok.com' ||
        event.source !== player
      )
        return;
      const message = event.data as {
        type?: string;
        value?: unknown;
        'x-tiktok-player'?: boolean;
      };
      if (message?.['x-tiktok-player'] !== true) return;
      if (message.type === 'onPlayerReady') {
        player.postMessage({ type: 'play', 'x-tiktok-player': true }, event.origin);
      }
      // TikTok can restore its muted startup state after it first reports ready.
      // Request sound once playback begins and leave subsequent user settings alone.
      if (
        !requestedSoundOnPlayback &&
        message.type === 'onStateChange' &&
        message.value === 1
      ) {
        requestedSoundOnPlayback = true;
        player.postMessage({ type: 'unMute', 'x-tiktok-player': true }, event.origin);
      }
    };

    window.addEventListener('message', handlePlayerMessage);
    return () => window.removeEventListener('message', handlePlayerMessage);
  }, [open, parsed?.id, parsed?.platform]);

  useEffect(() => {
    if (!open || !isPost || !playerKey) return;
    const resizePost = (event: MessageEvent) => {
      if (event.source !== playerRef.current?.contentWindow) return;
      let height: unknown;
      if (postPlatform === 'threads' && event.origin === 'https://www.threads.com') {
        height = event.data;
      } else if (
        postPlatform === 'x' &&
        (event.origin === 'https://platform.x.com' || event.origin === 'https://platform.twitter.com')
      ) {
        const message = event.data?.['twttr.embed'];
        if (message?.method === 'twttr.private.resize') height = message.params?.[0]?.height;
      }
      if (typeof height !== 'number' || !Number.isFinite(height) || height < 1) return;
      const nextHeight = Math.max(160, Math.ceil(height) + 1);
      setPostSize((current) => current?.key === playerKey && current.height === nextHeight
        ? current
        : { key: playerKey, height: nextHeight },
      );
    };
    window.addEventListener('message', resizePost);
    return () => window.removeEventListener('message', resizePost);
  }, [open, isPost, playerKey, postPlatform]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={isPost ? 'video-dialog social-post-dialog' : parsed?.platform === 'instagram' ? 'video-dialog instagram-preview-dialog' : 'video-dialog'}
        aria-label={title}
        closeLabel={language === 'en' ? 'Close' : 'Đóng'}
      >
        <DialogHeader className="video-dialog-header">
          <span className="window-dot dark" />
          <span className="window-dot cyan" />
          <div>
            <DialogTitle>{title}</DialogTitle>
            {project && (
              <DialogDescription>
                {project.category} · {platformName(project.platform)}
              </DialogDescription>
            )}
          </div>
        </DialogHeader>
        {open && project && parsed && embedUrl ? (
          <div
            className={`player-shell${parsed.vertical ? ' vertical' : ''}${parsed.platform === 'youtube' ? ' youtube-native-player' : ''}${isPost ? ' social-post-player' : ''}`}
            style={isPost && postSize && postSize.key === playerKey ? { height: `min(${postSize.height}px, 64dvh, 620px)` } : undefined}
          >
            <iframe
              ref={playerRef}
              key={playerKey}
              src={embedUrl}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy={canReloadPlayer ? 'strict-origin-when-cross-origin' : undefined}
              allowFullScreen
            />
          </div>
        ) : open && project ? (
          <div className="player-fallback">
            <p>{ui[language].unavailable}</p>
          </div>
        ) : null}
        {(description || project) && (
          <div className="video-dialog-footer">
            {isPost || parsed?.platform === 'instagram' ? (
              <div className="embedded-preview-copy">
                {description && <p>{description}</p>}
                <p className="embed-audio-hint">{isPost ? t.postEmbedHint : t.embedAudioHint}</p>
              </div>
            ) : description && <p>{description}</p>}
            {canReloadPlayer ? (
              <div className="video-preview-actions">
                <button type="button" onClick={() => setPlayerAttempt((attempt) => attempt + 1)}>
                  {ui[language].reloadPlayer}
                </button>
                {watchLink}
              </div>
            ) : watchLink}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ContactCard({
  icon,
  label,
  value,
  onCopy,
  actionLabel,
  centered = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onCopy: () => void;
  actionLabel: string;
  centered?: boolean;
}) {
  return (
    <button
      className={`cute-contact-card reveal-item${centered ? ' contact-card-centered' : ''}`}
      onClick={onCopy}
      aria-label={`${actionLabel} ${label}: ${value}`}
    >
      <span className="cute-contact-icon">{icon}</span>
      <span className="cute-contact-info">
        <b>{label}</b>
        <strong>{value}</strong>
      </span>
      <Copy className="contact-copy-icon" />
    </button>
  );
}

function YuutaBot({
  language,
  email,
  phone,
  zaloPhone,
}: {
  language: Language;
  email: string;
  phone: string;
  zaloPhone: string;
}) {
  const t = ui[language];
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [typing, setTyping] = useState(false);
  const answerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (answerTimer.current) clearTimeout(answerTimer.current);
    },
    [],
  );

  const ask = (nextQuestion: string, nextAnswer: string) => {
    if (answerTimer.current) clearTimeout(answerTimer.current);
    setQuestion(nextQuestion);
    setAnswer('');
    setTyping(true);
    answerTimer.current = setTimeout(() => {
      setTyping(false);
      setAnswer(nextAnswer);
    }, 520);
  };

  const faq = t.faq.map((item) => ({
    q: item.q,
    a: item.a.replace('{email}', email).replace('{zaloPhone}', zaloPhone).replace('{phone}', phone),
  }));

  return (
    <>
      <aside
        className={`chat-panel ${open ? 'open' : ''}`}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="chat-head">
          <Image
            src={cutMark}
            alt=""
            width={1254}
            height={1254}
            unoptimized
          />
          <b>{t.botName}</b>
          <span>{t.online}</span>
          <button onClick={() => setOpen(false)} aria-label={t.closeChat}>
            ×
          </button>
        </div>
        <div className="chat-body">
          <p className="chat-message bot">{t.botHello}</p>
          {question && <p className="chat-message user">{question}</p>}
          {typing && (
            <p className="chat-message bot typing">
              <i />
              <i />
              <i />
            </p>
          )}
          {answer && <p className="chat-message bot">{answer}</p>}
          <div className="chat-chips">
            {faq.map((item) => (
              <button key={item.q} onClick={() => ask(item.q, item.a)}>
                {item.q}
              </button>
            ))}
          </div>
        </div>
      </aside>
      <button
        className="chat-fab"
        onClick={() => setOpen((value) => !value)}
        aria-label={t.openChat}
        aria-expanded={open}
      >
        <Image
          src={cutMark}
          alt=""
          width={1254}
          height={1254}
          unoptimized
        />
        <span />
      </button>
    </>
  );
}

export function PortfolioClient({
  initialContent,
  initialLanguage,
}: {
  initialContent: PortfolioContent;
  initialLanguage: Language;
}) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [visible, setVisible] = useState(6);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = ui[language];
  const { settings, projects, socials } = initialContent;
  const zaloPhone = settings.zaloPhone ?? settings.phone;

  const filtered = useMemo(
    () =>
      category === 'All'
        ? projects
        : projects.filter((project) => project.category === category),
    [projects, category],
  );
  const shown = filtered.slice(0, visible);
  const role = language === 'en' ? settings.roleEn : settings.roleVi;
  const headline =
    language === 'en' ? settings.headlineEn : settings.headlineVi;
  const featured = pickFeaturedProjects(projects, initialContent.featuredProjects);
  const cuts = [
    { project: featured.lead, style: 'lead' },
    { project: featured.left, style: 'motion' },
    { project: featured.right, style: 'final' },
  ];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastMessage(message);
    toastTimer.current = setTimeout(() => setToastMessage(''), 2800);
  };

  const copyText = async (value: string, successMessage = t.copied) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(successMessage);
    } catch {
      showToast(t.copyFailed);
    }
  };

  const shareWebsite = async () => {
    await copyText(window.location.origin, t.shared);
  };

  const changeLanguage = (nextLanguage: Language) => {
    setLanguage(nextLanguage);
    document.cookie = `yuuta-language=${nextLanguage}; Path=/; Max-Age=31536000; SameSite=Lax`;
  };

  const changeCategory = (next: CategoryFilter) => {
    setCategory(next);
    setVisible(6);
  };

  const openProject = (project: Project) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setSelectedProject(project);
    setVideoOpen(true);
  };

  const handleVideoOpen = (open: boolean) => {
    setVideoOpen(open);
    if (open) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSelectedProject(null), 280);
  };

  return (
    <main className="yuuta-site pop-cut-site">
      <header className="site-header">
        <div className="header-inner">
          <a className="header-brand" href="#top" aria-label={t.homeLabel}>
            <CutBrand name={settings.stageName} />
          </a>
          <nav aria-label={t.navLabel}>
            <a href="#work">{t.work}</a>
            <a href="#contact">{t.contact}</a>
            <button
              className="share-button"
              onClick={() => void shareWebsite()}
              aria-label={t.share}
            >
              <Link2 />
            </button>
            <div
              className="language-switch"
              data-language={language}
              aria-label={t.languageLabel}
            >
              <span className="language-pill" />
              <button
                className={language === 'en' ? 'active' : ''}
                onClick={() => changeLanguage('en')}
                aria-pressed={language === 'en'}
              >
                EN
              </button>
              <button
                className={language === 'vi' ? 'active' : ''}
                onClick={() => changeLanguage('vi')}
                aria-pressed={language === 'vi'}
              >
                VI
              </button>
            </div>
          </nav>
        </div>
      </header>

      <section className="pop-hero" id="top" aria-labelledby="pop-title">
        <div className="pop-intro">
          <div>
            <p className="pop-role">{settings.stageName} <span aria-hidden="true">/</span> {role}</p>
            <h1 id="pop-title">{/[.!?]$/.test(headline) ? headline : `${headline}.`}</h1>
          </div>
          <div className="pop-intro-side">
            <p>{t.studio}</p>
            <a className="pop-cta" href="#work">{t.browse}</a>
          </div>
        </div>
        <section className="pop-stage" aria-label={t.cutList}>
          <div className="stage-score" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </div>
          {cuts.map(({ project, style }) => {
            if (!project) return null;
            const title = language === 'en' ? project.titleEn : project.titleVi;
            return (
              <button
                key={style}
                className={`poster poster-${style}`}
                type="button"
                onClick={() => openProject(project)}
                aria-label={`${isPostEmbed(project.platform) ? t.previewPost : t.play}: ${title} — ${project.category}${style === 'final' ? ' 02' : ''}`}
              >
                <span className="poster-paper">
                  <Image
                    className={project.thumbnailUrl ? undefined : 'poster-logo'}
                    src={project.thumbnailUrl || cutMark}
                    alt=""
                    width={640}
                    height={360}
                    fetchPriority={style === 'lead' ? 'high' : 'auto'}
                    unoptimized
                  />
                  <span className="poster-play" aria-hidden="true"><Play fill="currentColor" /></span>
                </span>
                <span className="poster-label">
                  <strong>{title}</strong>
                  <span>{project.category}</span>
                </span>
              </button>
            );
          })}
          <span className="stage-sticker" aria-hidden="true">✳</span>
          <span className="stage-spark" aria-hidden="true">✦</span>
        </section>
        <div className="pop-socials">
          <SocialDock socials={socials} ariaLabel={t.socialLabel} />
        </div>
      </section>

      <section className="cute-section works-section" id="work" aria-labelledby="pop-works">
        <div className="pop-section-head">
          <h2 id="pop-works">{t.work}</h2>
        <div
          className="hero-badges"
          role="tablist"
          aria-label={t.categoriesLabel}
        >
          {categories.map((item) => (
            <button
              key={item}
              role="tab"
              aria-selected={category === item}
              className={`hero-badge ${category === item ? 'active' : ''}`}
              onClick={() => changeCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        </div>
        {shown.length ? (
          <>
            <div className="portfolio-grid">
              {shown.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  language={language}
                  index={index}
                  onOpen={() => openProject(project)}
                />
              ))}
            </div>
            {filtered.length > 6 && (
              <div className="more-row">
                <button
                  className={`more-button ${visible >= filtered.length ? 'less' : ''}`}
                  onClick={() =>
                    setVisible((count) =>
                          count >= filtered.length ? 6 : filtered.length,
                    )
                  }
                >
                  {visible >= filtered.length
                    ? t.showLess
                    : `${t.showMore} (+${filtered.length - visible})`}{' '}
                  <ArrowDown />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="cute-empty reveal-item">
            <Image
              src={cutMark}
              alt=""
              width={1399}
              height={1124}
              unoptimized
            />
            <h3>{t.empty}</h3>
            <p>{t.emptyNote}</p>
          </div>
        )}
      </section>

      <section className="cute-section contact-cute-section" id="contact" aria-labelledby="pop-contact">
        <div className="pop-contact-intro">
          <h2 id="pop-contact">{t.contact}</h2>
          <p className="cute-section-sub">{t.contactSub}</p>
        </div>
        <div className="cute-contact-cards">
          <ContactCard
            icon={<SiZalo />}
            label="ZALO"
            value={zaloPhone}
            onCopy={() => void copyText(zaloPhone)}
            actionLabel={t.copyContact}
          />
          <ContactCard
            icon={<SiWhatsapp />}
            label="WHATSAPP"
            value={settings.phone}
            onCopy={() => void copyText(settings.phone)}
            actionLabel={t.copyContact}
          />
          <ContactCard
            icon={<SiGmail />}
            label="E-MAIL"
            value={settings.email}
            onCopy={() => void copyText(settings.email)}
            actionLabel={t.copyContact}
            centered
          />
        </div>
      </section>

      <footer className="cute-footer">
        <button
          className="footer-flame"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t.backToTop}
        >
          <Image
            src={cutMark}
            alt=""
            width={1254}
            height={1254}
            unoptimized
          />
        </button>
      </footer>

      <VideoDialog
        project={selectedProject}
        open={videoOpen}
        onOpenChange={handleVideoOpen}
        language={language}
      />
      <YuutaBot
        key={language}
        language={language}
        email={settings.email}
        phone={settings.phone}
        zaloPhone={zaloPhone}
      />
      {toastMessage && <output className="site-toast">✦ {toastMessage}</output>}
    </main>
  );
}
