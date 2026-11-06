import { IMAGES } from '../config/images.config';

export interface TimelineEntry {
  year: string;
  title: string;
  text: string;
}

/** Facts supplied for SaronConnect. Do not add dates or claims that are not sourced. */
export const HISTORY_TIMELINE: TimelineEntry[] = [
  {
    year: '1848',
    title: 'A mission station is established',
    text: 'Johannes Heinrich Kulpmann of the Rhenish Mission Society acquired the farm Leeuwenklip to establish a mission station serving freed slaves and indigenous inhabitants.'
  },
  {
    year: '1848',
    title: 'The settlement is named Saron',
    text: 'The settlement became known as Saron, a name of biblical origin meaning \u201cflats\u201d or \u201cplain\u201d.'
  },
  {
    year: '1852',
    title: 'The Rhenish Mission Church takes control',
    text: 'The Rhenish Mission Church took control of the mission and established a church. Existing farm buildings were incorporated into the mission complex: the farmhouse became the parsonage and the wine cellar was used as a school.'
  },
  {
    year: '1877',
    title: 'A new school building',
    text: 'The wine cellar served as the school until a new school building was erected in 1877.'
  },
  {
    year: 'Mission years',
    title: 'Work, learning and craft',
    text: 'The mission supported agricultural and pastoral activities, education, health services, craft production and artisan skills.'
  },
  {
    year: '1929',
    title: 'Saron is proclaimed a town',
    text: 'Saron was officially proclaimed a town on 19 December 1929.'
  }
];

export interface DirectoryEntry {
  name: string;
  detail: string;
  placeholder: boolean;
}

export interface DirectorySection {
  id: string;
  title: string;
  icon: string;
  intro: string;
  entries: DirectoryEntry[];
}

const TBA = 'Details to be added by the community.';

/** Placeholders only. Replace with verified local information. */
export const DISCOVER_DIRECTORY: DirectorySection[] = [
  {
    id: 'heritage',
    title: 'Heritage and landmarks',
    icon: 'landmark',
    intro: 'Saron\u2019s mission station origins shaped the town. Landmark details below will be confirmed with local custodians.',
    entries: [
      { name: 'Mission church', detail: 'The Rhenish Mission Church established a church in 1852. Current building details to be confirmed.', placeholder: true },
      { name: 'Parsonage', detail: 'The former farmhouse became the parsonage. Current status to be confirmed.', placeholder: true },
      { name: '[Landmark name]', detail: TBA, placeholder: true }
    ]
  },
  {
    id: 'schools',
    title: 'Schools and educational facilities',
    icon: 'book-open',
    intro: 'Education has been part of Saron since the mission years. Local schools will be listed here.',
    entries: [
      { name: '[School name]', detail: TBA, placeholder: true },
      { name: '[School name]', detail: TBA, placeholder: true },
      { name: '[Early childhood development centre]', detail: TBA, placeholder: true }
    ]
  },
  {
    id: 'churches',
    title: 'Churches and community organisations',
    icon: 'heart',
    intro: 'Faith communities and local organisations are the backbone of Saron life.',
    entries: [
      { name: '[Church or congregation]', detail: TBA, placeholder: true },
      { name: '[Community organisation]', detail: TBA, placeholder: true },
      { name: '[Ward committee / civic group]', detail: TBA, placeholder: true }
    ]
  },
  {
    id: 'facilities',
    title: 'Local facilities',
    icon: 'building',
    intro: 'Halls, sports fields, clinics and public spaces that residents use every day.',
    entries: [
      { name: 'Community hall', detail: 'See the demonstration development project for hall improvements.', placeholder: true },
      { name: '[Sports field]', detail: TBA, placeholder: true },
      { name: '[Clinic or health facility]', detail: TBA, placeholder: true }
    ]
  },
  {
    id: 'businesses',
    title: 'Local businesses',
    icon: 'shopping-bag',
    intro: 'Support local. Businesses will be listed here with the owner\u2019s permission.',
    entries: [
      { name: '[Business name]', detail: TBA, placeholder: true },
      { name: '[Business name]', detail: TBA, placeholder: true },
      { name: '[Business name]', detail: TBA, placeholder: true }
    ]
  },
  {
    id: 'activities',
    title: 'Community activities',
    icon: 'users',
    intro: 'Events, clubs and regular activities. Check News & Notices for what is coming up.',
    entries: [
      { name: 'Community clean-ups', detail: 'See News & Notices for the next date.', placeholder: false },
      { name: '[Sports club]', detail: TBA, placeholder: true },
      { name: '[Cultural or heritage group]', detail: TBA, placeholder: true }
    ]
  }
];

export const DISCOVER_GALLERY = [
  { src: IMAGES.discover.history, alt: 'Placeholder illustration of a historic mission church' },
  { src: IMAGES.discover.heritage, alt: 'Placeholder illustration of a heritage building' },
  { src: IMAGES.discover.landscape, alt: 'Placeholder illustration of the Saron landscape' }
];
