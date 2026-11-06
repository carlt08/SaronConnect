export type ProjectStatus =
  | 'proposed'
  | 'awaiting-approval'
  | 'awaiting-funding'
  | 'approved'
  | 'in-progress'
  | 'delayed'
  | 'completed';

export type ProjectCategory =
  | 'roads'
  | 'water'
  | 'community-facilities'
  | 'public-spaces'
  | 'lighting'
  | 'stormwater';

export interface ProjectMilestone {
  id: string;
  title: string;
  /** Date only: yyyy-MM-dd */
  targetDate: string;
  completed: boolean;
  completedDate?: string;
}

export interface ProjectUpdate {
  id: string;
  message: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  location: string;
  category: ProjectCategory;
  status: ProjectStatus;
  /** 0-100 */
  progress: number;
  startDate: string;
  expectedCompletion: string;
  updatedAt: string;
  imageUrl: string;
  milestones: ProjectMilestone[];
  updates: ProjectUpdate[];
  isDemo: boolean;
}

export type ProjectInput = Pick<
  Project,
  'title' | 'description' | 'location' | 'category' | 'status' | 'progress' | 'startDate' | 'expectedCompletion' | 'imageUrl'
>;
