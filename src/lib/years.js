// Year in school, in the order the user list sorts them. The database accepts
// the same values on join requests (see supabase/join-requests.sql).
export const YEARS = [
  ['freshman', 'Freshman'],
  ['sophomore', 'Sophomore'],
  ['junior', 'Junior'],
  ['senior', 'Senior'],
  ['fifth_year', '5th year +'],
  ['graduate', 'Graduate student'],
  ['alumni', 'Alumni'],
  ['faculty_staff', 'Faculty / Staff'],
  ['guest', 'Guest / Community'],
];

export const yearLabel = (value) => YEARS.find(([key]) => key === value)?.[1] || '';
/** Position in the list above; -1 when no year is set. */
export const yearRank = (value) => YEARS.findIndex(([key]) => key === value);
