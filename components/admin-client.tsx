'use client';

/* oxlint-disable next/no-html-link-for-pages -- Native anchors avoid a Vinext RSC prefetch runtime error. */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CircleUserRound,
  ChevronDown,
  GripVertical,
  ImageIcon,
  Link2,
  List,
  Loader2,
  Plus,
  Save,
  Star,
  Search,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type {
  Category,
  FeaturedProjectSelection,
  PortfolioContent,
  Project,
  SiteSettings,
  SocialLink,
} from '@/lib/types';
import { SocialGlyph } from '@/components/social-glyph';
import { CutBrand } from '@/components/cut-brand';
import {
  normalizeSocialPlatform,
  socialPlatformSuggestions,
} from '@/lib/socials';
import { parseVideoUrl, platformName } from '@/lib/video';
import { adminFetch, normalizeContent } from '@/src/api';

const adminSections = [
  {
    key: 'projects',
    label: 'Projects',
    icon: Video,
    heading: 'Project library',
  },
  {
    key: 'highlights',
    label: 'Highlights',
    icon: Star,
    heading: 'Homepage highlights',
  },
  {
    key: 'profile',
    label: 'Profile',
    icon: CircleUserRound,
    heading: 'Profile & contact',
  },
  {
    key: 'socials',
    label: 'Social links',
    icon: Link2,
    heading: 'Social links',
  },
] as const;

type AdminSection = (typeof adminSections)[number]['key'];

const featuredSlots = [
  { key: 'lead', label: 'Main card' },
  { key: 'left', label: 'Left card' },
  { key: 'right', label: 'Right card' },
] as const;

const automaticHighlights: FeaturedProjectSelection = {
  lead: '',
  left: '',
  right: '',
};
type ProjectDropTarget = {
  id: string;
  edge: 'before' | 'after';
};

const blankProject = (projects: Project[] = []): Project => ({
  id: '',
  titleEn: '',
  titleVi: '',
  descriptionEn: '',
  descriptionVi: '',
  tagsEn: '',
  tagsVi: '',
  category: 'Motion Graphics',
  videoUrl: '',
  platform: 'youtube',
  thumbnailUrl: '',
  sortOrder: Math.max(0, ...projects.map((item) => item.sortOrder)) + 1,
  published: true,
  createdAt: '',
  updatedAt: '',
});

function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd');
}

