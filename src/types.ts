export type Role = "user" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt?: string;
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
  purchasedSubjects: number;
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
