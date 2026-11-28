/**
 * Generates standardized YYYY-YY academic year strings centered at 2026-27:
 * - Forward range: 2026-27, 2027-28, ... up to 2050-51 (and up to +50 years: 2075-76)
 * - Reverse range: 2025-26, 2024-25, ... going 50 years back to 1976-77
 */
export const BASE_ACADEMIC_YEAR = 2026;
export const DEFAULT_ACADEMIC_YEAR = '2026-27';

export function formatAcademicYear(startYear) {
  const nextShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${nextShort}`;
}

export function buildAcademicYearGroups(baseYear = BASE_ACADEMIC_YEAR, forwardSpan = 50, reverseSpan = 50) {
  const forwardYears = [];
  for (let offset = 0; offset <= forwardSpan; offset += 1) {
    forwardYears.push(formatAcademicYear(baseYear + offset));
  }

  const reverseYears = [];
  for (let offset = 1; offset <= reverseSpan; offset += 1) {
    reverseYears.push(formatAcademicYear(baseYear - offset));
  }

  return {
    forwardYears,
    reverseYears,
    allYears: [...forwardYears, ...reverseYears]
  };
}
