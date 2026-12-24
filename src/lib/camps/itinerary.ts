export type ItineraryTableRow = {
  day: string;
  activities: string[];
};

const DAY_PREFIX_RE = /^day\s*(\d+)\s*(?:[:\-–—.]\s*|\s+)(.*)$/i;
const DAY_ONLY_RE = /^day\s*(\d+)\s*[:\-–—.]?$/i;

/**
 * Groups flat line-based camp highlight/itinerary entries into day-wise table rows
 * while preserving the exact wording and sequence of every activity.
 *
 * Supported formats:
 * - "Day 1: Arrival and orientation" followed by additional activity lines
 * - "Day 1" on its own line followed by activity lines
 * - Plain lines with no "Day N" prefix (rendered as Day 1, Day 2, ... rows)
 */
export function groupItineraryDays(lines: string[]): ItineraryTableRow[] {
  const cleaned = lines.map((line) => line.trim()).filter(Boolean);
  if (cleaned.length === 0) return [];

  const hasExplicitDay = cleaned.some(
    (line) => DAY_ONLY_RE.test(line) || DAY_PREFIX_RE.test(line)
  );

  if (!hasExplicitDay) {
    return cleaned.map((activity, idx) => ({
      day: `Day ${idx + 1}`,
      activities: [activity]
    }));
  }

  const rows: ItineraryTableRow[] = [];

  for (const line of cleaned) {
    const onlyMatch = line.match(DAY_ONLY_RE);
    if (onlyMatch) {
      const dayLabel = `Day ${onlyMatch[1]}`;
      const existing = rows.at(-1);
      if (!existing || existing.day !== dayLabel) {
        rows.push({ day: dayLabel, activities: [] });
      }
      continue;
    }

    const prefixMatch = line.match(DAY_PREFIX_RE);
    if (prefixMatch) {
      const dayLabel = `Day ${prefixMatch[1]}`;
      const activity = prefixMatch[2].trim();
      const existing = rows.at(-1);
      if (existing && existing.day === dayLabel) {
        if (activity) existing.activities.push(activity);
      } else {
        rows.push({ day: dayLabel, activities: activity ? [activity] : [] });
      }
      continue;
    }

    const current = rows.at(-1);
    if (current) {
      current.activities.push(line);
    } else {
      rows.push({ day: "Info", activities: [line] });
    }
  }

  return rows;
}
