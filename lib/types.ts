export type Language = 'en' | 'vi';
export type Category =
  | 'Motion Graphics'
  | 'AMV / MMV'
  | 'Music Video'
  | 'Other';
export type VideoPlatform = 'youtube' | 'vimeo' | 'tiktok' | 'instagram' | 'threads' | 'x';

export type SiteSettings = {
  name: string;
  stageName: string;
  roleEn: string;
  roleVi: string;
  headlineEn: string;
  headlineVi: string;
  bioEn: string;
  bioVi: string;
  email: string;
  discord: string;
  phone: string;
  zaloPhone?: string;
};

export type Project = {
  id: string;
  titleEn: string;
  titleVi: string;
  descriptionEn: string;
  descriptionVi: string;
  tagsEn: string;
  tagsVi: string;
  category: Category;
  videoUrl: string;
  platform: VideoPlatform;
  thumbnailUrl: string;
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SocialLink = {
  id: string;
  platform: string;
  label: string;
  url: string;
  enabled: boolean;
  sortOrder: number;
};

export type FeaturedProjectSelection = {
  lead: string;
  left: string;
  right: string;
};

export type PortfolioContent = {
  settings: SiteSettings;
  projects: Project[];
  socials: SocialLink[];
  featuredProjects?: FeaturedProjectSelection;
};
