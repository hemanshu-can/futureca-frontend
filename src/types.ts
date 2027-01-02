export type Role = "user" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt?: string;
}

/** One sitting of a program's exams; dates are YYYY-MM-DD. */
export interface ExamAttempt {
  label: string;
  startDate: string;
  endDate: string;
  groups: { name: string; dates: string[] }[];
}

/** A CA course, such as CA Finals. */
export interface Program {
  id: string;
  name: string;
  description: string;
  level: "foundation" | "intermediate" | "final";
  isDefault: boolean;
  attempts: ExamAttempt[];
  /** The attempt that is next or under way; null when none is announced. */
  nextAttempt: ExamAttempt | null;
  subjects: { id: string; group: string }[];
  /** Further facts, free in shape. */
  metadata: Record<string, unknown>;
}

/** Subject metadata (returned by the list endpoint — never includes syllabus). */
export interface SubjectMeta {
  id: string;
  name: string;
  short: string;
  paper?: string;
  exam?: string;
  totalMarks: number;
  color: string;
  desc: string;
  price: number;
  isFree: boolean;
  owned: boolean;
}

/** A tickable topic; `id` is unique within its chapter and stable. */
export interface SubTopic {
  id: string;
  name: string;
}

export interface Chapter {
  id: string;
  name: string;
  marks: number;
  tagline: string;
  description: string;
  subChapters: SubTopic[];
}

export interface SubjectModule {
  id: string;
  name: string;
  subtitle: string;
  chapters: Chapter[];
}

/** Full subject (only returned when the caller owns / is entitled to it). */
export interface SubjectDetail extends SubjectMeta {
  modules: SubjectModule[];
  questionPapers: QuestionPaper[];
  progress: { mastered: MasteredEntry[] };
}

/** A ticked-off topic. `key` is `moduleId::chapterId::topicId`. */
export interface MasteredEntry {
  key: string;
  completedAt: string;
}

export interface ProgressCounts {
  done: number;
  total: number;
  pct: number;
}

export interface SubjectProgressSummary extends ProgressCounts {
  subjectId: string;
  modules: number;
  chapters: number;
  topics: number;
}

export interface ProgressSummary {
  subjects: SubjectProgressSummary[];
  overall: ProgressCounts;
}

/** Response to a progress update: the subject's state after the change. */
export interface SubjectProgressUpdate extends ProgressCounts {
  subjectId: string;
  mastered: MasteredEntry[];
}

export interface PlannerTask {
  kind: "study" | "revise";
  subjectId: string;
  subject: string;
  chapter: string;
  /** Progress key of the topic; null for chapter revision, which cannot be ticked. */
  topicKey: string | null;
  topic: string | null;
  minutes: number;
  done: boolean;
  /** Why it was picked, e.g. "about 8 marks · 30% done". */
  reason: string;
}

export interface PlannerDay {
  /** YYYY-MM-DD */
  date: string;
  tasks: PlannerTask[];
}

/** Answers of the study plan form. */
export interface PlannerPreferences {
  /** YYYY-MM-DD; left out when saving, as it comes from the program. */
  examDate?: string;
  weekdayMinutes: number;
  weekendMinutes: number;
  subjects: string[];
  weakSubjects: string[];
  /** 0 = Sunday. */
  daysOff: number[];
}

/** What the study plan form offers, and the answers saved so far. */
export interface PlannerSetup {
  subjects: { id: string; name: string }[];
  preferences: PlannerPreferences | null;
}

/** The next question to answer before a first plan is built. */
export interface PlannerQuestion {
  id: keyof PlannerPreferences;
  text: string;
  /** Subjects to choose from, for the questions about subjects. */
  subjects: { id: string; name: string }[];
}

/** The daily question which subject to focus on. */
export interface PlannerFocus {
  subjects: { id: string; name: string }[];
  /** Null until answered today; empty when the student follows the plan. */
  selected: string | null;
}

