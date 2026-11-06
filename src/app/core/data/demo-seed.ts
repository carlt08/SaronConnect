import { IMAGES } from '../config/images.config';
import { saronConfig } from '../config/saron.config';
import { CASE_STATUSES, labelOf } from '../config/labels.config';
import {
  Announcement,
  AppSettings,
  Case,
  CaseActivity,
  CaseCategory,
  CaseNote,
  CasePriority,
  CaseStatus,
  CaseUpdate,
  Councillor,
  Notification,
  Project,
  ProjectMilestone,
  Resident
} from '../models';
import { dateOnlyFromNow } from '../../shared/utilities/dates';
import { isOverdueFollowUp } from '../../shared/utilities/case-helpers';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const SYSTEM_AUTHOR = 'SaronConnect';
const COUNCILLOR_NAME = 'Cllr. Sample Councillor';
const ASSISTANT_NAME = 'Ward Office Assistant';

const isoFromNow = (daysBack: number, extraMinutesBack = 0): string =>
  new Date(Date.now() - daysBack * DAY - extraMinutesBack * MINUTE).toISOString();

const longDateFromNow = (offsetDays: number): string =>
  new Date(Date.now() + offsetDays * DAY).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

/* ------------------------------------------------------------------ */
/* Councillor and settings                                             */
/* ------------------------------------------------------------------ */

export function buildSeedCouncillor(): Councillor {
  return {
    id: 'councillor-demo',
    fullName: COUNCILLOR_NAME,
    title: 'Ward Councillor (demonstration profile)',
    role: 'councillor',
    ward: 'Ward number to be confirmed',
    email: 'ward.office@demo.saronconnect.local',
    phone: '021 000 0000 (demo)',
    officeAddress: 'Ward office address to be confirmed',
    officeHours: 'Office hours to be confirmed',
    notifications: { newCase: true, overdueFollowUp: true, weeklySummary: false }
  };
}

export function buildSeedSettings(): AppSettings {
  return {
    municipalReportingUrl: saronConfig.municipalReportingUrl,
    councillorAssistanceEnabled: saronConfig.councillorAssistanceEnabled
  };
}

/* ------------------------------------------------------------------ */
/* Cases                                                               */
/* ------------------------------------------------------------------ */

const RESIDENTS: Resident[] = [
  { fullName: 'Nadia Jacobs', phone: '071 555 0101', email: 'nadia.jacobs@example.com', preferredContact: 'whatsapp' },
  { fullName: 'Pieter van Wyk', phone: '071 555 0102', email: 'pieter.vanwyk@example.com', preferredContact: 'phone' },
  { fullName: 'Thabo Mokoena', phone: '071 555 0103', preferredContact: 'sms' },
  { fullName: 'Fatima Davids', phone: '071 555 0104', email: 'fatima.davids@example.com', preferredContact: 'email' },
  { fullName: 'Johan Botha', phone: '071 555 0105', preferredContact: 'phone' },
  { fullName: 'Lerato Dlamini', phone: '071 555 0106', email: 'lerato.dlamini@example.com', preferredContact: 'whatsapp' },
  { fullName: 'Chantelle Adams', phone: '071 555 0107', preferredContact: 'whatsapp' },
  { fullName: 'Samuel Arendse', phone: '071 555 0108', email: 'samuel.arendse@example.com', preferredContact: 'phone' },
  { fullName: 'Michelle Cloete', phone: '071 555 0109', email: 'michelle.cloete@example.com', preferredContact: 'email' },
  { fullName: 'Gideon Visagie', phone: '071 555 0110', preferredContact: 'phone' },
  { fullName: 'Elsie Fortuin', phone: '071 555 0111', preferredContact: 'sms' },
  { fullName: 'Riaan Louw', phone: '071 555 0112', email: 'riaan.louw@example.com', preferredContact: 'whatsapp' },
  { fullName: 'Zanele Khumalo', phone: '071 555 0113', preferredContact: 'whatsapp' },
  { fullName: 'Maria Abrahams', phone: '071 555 0114', preferredContact: 'phone' },
  { fullName: 'Dewald Smit', phone: '071 555 0115', email: 'dewald.smit@example.com', preferredContact: 'email' },
  { fullName: 'Yusuf Hendricks', phone: '071 555 0116', preferredContact: 'whatsapp' }
];

