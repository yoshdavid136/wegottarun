// FlashList performs best over a single flat array. Rather than a
// SectionList, we flatten weeks + days into one array with a `type` tag on
// each row ('header' | 'day') and let the screen compute stickyHeaderIndices
// from the result — this is the documented pattern for section-style lists
// in @shopify/flash-list.
export function flattenPlanForList(plan) {
  if (!plan?.weeks) return [];

  return plan.weeks.flatMap((week) => [
    {
      type: 'header',
      id: `week-${week.week_number}`,
      weekNumber: week.week_number,
      phase: week.phase,
      startDate: week.start_date,
      targetWeeklyMileage: week.target_weekly_mileage,
      coachNotes: week.coach_notes,
    },
    ...week.days.map((day) => ({
      type: 'day',
      id: `day-${week.week_number}-${day.date}`,
      weekNumber: week.week_number,
      ...day,
    })),
  ]);
}
