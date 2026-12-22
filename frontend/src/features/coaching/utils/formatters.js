const PHASE_LABELS = {
  base: 'Base Building',
  build: 'Build Phase',
  peak: 'Peak Phase',
  taper: 'Taper',
  race_week: 'Race Week',
  recovery: 'Recovery',
};

const WORKOUT_LABELS = {
  easy_run: 'Easy Run',
  tempo_run: 'Tempo Run',
  interval: 'Intervals',
  long_run: 'Long Run',
  race_pace: 'Race Pace',
  recovery_run: 'Recovery Run',
  back_to_back_long_run: 'Back-to-Back Long Run',
  strength_training: 'Strength Training',
  prehab_rehab: 'Prehab / Rehab',
  cross_train: 'Cross Train',
  rest: 'Rest Day',
  race_day: 'Race Day',
};

export function formatPhaseLabel(phase) {
  return PHASE_LABELS[phase] ?? phase;
}

export function formatWorkoutLabel(workoutType) {
  return WORKOUT_LABELS[workoutType] ?? workoutType;
}

export function formatShortDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