interface CaseSeed {
  category: CaseCategory;
  title: string;
  description: string;
  location: string;
  resident: number;
  status: CaseStatus;
  priority: CasePriority;
  daysAgo: number;
  assignedTo?: string;
  municipalReference?: string;
  followUpInDays?: number;
  photo?: string;
  notes?: string[];
}

const CASE_SEEDS: CaseSeed[] = [
  {
    category: 'water-sanitation', title: 'Burst water pipe on the pavement',
    description: 'A water pipe has burst next to the pavement and water has been running down the street for two days. The road surface is starting to wash away.',
    location: 'Kerk Street, near the corner shop (demo location)', resident: 0, status: 'in-progress', priority: 'high', daysAgo: 4,
    municipalReference: 'DEMO-SCF-48213', followUpInDays: 2, photo: IMAGES.cases.waterLeak,
    notes: ['Resident says the leak started on Monday morning. Neighbours confirm.', 'Called the municipal depot, they promised a team this week.']
  },
  {
    category: 'water-sanitation', title: 'Water leak at the street meter',
    description: 'The water meter in front of our house has been leaking for a week. The leak is on the municipal side of the meter.',
    location: 'Voortrekker Street (demo location)', resident: 1, status: 'awaiting-municipal-response', priority: 'medium', daysAgo: 12,
    municipalReference: 'DEMO-SCF-47990', followUpInDays: -2, assignedTo: 'Ward Office Assistant',
    notes: ['Municipal reference recorded. No feedback after 7 days, follow up by phone.']
  },
  {
    category: 'water-sanitation', title: 'Very low water pressure in the mornings',
    description: 'For the last three days we have almost no water pressure between 06:00 and 09:00. Several neighbours have the same problem.',
    location: 'Protea Avenue (demo location)', resident: 2, status: 'received', priority: 'medium', daysAgo: 1
  },
  {
    category: 'roads-potholes', title: 'Large pothole near the school crossing',
    description: 'A deep pothole has formed right where children cross the road to school. Cars swerve to avoid it which is dangerous.',
    location: 'School Street, school crossing (demo location)', resident: 3, status: 'acknowledged', priority: 'high', daysAgo: 6,
    followUpInDays: 1, photo: IMAGES.cases.pothole, notes: ['Safety concern near school. Prioritise for referral.']
  },
  {
    category: 'roads-potholes', title: 'Series of potholes along Main Road',
    description: 'There are at least five potholes on the stretch of Main Road between the garage and the bridge. Taxis and delivery trucks slow down and damage their vehicles.',
    location: 'Main Road, between garage and bridge (demo location)', resident: 4, status: 'referred', priority: 'medium', daysAgo: 15,
    followUpInDays: -4, photo: IMAGES.cases.pothole, notes: ['Referred to municipality, awaiting a reference number.']
  },
  {
    category: 'roads-potholes', title: 'Road surface collapsing after the rain',
    description: 'After last week\u2019s rain a section of the road edge has caved in. It is getting bigger every day.',
    location: 'Hoof Street (demo location)', resident: 5, status: 'awaiting-review', priority: 'high', daysAgo: 2
  },
  {
    category: 'waste-dumping', title: 'Illegal dumping on the open lot',
    description: 'Builders\u2019 rubble and old furniture have been dumped on the open lot. It attracts rats and is growing every week.',
    location: 'Open lot next to Church Street (demo location)', resident: 6, status: 'in-progress', priority: 'medium', daysAgo: 9,
    municipalReference: 'DEMO-SCF-48102', followUpInDays: 5, photo: IMAGES.cases.dumping,
    notes: ['Ward committee will organise a clean-up if the municipality cannot remove it soon.']
  },
  {
    category: 'waste-dumping', title: 'Refuse not collected for two weeks',
    description: 'Our street\u2019s refuse bags were not collected for the last two collection days. The bags have been torn open by dogs.',
    location: 'Lelie Street (demo location)', resident: 7, status: 'municipal-ref-recorded', priority: 'medium', daysAgo: 8,
    municipalReference: 'DEMO-SCF-48155', followUpInDays: 3
  },
  {
    category: 'waste-dumping', title: 'Garden refuse dumped near the river path',
    description: 'Piles of garden refuse have been dumped next to the walking path along the river.',
    location: 'River walking path (demo location)', resident: 8, status: 'resolved', priority: 'low', daysAgo: 25, photo: IMAGES.cases.dumping
  },
  {
    category: 'streetlights', title: 'Streetlight out on a dark corner',
    description: 'The streetlight at the corner has been out for a week. Residents feel unsafe walking home at night.',
    location: 'Corner of Akker and Kerk Street (demo location)', resident: 9, status: 'awaiting-review', priority: 'high', daysAgo: 3,
    photo: IMAGES.cases.streetlight
  },
  {
    category: 'streetlights', title: 'Flickering streetlights near the sports field',
    description: 'Three streetlights next to the sports field flicker all night and switch off completely at times.',
    location: 'Sports field road (demo location)', resident: 10, status: 'referred', priority: 'medium', daysAgo: 11,
    followUpInDays: -1, photo: IMAGES.cases.streetlight
  },
  {
    category: 'streetlights', title: 'Leaning streetlight pole',
    description: 'A streetlight pole is leaning towards the road after a vehicle hit it.',
    location: 'Main Road entrance (demo location)', resident: 11, status: 'resolved', priority: 'high', daysAgo: 30,
    municipalReference: 'DEMO-SCF-47012', photo: IMAGES.cases.streetlight
  },
  {
    category: 'stormwater-drainage', title: 'Blocked stormwater drain floods the road',
    description: 'The stormwater drain is blocked with leaves and plastic. When it rains the road floods and water enters yards.',
    location: 'Akker Street (demo location)', resident: 12, status: 'in-progress', priority: 'high', daysAgo: 7,
    municipalReference: 'DEMO-SCF-48090', followUpInDays: 1,
    notes: ['Rain forecast this week. Escalate if not cleared by Thursday.']
  },
  {
    category: 'stormwater-drainage', title: 'Drain overflowing after light rain',
    description: 'The drain outside our gate overflows even after light rain.',
    location: 'Hibiscus Street (demo location)', resident: 13, status: 'received', priority: 'low', daysAgo: 0
  },
  {
    category: 'infrastructure', title: 'Damaged pedestrian walkway slab',
    description: 'A concrete slab on the walkway has cracked and lifted. Elderly residents have tripped over it.',
    location: 'Walkway next to the community hall (demo location)', resident: 14, status: 'acknowledged', priority: 'medium', daysAgo: 10,
    followUpInDays: 4
  },
  {
    category: 'infrastructure', title: 'Broken playground equipment',
    description: 'The swing set and a slide at the playground are broken and have sharp edges.',
    location: 'Community playground (demo location)', resident: 15, status: 'awaiting-municipal-response', priority: 'medium', daysAgo: 18,
    municipalReference: 'DEMO-SCF-47805', followUpInDays: 0
  },
  {
    category: 'public-spaces', title: 'Overgrown grass at the community park',
    description: 'The grass at the community park is very long and the paths are overgrown.',
    location: 'Community park (demo location)', resident: 0, status: 'closed', priority: 'low', daysAgo: 40
  },
  {
    category: 'electricity', title: 'Repeated short power outages in one street',
    description: 'We have had five short power outages in the last two weeks, always around the same time in the evening.',
    location: 'Rose Street (demo location)', resident: 3, status: 'in-progress', priority: 'medium', daysAgo: 13,
    municipalReference: 'DEMO-SCF-47921', followUpInDays: 6
  },
  {
    category: 'roads-potholes', title: 'Pothole repaired but road marking missing',
    description: 'The pothole was repaired but the road marking at the stop street was never repainted.',
    location: 'Stop street at School Street (demo location)', resident: 5, status: 'closed', priority: 'low', daysAgo: 75
  },
  {
    category: 'water-sanitation', title: 'Sewer smell from a manhole',
    description: 'A strong sewer smell comes from the manhole cover in front of our house.',
    location: 'Jakaranda Street (demo location)', resident: 9, status: 'resolved', priority: 'medium', daysAgo: 110,
    municipalReference: 'DEMO-SCF-45120'
  }
];

