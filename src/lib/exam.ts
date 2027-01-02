export interface NextExam {
  /** E.g. "May 2027". */
  label: string;
  /** First exam day, YYYY-MM-DD. */
  date: string;
}

/**
 * Used only until the program has loaded, or when the server has no upcoming
 * attempt. The real dates are in the `programs` collection.
 */
export const FALLBACK_EXAM: NextExam = { label: "May 2027", date: "2027-05-03" };