function thumbnailUrlError(value: string): string {
  const raw = value.trim();
  if (!raw) return '';
  if (raw.startsWith('/api/thumbnail?')) {
    const url = new URL(raw, 'https://portfolio.local');
    const key = url.searchParams.get('key') ?? '';
    return url.pathname === '/api/thumbnail' &&
      /^thumbnails\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(key)
      ? ''
      : 'Invalid uploaded thumbnail.';
  }
  try {
    const protocol = new URL(raw).protocol;
    if (protocol === 'https:') return '';
  } catch {
    /* invalid URL */
  }
  return 'Use a valid HTTPS image URL.';
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function AdminClient({
  userEmail,
  signOutPath,
}: {
  userEmail: string;
  signOutPath: string;
}) {
  const [section, setSection] = useState<AdminSection>('projects');
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [project, setProject] = useState<Project>(blankProject());
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [featuredProjects, setFeaturedProjects] = useState(automaticHighlights);
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState('');
  const [projectQuery, setProjectQuery] = useState('');
  const [projectVisibility, setProjectVisibility] = useState('all');
  const [draggedProjectId, setDraggedProjectId] = useState('');
  const [projectDropTarget, setProjectDropTarget] =
    useState<ProjectDropTarget | null>(null);
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [thumbnailResolving, setThumbnailResolving] = useState(false);
  const [resolvedThumbnail, setResolvedThumbnail] = useState({
    videoUrl: '',
    url: '',
  });
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const projectSearchRef = useRef<HTMLInputElement>(null);
  const projectListRef = useRef<HTMLDivElement>(null);
  const videoUrlRef = useRef<HTMLInputElement>(null);
  const projectEditorRef = useRef<HTMLDivElement>(null);
  const saveButtonRef = useRef<HTMLButtonElement>(null);

  const load = async () => {
    setError('');
    try {
      const response = await adminFetch('/api/admin/content');
      if (!response.ok) throw new Error('Unable to load settings');
      const data = normalizeContent(
        (await response.json()) as PortfolioContent,
      );
      setContent(data);
      setSettings(data.settings);
      setFeaturedProjects(data.featuredProjects ?? automaticHighlights);
      setSocials(data.socials);
      setProject((current) =>
        current.id ? current : blankProject(data.projects),
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to load settings',
      );
    }
  };

  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, []);

  const send = async (payload: Record<string, unknown>, success: string) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await adminFetch('/api/admin/content', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        error?: string;
        content?: PortfolioContent;
      };
      if (!response.ok || !data.content)
        throw new Error(data.error || 'Unable to save changes');
      const normalized = normalizeContent(data.content);
      setContent(normalized);
      setSettings(normalized.settings);
      setFeaturedProjects(normalized.featuredProjects ?? automaticHighlights);
      setSocials(normalized.socials);
      setMessage(success);
      return normalized;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to save changes',
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const parsedVideo = useMemo(
    () => parseVideoUrl(project.videoUrl),
    [project.videoUrl],
  );
  const automaticThumbnail =
    parsedVideo?.thumbnailUrl ||
    (resolvedThumbnail.videoUrl === project.videoUrl
      ? resolvedThumbnail.url
      : '');
  const hasCustomThumbnail = Boolean(
    project.thumbnailUrl && project.thumbnailUrl !== automaticThumbnail,
  );
  const currentThumbnailUrlError = thumbnailUrlError(project.thumbnailUrl);
  const automaticThumbnailPending = Boolean(
    parsedVideo &&
    !parsedVideo.thumbnailUrl &&
    !project.thumbnailUrl &&
    resolvedThumbnail.videoUrl !== project.videoUrl,
  );

  const updateProjectUrl = (videoUrl: string) => {
    const parsed = parseVideoUrl(videoUrl);
    setProject((current) => {
      const previousAutoThumbnail =
        parseVideoUrl(current.videoUrl)?.thumbnailUrl ||
        (resolvedThumbnail.videoUrl === current.videoUrl
          ? resolvedThumbnail.url
          : '');
      const hasCustomThumbnail = Boolean(
        current.thumbnailUrl && current.thumbnailUrl !== previousAutoThumbnail,
      );
      return {
        ...current,
        videoUrl,
        platform: parsed?.platform ?? current.platform,
        thumbnailUrl: hasCustomThumbnail
          ? current.thumbnailUrl
          : parsed?.thumbnailUrl || '',
      };
    });
    if (videoUrl !== resolvedThumbnail.videoUrl)
      setResolvedThumbnail({ videoUrl: '', url: '' });
  };

  useEffect(() => {
    if (
      !parsedVideo ||
      parsedVideo.thumbnailUrl ||
      project.thumbnailUrl ||
      resolvedThumbnail.videoUrl === project.videoUrl
    )
      return;

    const controller = new AbortController();
    const videoUrl = project.videoUrl;
    const task = window.setTimeout(async () => {
      setThumbnailResolving(true);
      try {
        const response = await adminFetch('/api/admin/thumbnail/resolve', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ videoUrl }),
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          error?: string;
          url?: string;
        };
        if (!response.ok)
          throw new Error(data.error || 'Unable to detect thumbnail');
        const url = data.url || '';
        setResolvedThumbnail({ videoUrl, url });
        if (url) {
          setProject((current) =>
            current.videoUrl === videoUrl && !current.thumbnailUrl
              ? { ...current, thumbnailUrl: url }
              : current,
          );
        }
      } catch {
        if (!controller.signal.aborted)
          setResolvedThumbnail({ videoUrl, url: '' });
      } finally {
        setThumbnailResolving(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(task);
      controller.abort();
    };
  }, [
    parsedVideo,
    project.thumbnailUrl,
    project.videoUrl,
    resolvedThumbnail.videoUrl,
  ]);

  const uploadThumbnail = async (file?: File) => {
    if (!file) return;
    const hasSupportedExtension = /\.(?:jpe?g|png|webp)$/i.test(file.name);
    if (
      !['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(
        file.type,
      ) &&
      !hasSupportedExtension
    ) {
      setError('Use a JPG, JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('The image must be 10 MB or smaller.');
      return;
    }

    setThumbnailUploading(true);
    setError('');
    setMessage('');
    try {
      const formData = new FormData();
      formData.set('file', file);
      const response = await adminFetch('/api/admin/thumbnail', {
        method: 'POST',
        body: formData,
      });
      const data = (await response.json()) as { error?: string; url?: string };
      if (!response.ok || !data.url)
        throw new Error(data.error || 'Unable to upload thumbnail');
      setProject((current) => ({ ...current, thumbnailUrl: data.url! }));
      setMessage('Thumbnail uploaded. Save the project to publish it.');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to upload thumbnail',
      );
    } finally {
      setThumbnailUploading(false);
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
    }
  };

  const saveProject = async () => {
    const updated = await send(
      { action: 'save-project', project },
      project.id
        ? 'Project updated.'
        : project.published
          ? 'Project published.'
          : 'Draft saved.',
    );
    if (updated) setProject(blankProject(updated.projects));
  };

  const removeProject = async (id: string) => {
    if (deleteTarget !== id) {
      setDeleteTarget(id);
      return;
    }
    const updated = await send(
      { action: 'delete-project', id },
      'Project deleted.',
    );
    if (updated) {
      setDeleteTarget('');
      setProject(blankProject(updated.projects));
    }
  };

  const applyProjectOrder = (projects: Project[]) => {
    setContent((current) => (current ? { ...current, projects } : current));
    setProject((current) => {
      const ordered = projects.find((item) => item.id === current.id);
      return ordered ? { ...current, sortOrder: ordered.sortOrder } : current;
    });
  };

  const saveProjectOrder = async (
    projects: Project[],
    previousProjects: Project[],
  ) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await adminFetch('/api/admin/content', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'reorder-projects',
          ids: projects.map((item) => item.id),
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        content?: PortfolioContent;
      };
      if (!response.ok || !data.content)
        throw new Error(data.error || 'Unable to save project order');
      const normalized = normalizeContent(data.content);
      applyProjectOrder(normalized.projects);
      setMessage('Project order saved.');
    } catch (cause) {
      applyProjectOrder(previousProjects);
      setError(
        cause instanceof Error ? cause.message : 'Unable to save project order',
      );
    } finally {
      setSaving(false);
    }
  };

  const reorderProject = (
    sourceId: string,
    targetId: string,
    edge: ProjectDropTarget['edge'],
  ) => {
    if (!content || saving || sourceId === targetId) return;
    const previousProjects = content.projects;
    const source = previousProjects.find((item) => item.id === sourceId);
    if (!source) return;

    const remaining = previousProjects.filter((item) => item.id !== sourceId);
    const targetIndex = remaining.findIndex((item) => item.id === targetId);
    if (targetIndex < 0) return;
    remaining.splice(targetIndex + (edge === 'after' ? 1 : 0), 0, source);
    const projects = remaining.map((item, index) => ({
      ...item,
      sortOrder: index + 1,
    }));
    if (
      projects.every((item, index) => item.id === previousProjects[index]?.id)
    )
      return;

    applyProjectOrder(projects);
    void saveProjectOrder(projects, previousProjects);
  };

  const updateSocial = (id: string, patch: Partial<SocialLink>) =>
    setSocials((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  const moveSocial = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= socials.length) return;
    setSocials((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, position) => ({
        ...item,
        sortOrder: position + 1,
      }));
    });
  };
  const addSocial = () => {
    const id = `custom-${crypto.randomUUID()}`;
    setSocials((current) => [
      ...current,
      {
        id,
        platform: '',
        label: '',
        url: '',
        enabled: false,
        sortOrder: current.length + 1,
      },
    ]);
  };
  const removeSocial = (id: string) => {
    setSocials((current) =>
      current
        .filter((item) => item.id !== id)
        .map((item, index) => ({ ...item, sortOrder: index + 1 })),
    );
  };

  const query = searchKey(projectQuery.trim());
  const canReorder = !query && projectVisibility === 'all';
  const visibleProjects =
    content?.projects.filter((item) => {
      if (projectVisibility === 'live' && !item.published) return false;
      if (projectVisibility === 'draft' && item.published) return false;
      return searchKey(
        [
          item.titleEn,
          item.titleVi,
          item.category,
          platformName(item.platform),
          item.tagsEn,
          item.tagsVi,
        ].join(' '),
      ).includes(query);
    }) ?? [];
  const activeProjectIndex =
    content?.projects.findIndex((item) => item.id === project.id) ?? -1;
  const moveProject = (id: string, direction: -1 | 1) => {
    if (!content || !canReorder || saving) return;
    const index = content.projects.findIndex((item) => item.id === id);
    const target = content.projects[index + direction];
    if (index >= 0 && target)
      reorderProject(id, target.id, direction < 0 ? 'before' : 'after');
  };

  const selectProject = (item: Project, focusVideoUrl = false) => {
    setProject(item);
    setDeleteTarget('');
    setMessage('');
    setError('');
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 725px)').matches) {
        projectEditorRef.current?.scrollIntoView({ block: 'start' });
      }
      if (focusVideoUrl) videoUrlRef.current?.focus({ preventScroll: true });
    });
  };

  const projectInvalid =
    !parsedVideo || !project.titleEn.trim() || !project.titleVi.trim();
  const thumbnailBusy =
    thumbnailUploading || thumbnailResolving || automaticThumbnailPending;
  const saveDisabled =
    saving ||
    (section === 'projects' &&
      (thumbnailBusy || Boolean(currentThumbnailUrlError) || projectInvalid));
  const currentSection = adminSections.find((item) => item.key === section)!;
  const saveLabel = {
    projects: 'Save project',
    highlights: 'Save highlights',
    profile: 'Save profile',
    socials: 'Save social links',
  }[section];
  const sectionDescription = {
    projects: 'Add videos, edit their details and arrange your work.',
    highlights: 'Choose the projects that appear at the top of your portfolio.',
    profile: 'Edit your introduction and contact information.',
    socials: 'Choose which social links appear on your portfolio.',
  }[section];
  const saveCurrentSection = () => {
    if (saveDisabled) return;
    switch (section) {
      case 'projects':
        return void saveProject();
      case 'highlights':
        return void send(
          { action: 'save-featured-projects', featuredProjects },
          'Homepage highlights updated.',
        );
      case 'profile':
        return void send(
          { action: 'save-settings', settings },
          'Profile updated.',
        );
      case 'socials':
        return void send(
          { action: 'save-socials', socials },
          'Social links updated.',
        );
    }
  };
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.isComposing
      )
        return;
      if (event.key.toLowerCase() === 's' && saveButtonRef.current) {
        event.preventDefault();
        saveButtonRef.current.click();
      } else if (event.key.toLowerCase() === 'k' && projectSearchRef.current) {
        event.preventDefault();
        projectSearchRef.current.focus();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  if (!content || !settings) {
    return (
      <main className="admin-loading studio-shell">
        {!error && <Loader2 className="spin" />}
        <p>{error || 'Loading Yuuta settings…'}</p>
        {error && <Button onClick={() => void load()}>Retry</Button>}
      </main>
    );
  }

  const publishedProjects = content.projects.filter((item) => item.published);

  return (
    <main className="admin-shell studio-shell">
      <aside className="admin-sidebar">
        <div className="studio-identity">
          <a className="studio-brand" href="/" aria-label="Yuuta portfolio">
            <CutBrand />
          </a>
          <p>Portfolio studio</p>
        </div>
        <nav aria-label="Settings sections">
          {adminSections
            .filter(
              (item) => item.key !== 'highlights' || content.featuredProjects,
            )
            .map(({ key, icon: Icon, label }) => (
              <Button
                key={key}
                variant={section === key ? 'default' : 'ghost'}
                aria-pressed={section === key}
                onClick={() => {
                  setSection(key);
                  setMessage('');
                  setError('');
                }}
              >
                <Icon aria-hidden="true" /> {label}
              </Button>
            ))}
        </nav>
        <div className="admin-account">
          <small>Signed in as</small>
          <strong>{userEmail}</strong>
          <a href={signOutPath}>Sign out</a>
        </div>
      </aside>

      <section className="admin-workspace">
        <header className="admin-topbar">
          <div>
            <h1>{currentSection.heading}</h1>
            <p className="studio-subtitle">{sectionDescription}</p>
          </div>
          <div className="studio-top-actions">
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href="/" aria-label="View portfolio" />}
            >
              View portfolio
            </Button>
            <a className="studio-mobile-signout" href={signOutPath}>
              Sign out
            </a>
          </div>
        </header>

        <div className="studio-savebar">
          <div className="studio-save-meta">
            <strong>
              {section === 'projects'
                ? project.titleEn.trim() || 'New project'
                : currentSection.heading}
            </strong>
            <output
              aria-live="polite"
              className={error ? 'studio-save-error' : ''}
            >
              {error ||
                message ||
                (section === 'projects' &&
                  (thumbnailBusy
                    ? 'Preparing thumbnail…'
                    : currentThumbnailUrlError
                      ? 'Check the image URL below.'
                      : projectInvalid
                        ? 'Add a video link and both titles.'
                        : project.published
                          ? 'Public when saved'
                          : 'Save as draft'))}
            </output>
          </div>
          <div className="studio-save-actions">
            {section === 'projects' && (
              <Button
                variant="outline"
                size="icon"
                className="studio-jump-list"
                aria-label="Back to project list"
                onClick={() =>
                  projectListRef.current?.scrollIntoView({ block: 'start' })
                }
              >
                <List />
              </Button>
            )}
            <Button
              ref={saveButtonRef}
              onClick={saveCurrentSection}
              disabled={saveDisabled}
              aria-keyshortcuts="Control+S Meta+S"
              title="Ctrl / ⌘ + S"
            >
              {saving ? <Loader2 className="spin" /> : <Save />} {saveLabel}
            </Button>
          </div>
        </div>

        {section === 'highlights' && content.featuredProjects && (
          <div className="admin-panel profile-editor">
            <div className="panel-title">
              <div>
                <h2>Featured projects</h2>
                <p>
                  Choose a published project for each card or leave it on
                  Automatic.
                </p>
              </div>
            </div>
            <div className="admin-form-grid">
              {featuredSlots.map(({ key, label }) => (
                <Field key={key} label={label}>
                  <NativeSelect
                    className="w-full [&_select]:h-[42px]"
                    value={featuredProjects[key]}
                    disabled={saving}
                    onChange={(event) =>
                      setFeaturedProjects({
                        ...featuredProjects,
                        [key]: event.target.value,
                      })
                    }
                  >
                    <NativeSelectOption value="">Automatic</NativeSelectOption>
                    {publishedProjects.map((item, index) => (
                      <NativeSelectOption
                        key={item.id}
                        value={item.id}
                        disabled={featuredSlots.some(
                          (slot) =>
                            slot.key !== key &&
                            featuredProjects[slot.key] === item.id,
                        )}
                      >
                        {index + 1}. {item.titleEn} · {item.category}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              ))}
            </div>
          </div>
        )}

        {section === 'projects' && (
          <div className="admin-project-layout">
            <div
              className="admin-panel project-list-panel"
              ref={projectListRef}
            >
              <div className="panel-title">
                <div>
                  <h2>Projects</h2>
                  <p>
                    {canReorder
                      ? `${content.projects.length} saved · Drag to reorder`
                      : `${visibleProjects.length} of ${content.projects.length} projects`}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    selectProject(blankProject(content.projects), true)
                  }
                >
                  <Plus /> New
                </Button>
              </div>
              <div className="studio-project-filters">
                <label htmlFor="studio-project-search">
                  <Search aria-hidden />
                  <Input
                    id="studio-project-search"
                    ref={projectSearchRef}
                    type="search"
                    placeholder="Find a project"
                    aria-label="Find a project"
                    aria-keyshortcuts="Control+K Meta+K"
                    title="Ctrl / ⌘ + K"
                    value={projectQuery}
                    onChange={(event) => setProjectQuery(event.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter by visibility"
                  value={projectVisibility}
                  onChange={(event) => setProjectVisibility(event.target.value)}
                >
                  <option value="all">All</option>
                  <option value="live">Live</option>
                  <option value="draft">Drafts</option>
                </select>
              </div>
              <div className="admin-project-list">
                {visibleProjects.length === 0 && (
                  <div className="admin-empty">
                    <Video />
                    <p>
                      {canReorder
                        ? 'No projects yet. Add your first video link.'
                        : 'No matches. Try another search or visibility filter.'}
                    </p>
                  </div>
                )}
                {visibleProjects.map((item) => (
                  <button
                    className={[
                      project.id === item.id ? 'selected' : '',
                      draggedProjectId === item.id ? 'dragging' : '',
                      projectDropTarget?.id === item.id
                        ? `drop-${projectDropTarget.edge}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    key={item.id}
                    type="button"
                    draggable={canReorder && !saving}
                    aria-keyshortcuts={
                      canReorder ? 'Alt+ArrowUp Alt+ArrowDown' : undefined
                    }
                    title={
                      canReorder
                        ? 'Drag to reorder · Alt + Arrow keys'
                        : undefined
                    }
                    onClick={() => selectProject(item)}
                    onDragStart={(event) => {
                      if (saving || !canReorder) {
                        event.preventDefault();
                        return;
                      }
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', item.id);
                      setDraggedProjectId(item.id);
                      setProjectDropTarget(null);
                    }}
                    onDragOver={(event) => {
                      if (
                        !canReorder ||
                        !draggedProjectId ||
                        draggedProjectId === item.id
                      )
                        return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = 'move';
                      const bounds =
                        event.currentTarget.getBoundingClientRect();
                      setProjectDropTarget({
                        id: item.id,
                        edge:
                          event.clientY < bounds.top + bounds.height / 2
                            ? 'before'
                            : 'after',
                      });
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (!canReorder) return;
                      const sourceId =
                        event.dataTransfer.getData('text/plain') ||
                        draggedProjectId;
                      const bounds =
                        event.currentTarget.getBoundingClientRect();
                      reorderProject(
                        sourceId,
                        item.id,
                        projectDropTarget?.id === item.id
                          ? projectDropTarget.edge
                          : event.clientY < bounds.top + bounds.height / 2
                            ? 'before'
                            : 'after',
                      );
                      setDraggedProjectId('');
                      setProjectDropTarget(null);
                    }}
                    onDragEnd={() => {
                      setDraggedProjectId('');
                      setProjectDropTarget(null);
                    }}
                    onKeyDown={(event) => {
                      if (
                        !event.altKey ||
                        !canReorder ||
                        saving ||
                        !['ArrowUp', 'ArrowDown'].includes(event.key)
                      )
                        return;
                      event.preventDefault();
                      moveProject(item.id, event.key === 'ArrowUp' ? -1 : 1);
                    }}
                  >
                    <span
                      className={`project-thumb platform-${item.platform}`}
                      style={
                        item.thumbnailUrl
                          ? { backgroundImage: `url(${item.thumbnailUrl})` }
                          : undefined
                      }
                    />
                    <span>
                      <strong>{item.titleEn}</strong>
                      <small>
                        {item.category} · {platformName(item.platform)}
                      </small>
                    </span>
                    <i className={item.published ? 'live' : ''}>
                      {item.published ? 'Live' : 'Draft'}
                    </i>
                    {canReorder && (
                      <GripVertical className="project-drag-grip" aria-hidden />
                    )}
                  </button>
                ))}
              </div>
              {!canReorder && (
                <button
                  type="button"
                  className="studio-clear-filters"
                  onClick={() => {
                    setProjectQuery('');
                    setProjectVisibility('all');
                  }}
                >
                  Clear filters to reorder
                </button>
              )}
            </div>

            <div className="admin-panel project-editor" ref={projectEditorRef}>
              <div className="panel-title">
                <div>
                  <h2>{project.id ? 'Edit project' : 'Add project'}</h2>
                  <p>
                    {project.id
                      ? project.titleEn
                      : 'Start with a public video link.'}
                  </p>
                </div>
                <div className="studio-editor-tools">
                  {parsedVideo && (
                    <span className="platform-pill">
                      {platformName(parsedVideo.platform)}
                    </span>
                  )}
                  {project.id && canReorder && (
                    <div className="studio-order-tools">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label="Move project up"
                        disabled={saving || activeProjectIndex <= 0}
                        onClick={() => moveProject(project.id, -1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        aria-label="Move project down"
                        disabled={
                          saving ||
                          activeProjectIndex === content.projects.length - 1
                        }
                        onClick={() => moveProject(project.id, 1)}
                      >
                        <ArrowDown />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              <div className="admin-form-grid">
                <Field
                  label="Video URL"
                  hint="YouTube, Vimeo, TikTok direct video or Instagram Reel/post."
                >
                  <Input
                    ref={videoUrlRef}
                    inputMode="url"
                    value={project.videoUrl}
                    onChange={(event) => updateProjectUrl(event.target.value)}
                    placeholder="https://youtube.com/watch?v=…"
                  />
                </Field>
                <Field label="Category">
                  <Select
                    value={project.category}
                    onValueChange={(value) =>
                      setProject({ ...project, category: value as Category })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        [
                          'Motion Graphics',
                          'AMV / MMV',
                          'Music Video',
                          'Other',
                        ] as Category[]
                      ).map((item) => (
                        <SelectItem value={item} key={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Title — English">
                  <Input
                    value={project.titleEn}
                    onChange={(event) =>
                      setProject({ ...project, titleEn: event.target.value })
                    }
                  />
                </Field>
                <Field label="Tiêu đề — Tiếng Việt">
                  <Input
                    value={project.titleVi}
                    onChange={(event) =>
                      setProject({ ...project, titleVi: event.target.value })
                    }
                  />
                </Field>
              </div>
              <div className="publish-row">
                <span>
                  <strong>Published</strong>
                  <small>Show this project on the public website.</small>
                </span>
                <Switch
                  aria-label="Publish this project"
                  checked={project.published}
                  onCheckedChange={(checked) =>
                    setProject({ ...project, published: checked })
                  }
                />
              </div>
              <details className="studio-project-detail">
                <summary>
                  Descriptions &amp; tags <ChevronDown aria-hidden />
                </summary>
                <div className="admin-form-grid">
                  <Field label="Description — English">
                    <Textarea
                      value={project.descriptionEn}
                      onChange={(event) =>
                        setProject({
                          ...project,
                          descriptionEn: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Mô tả — Tiếng Việt">
                    <Textarea
                      value={project.descriptionVi}
                      onChange={(event) =>
                        setProject({
                          ...project,
                          descriptionVi: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Tags — English" hint="Separate with commas.">
                    <Input
                      value={project.tagsEn}
                      onChange={(event) =>
                        setProject({ ...project, tagsEn: event.target.value })
                      }
                      placeholder="SaaS Motion, Typography"
                    />
                  </Field>
                  <Field label="Thẻ — Tiếng Việt">
                    <Input
                      value={project.tagsVi}
                      onChange={(event) =>
                        setProject({ ...project, tagsVi: event.target.value })
                      }
                    />
                  </Field>
                </div>
              </details>
              <details className="studio-project-detail">
                <summary>
                  <span className="studio-thumbnail-summary">
                    {project.thumbnailUrl && (
                      <span
                        className="studio-summary-cover"
                        aria-hidden
                        style={{
                          backgroundImage: `url(${project.thumbnailUrl})`,
                        }}
                      />
                    )}
                    <span>
                      Thumbnail
                      <small>
                        {thumbnailBusy
                          ? 'Preparing…'
                          : project.thumbnailUrl
                            ? hasCustomThumbnail
                              ? 'Image set'
                              : 'Provider image'
                            : 'Optional'}
                      </small>
                    </span>
                  </span>
                  <ChevronDown aria-hidden />
                </summary>
                <div className="admin-form-grid">
                  <div className="admin-field admin-thumbnail-field">
                    <span>Thumbnail</span>
                    <div className="thumbnail-manager">
                      <div
                        className="thumbnail-preview"
                        style={
                          project.thumbnailUrl
                            ? {
                                backgroundImage: `url(${project.thumbnailUrl})`,
                              }
                            : undefined
                        }
                      >
                        {!project.thumbnailUrl && thumbnailResolving && (
                          <span>
                            <Loader2 className="spin" /> Finding original
                            thumbnail…
                          </span>
                        )}
                        {!project.thumbnailUrl && !thumbnailResolving && (
                          <span>
                            <ImageIcon /> No thumbnail selected
                          </span>
                        )}
                      </div>
                      <div className="thumbnail-actions">
                        <Input
                          ref={thumbnailInputRef}
                          className="thumbnail-file-input"
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          aria-label="Upload thumbnail image"
                          onChange={(event) =>
                            void uploadThumbnail(event.target.files?.[0])
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          disabled={thumbnailUploading}
                          onClick={() => thumbnailInputRef.current?.click()}
                        >
                          {thumbnailUploading ? (
                            <Loader2 className="spin" />
                          ) : (
                            <Upload />
                          )}
                          {project.thumbnailUrl
                            ? 'Replace image'
                            : 'Upload image'}
                        </Button>
                        {hasCustomThumbnail && (
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={thumbnailUploading}
                            onClick={() =>
                              setProject({
                                ...project,
                                thumbnailUrl: automaticThumbnail,
                              })
                            }
                          >
                            <Trash2 /> Remove image
                          </Button>
                        )}
                        <small>JPG, JPEG, PNG or WebP · maximum 10 MB.</small>
                      </div>
                    </div>
                    <label className="thumbnail-url-option">
                      <span>Image URL (optional)</span>
                      <Input
                        value={project.thumbnailUrl}
                        aria-invalid={Boolean(currentThumbnailUrlError)}
                        onChange={(event) =>
                          setProject({
                            ...project,
                            thumbnailUrl: event.target.value,
                          })
                        }
                        placeholder="https://…/cover.jpg"
                      />
                      <small>
                        Optional fallback. Original provider covers are detected
                        automatically when available.
                      </small>
                      {currentThumbnailUrlError && (
                        <small className="admin-field-error">
                          {currentThumbnailUrlError}
                        </small>
                      )}
                    </label>
                  </div>
                </div>
              </details>
              {project.id && (
                <div className="editor-actions">
                  <Button
                    variant="destructive"
                    disabled={saving}
                    onClick={() => void removeProject(project.id)}
                  >
                    <Trash2 />{' '}
                    {deleteTarget === project.id ? 'Confirm delete' : 'Delete'}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'profile' && (
          <div className="admin-panel profile-editor">
            <div className="panel-title">
              <div>
                <h2>Identity, biography & contact</h2>
                <p>English is the default public language.</p>
              </div>
            </div>
            <div className="admin-form-grid">
              <Field label="Real name">
                <Input
                  value={settings.name}
                  onChange={(e) =>
                    setSettings({ ...settings, name: e.target.value })
                  }
                />
              </Field>
              <Field label="Stage name">
                <Input
                  value={settings.stageName}
                  onChange={(e) =>
                    setSettings({ ...settings, stageName: e.target.value })
                  }
                />
              </Field>
              <section
                className="profile-language-column"
                aria-labelledby="profile-language-en"
              >
                <h3 id="profile-language-en">English</h3>
                <Field label="Role — English">
                  <Input
                    value={settings.roleEn}
                    onChange={(e) =>
                      setSettings({ ...settings, roleEn: e.target.value })
                    }
                  />
                </Field>
                <Field label="Headline — English">
                  <Textarea
                    value={settings.headlineEn}
                    onChange={(e) =>
                      setSettings({ ...settings, headlineEn: e.target.value })
                    }
                  />
                </Field>
                <Field label="Biography — English">
                  <Textarea
                    className="min-h-32"
                    value={settings.bioEn}
                    onChange={(e) =>
                      setSettings({ ...settings, bioEn: e.target.value })
                    }
                  />
                </Field>
              </section>
              <section
                className="profile-language-column"
                aria-labelledby="profile-language-vi"
                lang="vi"
              >
                <h3 id="profile-language-vi">Tiếng Việt</h3>
                <Field label="Vai trò — Tiếng Việt">
                  <Input
                    value={settings.roleVi}
                    onChange={(e) =>
                      setSettings({ ...settings, roleVi: e.target.value })
                    }
                  />
                </Field>
                <Field label="Tiêu đề — Tiếng Việt">
                  <Textarea
                    value={settings.headlineVi}
                    onChange={(e) =>
                      setSettings({ ...settings, headlineVi: e.target.value })
                    }
                  />
                </Field>
                <Field label="Tiểu sử — Tiếng Việt">
                  <Textarea
                    className="min-h-32"
                    value={settings.bioVi}
                    onChange={(e) =>
                      setSettings({ ...settings, bioVi: e.target.value })
                    }
                  />
                </Field>
              </section>
              <Field label="Contact email">
                <Input
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                />
              </Field>
              <Field label="Contact phone — used by Zalo & WhatsApp">
                <Input
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                />
              </Field>
            </div>
          </div>
        )}

        {section === 'socials' && (
          <div className="admin-panel socials-editor">
            <div className="panel-title">
              <div>
                <h2>Social links</h2>
                <p>
                  Only enabled links with a valid URL appear on your portfolio.
                </p>
              </div>
              <Button size="sm" onClick={addSocial}>
                <Plus /> New
              </Button>
            </div>
            <datalist id="social-platform-suggestions">
              {socialPlatformSuggestions.map((platform) => (
                <option value={platform} key={platform}>
                  {platform}
                </option>
              ))}
            </datalist>
            <div className="social-settings-list">
              {socials.map((social, index) => (
                <div className="social-setting" key={social.id}>
                  <span className="social-setting-icon">
                    <SocialGlyph platform={social.platform} />
                  </span>
                  <Input
                    value={social.platform}
                    list="social-platform-suggestions"
                    aria-label={`${social.label || 'New social'} platform`}
                    onChange={(e) =>
                      updateSocial(social.id, {
                        platform: normalizeSocialPlatform(e.target.value),
                      })
                    }
                    placeholder="Platform"
                  />
                  <Input
                    value={social.label}
                    aria-label={`${social.platform || 'New social'} label`}
                    onChange={(e) =>
                      updateSocial(social.id, { label: e.target.value })
                    }
                    placeholder="Label"
                  />
                  <Input
                    value={social.url}
                    aria-label={`${social.platform || 'New social'} link`}
                    onChange={(e) =>
                      updateSocial(social.id, { url: e.target.value })
                    }
                    placeholder="https://…"
                  />
                  <div className="social-order">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => moveSocial(index, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Move down"
                      disabled={index === socials.length - 1}
                      onClick={() => moveSocial(index, 1)}
                    >
                      <ArrowDown />
                    </Button>
                  </div>
                  <Switch
                    checked={social.enabled}
                    onCheckedChange={(checked) =>
                      updateSocial(social.id, { enabled: checked })
                    }
                    aria-label={`Show ${social.label}`}
                  />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Remove ${social.label || 'social link'}`}
                    onClick={() => removeSocial(social.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