export interface PlannerView {
  setup: PlannerSetup;
  /** Null when there is nothing to choose today. */
  focus: PlannerFocus | null;
  question: PlannerQuestion | null;
  /** Null until the student has a plan. */
  plan: {
    examDate: string;
    daysLeft: number;
    weekdayMinutes: number;
    weekendMinutes: number;
    subjects: { id: string; name: string }[];
    /** Topics that do not fit before the exam. */
    deferredTopics: number;
  } | null;
  today: PlannerDay;
  /** The next study day after today. */
  next: PlannerDay | null;
}

export interface PlannerMessage {
  role: "user" | "assistant";
  content: string;
  at: string;
}

/** `enabled` is false when the chatbot is not configured on the server. */
export type PlannerState =
  | { enabled: false; messages: PlannerMessage[] }
  | ({ enabled: true; messages: PlannerMessage[] } & PlannerView);

export interface PlannerAnswer extends PlannerView {
  reply: PlannerMessage;
  /** True when the student should fill in the study plan form. */
  showForm?: boolean;
}

/** After picking an answer: the messages it added to the conversation. */
export interface PlannerStep extends PlannerView {
  messages: PlannerMessage[];
}

export type ExamMonth = "January" | "May" | "September" | "November";

export interface QuestionOption {
  label: string;
  text: string;
}

export interface MCQQuestion {
  number: number;
  /** Printed identifier when it differs from a plain number, e.g. IBS "1.1". */
  label?: string;
  text: string;
  marks: number;
  options: QuestionOption[];
  /** Correct option letter ("A"–"D"), "A or C" style when ICAI allows two; "" when not published. */
  answer: string;
}

export interface MCQCaseStudy {
  title: string;
  /** Shared passage; "" for standalone MCQs. */
  scenario: string;
  questions: MCQQuestion[];
}

export interface DescriptivePart {
  label: string;
  text: string;
  marks: number;
  /** True for the "Or" branch of an Either/Or choice. */
  alternative: boolean;
}

export interface DescriptiveQuestion {
  number: string;
  compulsory: boolean;
  marks: number;
  parts: DescriptivePart[];
}

export interface QuestionPaper {
  examMonth: ExamMonth;
  examYear: number;
  paper: string;
  code: string;
  maxMarks: number;
  durationHours: number;
  pdfUrl: string;
  mcqCaseStudies: MCQCaseStudy[];
  descriptive: DescriptiveQuestion[];
}

export interface Purchase {
  id: string;
  subjectId: string;
  orderId: string;
  amount: number;
  date: string;
  subject?: { name: string; short: string; color: string; slug: string } | null;
}

export interface FeedbackItem {
  id: string;
  rating: number;
  message: string;
  createdAt: string;
  user: { name: string; email: string };
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  createdAt: string;
}

export interface OverviewStats {
  users: number;
  purchases: number;
  revenue: number;
  profit: number;
  subjects: number;
  feedbacks: number;
  averageOrderValue: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  /** Null when the server has no programs set up. */
  program: { id: string; name: string } | null;
  purchasedSubjects: number;
  progress: AdminUserProgress;
}

export interface AdminUserProgress {
  /** Subjects the user can access. */
  subjects: (ProgressCounts & { subjectId: string; name: string })[];
  overall: ProgressCounts;
  /** Null when no topic is ticked. */
  lastCompletedAt: string | null;
}

export interface AdminProduct {
  id: string;
  name: string;
  short: string;
  paper?: string;
  exam?: string;
  totalMarks: number;
  color: string;
  desc: string;
  price: number;
  isFree: boolean;
  active: boolean;
  unitsSold: number;
  modulesCount: number;
}

export interface AdminPurchase {
  id: string;
  orderId: string;
  amount: number;
  date: string;
  user: { name: string; email: string };
  subject: { name: string; short: string; color: string };
}

export interface AdminNotification {
  id: string;
  title: string;
  body: string;
  type: string;
  status: "pending" | "published" | "rejected";
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  action: string;
  subjectSlug?: string;
  section?: string;
  createdAt: string;
  user?: { name: string; email: string } | null;
}
