const base = 'assets/images';

/** Single place that references image files. Replace files in src/assets/images or edit paths here. */
export const IMAGES = {
  hero: {
    main: `${base}/hero/saron-hero.svg`,
    community: `${base}/hero/saron-community.svg`
  },
  discover: {
    history: `${base}/discover/saron-history.svg`,
    heritage: `${base}/discover/saron-heritage.svg`,
    landscape: `${base}/discover/saron-landscape.svg`
  },
  development: {
    road: `${base}/development/road-project.svg`,
    water: `${base}/development/water-project.svg`,
    facility: `${base}/development/community-facility.svg`
  },
  announcements: {
    meeting: `${base}/announcements/community-meeting.svg`,
    event: `${base}/announcements/community-event.svg`
  },
  cases: {
    waterLeak: `${base}/cases/water-leak.svg`,
    pothole: `${base}/cases/pothole.svg`,
    dumping: `${base}/cases/illegal-dumping.svg`,
    streetlight: `${base}/cases/streetlight.svg`
  },
  placeholders: {
    image: `${base}/placeholders/image-placeholder.svg`,
    project: `${base}/placeholders/project-placeholder.svg`,
    community: `${base}/placeholders/community-placeholder.svg`
  }
};