const PATH_STATUSES: CaseStatus[] = CASE_STATUSES.map((s) => s.value);

function statusPath(seed: CaseSeed): CaseStatus[] {
  const hasRef = !!seed.municipalReference;
  const upTo = PATH_STATUSES.slice(0, PATH_STATUSES.indexOf(seed.status) + 1);
  return upTo.filter((status) => {
    switch (status) {
      case 'awaiting-review':
      case 'awaiting-municipal-response':
        return status === seed.status;
      case 'referred':
        return hasRef || seed.status === 'referred';
      case 'municipal-ref-recorded':
        return hasRef;
      default:
        return true;
    }
  });
}

function publicMessage(status: CaseStatus, seed: CaseSeed): string {
  if (status === 'municipal-ref-recorded' && seed.municipalReference) {
    return `A municipal reference number has been recorded: ${seed.municipalReference}.`;
  }
  return CASE_STATUSES.find((s) => s.value === status)?.publicMessage ?? '';
}

function buildCase(seed: CaseSeed, index: number): Case {
  const number = 1001 + index;
  const reference = `SC-${new Date().getFullYear()}-${number}`;
  const nowMs = Date.now();
  const submittedMs = nowMs - seed.daysAgo * DAY - ((index * 137) % 500 + 40) * MINUTE;
  const path = statusPath(seed);
  const span = Math.max(0, (nowMs - 90 * MINUTE - submittedMs) * 0.8);

  const updates: CaseUpdate[] = path.map((status, i) => ({
    id: `upd-${number}-${i}`,
    status,
    message: publicMessage(status, seed),
    author: status === 'received' ? SYSTEM_AUTHOR : COUNCILLOR_NAME,
    createdAt: new Date(submittedMs + 2 * MINUTE + (span * i) / Math.max(1, path.length - 1)).toISOString()
  }));

  const notes: CaseNote[] = (seed.notes ?? []).map((text, i) => ({
    id: `note-${number}-${i}`,
    text,
    author: i % 2 === 0 ? ASSISTANT_NAME : COUNCILLOR_NAME,
    createdAt: new Date(submittedMs + (i + 1) * 3 * 60 * MINUTE + 30 * MINUTE).toISOString()
  }));

  const activity: CaseActivity[] = [
    { id: `act-${number}-c`, type: 'created', text: 'Request submitted by resident via SaronConnect', actor: RESIDENTS[seed.resident].fullName, createdAt: new Date(submittedMs).toISOString() },
    ...updates.slice(1).map<CaseActivity>((u, i) => ({
      id: `act-${number}-s${i}`,
      type: 'status',
      text: `Status changed to ${labelOf(CASE_STATUSES, u.status)}`,
      actor: COUNCILLOR_NAME,
      createdAt: u.createdAt
    })),
    ...notes.map<CaseActivity>((n) => ({ id: `act-${n.id}`, type: 'note', text: 'Internal note added', actor: n.author, createdAt: n.createdAt }))
  ];
  if (seed.municipalReference) {
    const refUpdate = updates.find((u) => u.status === 'municipal-ref-recorded') ?? updates[updates.length - 1];
    activity.push({ id: `act-${number}-ref`, type: 'reference', text: `Municipal reference recorded: ${seed.municipalReference}`, actor: COUNCILLOR_NAME, createdAt: refUpdate.createdAt });
  }
  activity.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const last = updates[updates.length - 1];
  const resolvedUpdate = updates.find((u) => u.status === 'resolved');
  const submittedAt = new Date(submittedMs).toISOString();

  return {
    id: `case-${number}`,
    reference,
    category: seed.category,
    title: seed.title,
    description: seed.description,
    location: seed.location,
    resident: RESIDENTS[seed.resident],
    attachments: seed.photo
      ? [{ id: `att-${number}`, fileName: 'photo-demo.svg', mimeType: 'image/svg+xml', sizeBytes: 18_400, url: seed.photo }]
      : [],
    status: seed.status,
    priority: seed.priority,
    assignedTo: seed.assignedTo ?? saronConfig.assignees[0],
    municipalReference: seed.municipalReference,
    followUpDate: seed.followUpInDays === undefined ? undefined : dateOnlyFromNow(seed.followUpInDays),
    submittedAt,
    updatedAt: last.createdAt,
    resolvedAt: resolvedUpdate?.createdAt,
    consentGivenAt: submittedAt,
    notes,
    updates,
    activity,
    isDemo: true
  };
}

