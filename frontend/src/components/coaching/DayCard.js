import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatShortDate, formatWorkoutLabel } from '../../features/coaching/utils/formatters';

function primaryWorkoutLine(day) {
  const label = formatWorkoutLabel(day.workout_type);
  if (day.distance_miles) {
    return `${day.distance_miles} mi — ${label}`;
  }
  return label;
}

export default function DayCard({ day, onPress }) {
  const hasStrengthOrPrehab = Boolean(day.strength_prehab_notes);
  const hasNutritionNote = Boolean(day.nutrition_notes);

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.cardPressed]} onPress={() => onPress(day)}>
      <View style={styles.dateColumn}>
        <Text style={styles.dateText}>{formatShortDate(day.date)}</Text>
      </View>

      <View style={styles.contentColumn}>
        <Text style={styles.primaryText}>{primaryWorkoutLine(day)}</Text>
        {day.pace_target ? <Text style={styles.paceText}>{day.pace_target}</Text> : null}

        {(hasStrengthOrPrehab || hasNutritionNote) && (
          <View style={styles.tagRow}>
            {hasStrengthOrPrehab && (
              <View style={[styles.tag, styles.tagPrehab]}>
                <Text style={styles.tagText}>Prehab / Strength</Text>
              </View>
            )}
            {hasNutritionNote && (
              <View style={[styles.tag, styles.tagNutrition]}>
                <Text style={styles.tagText}>Nutrition</Text>
              </View>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  cardPressed: {
    backgroundColor: '#f1f5f9',
  },
  dateColumn: {
    width: 84,
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  contentColumn: {
    flex: 1,
    gap: 4,
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  paceText: {
    fontSize: 13,
    color: '#475569',
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagPrehab: {
    backgroundColor: '#dcfce7',
  },
  tagNutrition: {
    backgroundColor: '#fef3c7',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1f2937',
  },
});
