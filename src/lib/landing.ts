/** Static content of the public landing page. */

interface LandingLink {
  label: string;
  href: string;
}

/**
 * Fill these in to show them in the footer; an empty list stays hidden.
 * E.g. { label: "Instagram", href: "https://instagram.com/…" } or
 * { label: "hello@…", href: "mailto:hello@…" }.
 */
export const CONTACT_LINKS: LandingLink[] = [];
export const SOCIAL_LINKS: LandingLink[] = [];

export interface FinalPaper {
  name: string;
  short: string;
  color: string;
  /** Number of topics in each chapter, as in the seeded syllabus. */
  chapters: number[];
  /** Made-up share of ticked topics for the hero picture. */
  sample: number;
}

export const FINAL_PAPERS: FinalPaper[] = [
  { name: "Financial Reporting", short: "Financial Reporting", color: "#4da3ff", sample: 0.72, chapters: [5, 5, 3, 3, 7, 8, 3, 2, 2, 5, 4, 5, 4, 5, 4, 3, 3] },
  { name: "Advanced Financial Management", short: "Advanced FM", color: "#8b7cf6", sample: 0.5, chapters: [4, 4, 6, 3, 4, 5, 5, 4, 5, 5, 4, 4, 5, 6, 4] },
  { name: "Advanced Auditing, Assurance & Professional Ethics", short: "Audit", color: "#f5b74e", sample: 0.38, chapters: [10, 9, 7, 10, 11, 7, 9, 9, 5, 6, 5, 8, 8, 8, 6, 8, 8, 7, 10] },
  { name: "Direct Tax Laws & International Taxation", short: "Direct Tax", color: "#34d399", sample: 0.56, chapters: [4, 3, 5, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 4, 3, 3, 3, 2] },
  { name: "Indirect Tax Laws", short: "Indirect Tax", color: "#f472b6", sample: 0.3, chapters: [4, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3, 2, 3, 3, 3, 2, 3, 3, 3, 2, 3, 3, 2, 3, 3, 3, 3, 3, 3, 2, 2, 3] },
  { name: "Integrated Business Solutions", short: "Integrated Business Solutions", color: "#fb923c", sample: 0.15, chapters: [4, 4, 4, 4, 4, 3, 3] },
];

export const topicCount = (paper: FinalPaper) => paper.chapters.reduce((sum, n) => sum + n, 0);
export const TOTAL_TOPICS = FINAL_PAPERS.reduce((sum, p) => sum + topicCount(p), 0);
export const TOTAL_CHAPTERS = FINAL_PAPERS.reduce((sum, p) => sum + p.chapters.length, 0);

/** Programs that are announced, but have no syllabus in the app yet. */
export const UPCOMING_PROGRAMS = [
  {
    name: "CA Intermediate",
    summary: "Six papers in two groups, between Foundation and Final.",
    papers: [
      "Advanced Accounting",
      "Corporate and Other Laws",
      "Taxation",
      "Cost and Management Accounting",
      "Auditing and Ethics",
      "Financial Management and Strategic Management",
    ],
  },
  {
    name: "CA Foundation",
    summary: "Four papers, the entry level of the course.",
    papers: ["Accounting", "Business Laws", "Quantitative Aptitude", "Business Economics"],
  },
];

/** A real chapter of Financial Reporting, for the topic ticking demo. */
export const DEMO_CHAPTER = {
  name: "Ind AS 115: Revenue from Contracts with Customers",
  marks: 8,
  topics: [
    "Five-step model of revenue recognition",
    "Identifying the contract and performance obligations",
    "Determining the transaction price",
    "Allocating the transaction price",
    "Recognition over time vs. at a point in time",
    "Contract costs and contract modifications",
    "Presentation and disclosure",
  ],
};

export const DEMO_PLAN = [
  { kind: "Study", topic: "Cost of acquisition and improvement", source: "Direct Tax, Capital Gains", time: "1h 15m", color: "#34d399" },
  { kind: "Study", topic: "Blocked credits", source: "Indirect Tax, Input Tax Credit", time: "1h", color: "#f472b6" },
  { kind: "Revise", topic: "Portfolio Management", source: "Advanced FM", time: "45m", color: "#8b7cf6" },
];

/** ICAI, CA Final Paper 5, September 2025, MCQ 3. */
export const DEMO_QUESTION = {
  text: "Ajay and Co. imported certain goods into India by land mode and vehicle importing the goods reached the land customs station on 12.01.2025 at 16:00 hrs. The timeline by which the person in charge of the vehicle should deliver the Import Report to proper officer will be:",
  options: [
    { label: "A", text: "at any time prior to arrival of the vehicle" },
    { label: "B", text: "by 12.01.2025 - 20:00 hrs." },
    { label: "C", text: "by 13.01.2025 - 04:00 hrs." },
    { label: "D", text: "by 13.01.2025 - 16:00 hrs." },
  ],
  answer: "C",
};

/**
 * The next CA Final attempt, from ICAI's announcement of 21 December 2026 (see
 * the backend's programs.data.ts). The section disappears after `lastDay`.
 */
export const ATTEMPT = {
  label: "May 2027",
  firstDay: "2027-05-03",
  lastDay: "2027-05-13",
  source: "https://resource.cdn.icai.org/95537exam-may27announ.pdf",
  steps: [
    { when: "3 March", what: "Exam forms open" },
    { when: "16 March", what: "Last date to apply", note: "19 March with a late fee" },
    { when: "20 to 22 March", what: "Correction window" },
    { when: "3, 5 and 7 May", what: "Group I papers", exam: true },
    { when: "9, 11 and 13 May", what: "Group II papers", exam: true },
  ],
};

export const FAQ = [
  {
    q: "Which programs can I use today?",
    a: "CA Final is open now, with all six papers. CA Intermediate and CA Foundation are on the way and will be added to the same account.",
  },
  {
    q: "What is free?",
    a: "Creating an account and the full Financial Reporting paper are free. The other CA Final papers are unlocked one by one, so you only pay for what you are preparing.",
  },
  {
    q: "Does Future CA replace my classes or study material?",
    a: "No. It works alongside them: it shows what the syllabus contains, what you have finished and what to study next.",
  },
  {
    q: "Which past papers are included?",
    a: "All six CA Final papers from the last five exams, May 2025 to November 2026. MCQ answers are included for the first four; the November 2026 papers are questions only for now.",
  },
];