export function buildSeedCases(): Case[] {
  return CASE_SEEDS.map(buildCase);
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

const milestone = (id: string, title: string, offsetDays: number, completed: boolean): ProjectMilestone => ({
  id,
  title,
  targetDate: dateOnlyFromNow(offsetDays),
  completed,
  completedDate: completed ? dateOnlyFromNow(offsetDays) : undefined
});

export function buildSeedProjects(): Project[] {
  return [
    {
      id: 'proj-1', title: 'Main access road pothole rehabilitation', category: 'roads', status: 'in-progress', progress: 55,
      description: 'Demonstration project: repair and resurfacing of the worst-affected sections of the main access roads, starting with the school crossing and the bridge approach.',
      location: 'Main access roads, Saron (demo location)', startDate: dateOnlyFromNow(-60), expectedCompletion: dateOnlyFromNow(45),
      updatedAt: isoFromNow(3), imageUrl: IMAGES.development.road, isDemo: true,
      milestones: [
        milestone('m1', 'Road condition survey and prioritisation', -55, true),
        milestone('m2', 'Materials and contractor appointed', -30, true),
        milestone('m3', 'Section A resurfacing', -5, true),
        milestone('m4', 'Section B resurfacing', 15, false),
        milestone('m5', 'Final inspection and handover', 45, false)
      ],
      updates: [
        { id: 'pu-1a', message: 'Section A has been completed. Traffic accommodation was in place during the work.', createdAt: isoFromNow(3) },
        { id: 'pu-1b', message: 'Contractor appointed and site establishment completed.', createdAt: isoFromNow(30) }
      ]
    },
    {
      id: 'proj-2', title: 'Community hall improvements', category: 'community-facilities', status: 'awaiting-funding', progress: 10,
      description: 'Demonstration project: roof repairs, accessible entrance and a refurbished kitchen for the community hall so it can host more community activities.',
      location: 'Community hall, Saron (demo location)', startDate: dateOnlyFromNow(60), expectedCompletion: dateOnlyFromNow(300),
      updatedAt: isoFromNow(12), imageUrl: IMAGES.development.facility, isDemo: true,
      milestones: [
        milestone('m1', 'Condition assessment of the hall', -20, true),
        milestone('m2', 'Cost estimate prepared', 20, false),
        milestone('m3', 'Funding confirmed', 90, false),
        milestone('m4', 'Construction begins', 150, false),
        milestone('m5', 'Re-opening of the hall', 300, false)
      ],
      updates: [{ id: 'pu-2a', message: 'Assessment completed. Waiting for funding options to be confirmed.', createdAt: isoFromNow(12) }]
    },
    {
      id: 'proj-3', title: 'Park and public space maintenance programme', category: 'public-spaces', status: 'approved', progress: 5,
      description: 'Demonstration project: regular grass cutting, path repairs and bin replacement at the community park and public open spaces.',
      location: 'Community park and open spaces (demo location)', startDate: dateOnlyFromNow(14), expectedCompletion: dateOnlyFromNow(120),
      updatedAt: isoFromNow(5), imageUrl: IMAGES.discover.landscape, isDemo: true,
      milestones: [
        milestone('m1', 'Maintenance schedule agreed', -5, true),
        milestone('m2', 'First clean-up and grass cutting', 14, false),
        milestone('m3', 'Path repairs', 50, false),
        milestone('m4', 'New bins and benches installed', 100, false)
      ],
      updates: [{ id: 'pu-3a', message: 'Maintenance schedule agreed. Work begins in two weeks.', createdAt: isoFromNow(5) }]
    },
    {
      id: 'proj-4', title: 'Water pipe replacement programme', category: 'water', status: 'delayed', progress: 40,
      description: 'Demonstration project: replacing old water pipes in selected streets to reduce leaks and low water pressure.',
      location: 'Selected streets, Saron (demo location)', startDate: dateOnlyFromNow(-120), expectedCompletion: dateOnlyFromNow(30),
      updatedAt: isoFromNow(6), imageUrl: IMAGES.development.water, isDemo: true,
      milestones: [
        milestone('m1', 'Pipe survey and design', -110, true),
        milestone('m2', 'Phase 1 pipe replacement', -45, true),
        milestone('m3', 'Phase 2 pipe replacement', -5, false),
        milestone('m4', 'Pressure testing and reinstatement', 30, false)
      ],
      updates: [
        { id: 'pu-4a', message: 'Phase 2 is delayed while waiting for pipe deliveries. A new date will be shared.', createdAt: isoFromNow(6) },
        { id: 'pu-4b', message: 'Phase 1 completed and tested.', createdAt: isoFromNow(40) }
      ]
    },
    {
      id: 'proj-5', title: 'Streetlight maintenance programme', category: 'lighting', status: 'completed', progress: 100,
      description: 'Demonstration project: repair and replacement of faulty streetlights on the main roads and around the sports field.',
      location: 'Main roads and sports field (demo location)', startDate: dateOnlyFromNow(-150), expectedCompletion: dateOnlyFromNow(-20),
      updatedAt: isoFromNow(18), imageUrl: IMAGES.cases.streetlight, isDemo: true,
      milestones: [
        milestone('m1', 'Audit of faulty lights', -140, true),
        milestone('m2', 'Parts ordered', -110, true),
        milestone('m3', 'Repairs completed', -30, true),
        milestone('m4', 'Final night inspection', -20, true)
      ],
      updates: [{ id: 'pu-5a', message: 'All repairs completed and checked during a night inspection.', createdAt: isoFromNow(18) }]
    },
    {
      id: 'proj-6', title: 'Stormwater drain clearing and upgrade', category: 'stormwater', status: 'proposed', progress: 0,
      description: 'Demonstration project: clearing blocked stormwater drains before the winter rains and identifying drains that need to be upgraded.',
      location: 'Low-lying streets (demo location)', startDate: dateOnlyFromNow(90), expectedCompletion: dateOnlyFromNow(200),
      updatedAt: isoFromNow(9), imageUrl: IMAGES.placeholders.project, isDemo: true,
      milestones: [
        milestone('m1', 'Community input on flood hotspots', 30, false),
        milestone('m2', 'Proposal submitted', 60, false),
        milestone('m3', 'Clearing of priority drains', 120, false)
      ],
      updates: []
    },
    {
      id: 'proj-7', title: 'Sports field upgrade', category: 'community-facilities', status: 'awaiting-approval', progress: 0,
      description: 'Demonstration project: new fencing, lighting and changing facilities for the local sports field.',
      location: 'Sports field (demo location)', startDate: dateOnlyFromNow(120), expectedCompletion: dateOnlyFromNow(360),
      updatedAt: isoFromNow(15), imageUrl: IMAGES.hero.community, isDemo: true,
      milestones: [
        milestone('m1', 'Concept plan', 10, false),
        milestone('m2', 'Approval submitted', 45, false),
        milestone('m3', 'Tender process', 100, false)
      ],
      updates: [{ id: 'pu-7a', message: 'Concept plan is being drafted with input from local clubs.', createdAt: isoFromNow(15) }]
    }
  ];
}

/* ------------------------------------------------------------------ */
/* Announcements                                                       */
/* ------------------------------------------------------------------ */

export function buildSeedAnnouncements(): Announcement[] {
  return [
    {
      id: 'ann-1', title: 'Ward community meeting', category: 'meeting', priority: 'important', published: true, isDemo: true,
      summary: 'Residents are invited to the next ward meeting to discuss service delivery and local projects.',
      body: `Residents are invited to attend the ward community meeting on ${longDateFromNow(8)}.\n\nTopics include progress on road repairs, water infrastructure, the community hall and how residents can use SaronConnect to follow up on local issues.\n\nVenue and time: to be confirmed (demonstration notice).\n\nEveryone is welcome. Please bring questions and ideas.`,
      publishedAt: isoFromNow(2), expiresAt: dateOnlyFromNow(8), imageUrl: IMAGES.announcements.meeting
    },
    {
      id: 'ann-2', title: 'Planned water service interruption', category: 'service-interruption', priority: 'urgent', published: true, isDemo: true,
      summary: 'Water supply to some streets will be interrupted for pipe repairs. Please store water in advance.',
      body: `Water supply to some streets will be interrupted on ${longDateFromNow(3)} while pipe repairs are carried out.\n\nAffected streets: to be confirmed (demonstration notice).\n\nPlease store enough water for drinking and cooking. Water should return later in the day. If you are still without water the next morning, please report it.`,
      publishedAt: isoFromNow(1), expiresAt: dateOnlyFromNow(4)
    },
    {
      id: 'ann-3', title: 'Road maintenance on the main access road', category: 'roads', priority: 'important', published: true, isDemo: true,
      summary: 'Resurfacing work continues. Expect delays and follow the traffic signs.',
      body: 'Resurfacing work on the main access road continues over the next two weeks. Expect short delays during working hours and follow the signs of the traffic controllers.\n\nPlease drive slowly through the work zone and avoid parking on the road edge.',
      publishedAt: isoFromNow(4), expiresAt: dateOnlyFromNow(14)
    },
    {
      id: 'ann-4', title: 'Community clean-up day', category: 'cleanup', priority: 'normal', published: true, isDemo: true,
      summary: 'Join your neighbours to clean up the park and the open lot. Gloves and bags provided.',
      body: `Join your neighbours for a community clean-up on ${longDateFromNow(12)}.\n\nWe will clean the community park and the open lot. Gloves and bags will be provided. Bring a hat, water and a friend.\n\nMeeting point: to be confirmed (demonstration notice).`,
      publishedAt: isoFromNow(5), expiresAt: dateOnlyFromNow(12), imageUrl: IMAGES.announcements.event
    },
    {
      id: 'ann-5', title: 'Heritage and family day', category: 'event', priority: 'normal', published: true, isDemo: true,
      summary: 'A relaxed day celebrating Saron\u2019s heritage with local food, stories and music.',
      body: `A demonstration event listing: a family-friendly day celebrating the heritage of Saron with storytelling, local food stalls and music.\n\nDate: ${longDateFromNow(25)}\nVenue: to be confirmed.\n\nLocal groups who would like to take part can contact the ward office.`,
      publishedAt: isoFromNow(7), expiresAt: dateOnlyFromNow(25), imageUrl: IMAGES.announcements.event
    },
    {
      id: 'ann-6', title: 'Development update: pothole rehabilitation', category: 'development', priority: 'normal', published: true, isDemo: true,
      summary: 'Section A of the demonstration pothole programme is complete. Section B is next.',
      body: 'This is a demonstration development update. Section A of the pothole rehabilitation programme has been completed. Section B is scheduled to start soon.\n\nFollow the Development page for milestones and progress.',
      publishedAt: isoFromNow(3), imageUrl: IMAGES.development.road
    },
    {
      id: 'ann-7', title: 'Winter clothing drive', category: 'event', priority: 'normal', published: true, isDemo: true,
      summary: 'This drive has ended. Thank you to everyone who donated.',
      body: 'A demonstration example of an expired notice. It no longer appears on the public noticeboard but remains in the councillor\u2019s announcement list.',
      publishedAt: isoFromNow(20), expiresAt: dateOnlyFromNow(-5)
    },
    {
      id: 'ann-8', title: 'Ward committee nominations (draft)', category: 'general', priority: 'normal', published: false, isDemo: true,
      summary: 'Draft notice: nominations for the ward committee open soon.',
      body: 'This is an unpublished draft. Publish it from the announcements page to make it visible to residents.',
      publishedAt: isoFromNow(0, 30)
    }
  ];
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export function buildSeedNotifications(cases: Case[]): Notification[] {
  const items: Notification[] = [
    {
      id: 'notif-welcome', type: 'system', title: 'Welcome to the SaronConnect demo',
      message: 'All records are demonstration data stored in this browser. Use Settings to reset.',
      createdAt: isoFromNow(0, 5), read: false
    }
  ];
  cases
    .filter((c) => c.status === 'received')
    .forEach((c) =>
      items.push({
        id: `notif-new-${c.id}`, type: 'new-case', title: 'New request received',
        message: `${c.reference}: ${c.title}`, createdAt: c.submittedAt, read: false, link: `/admin/cases/${c.id}`
      })
    );
  cases
    .filter((c) => isOverdueFollowUp(c))
    .forEach((c) =>
      items.push({
        id: `notif-fu-${c.id}`, type: 'follow-up', title: 'Follow-up overdue',
        message: `${c.reference}: ${c.title}`, createdAt: isoFromNow(0, 60), read: false, link: `/admin/cases/${c.id}`
      })
    );
  items.push({
    id: 'notif-project', type: 'project', title: 'Project update due',
    message: 'The water pipe replacement programme is marked as delayed. Consider posting a public update.',
    createdAt: isoFromNow(1), read: true, link: '/admin/projects/proj-4'
  });
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
