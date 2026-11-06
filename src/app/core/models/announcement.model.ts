export type AnnouncementCategory =
  | 'meeting'
  | 'service-interruption'
  | 'roads'
  | 'cleanup'
  | 'event'
  | 'development'
  | 'general';

export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  summary: string;
  body: string;
  publishedAt: string;
  /** Date only: yyyy-MM-dd */
  expiresAt?: string;
  imageUrl?: string;
  priority: AnnouncementPriority;
  published: boolean;
  isDemo: boolean;
}

export type AnnouncementInput = Pick<
  Announcement,
  'title' | 'category' | 'summary' | 'body' | 'priority' | 'expiresAt' | 'imageUrl'
>;
