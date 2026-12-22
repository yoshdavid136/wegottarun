import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatShortDate, formatWorkoutLabel } from '../../features/coaching/utils/formatters';

// Built with RN's built-in Modal rather than a bottom-sheet library to avoid
// an extra dependency for a v1. Swap in @gorhom/bottom-sheet later if you
// want gesture-driven drag-to-dismiss — this component's props won't need
// to change, only its internals.
export default function DayDetailModal({ day, visible, onClose }) {
  if (!day) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View style={styles.sheet}>
        <View style={styles.handle} />

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.date}>{formatShortDate(day.date)}</Text>
          <Text style={styles.workoutTitle}>{formatWorkoutLabel(day.workout_type)}</Text>

          <View style={styles.statsRow}>
            {day.distance_miles ? (
              <View style={styles.statBlock}>
                <Text style={styles.statLabel}>Distance</Text>
                <Text style={styles.statValue}>{day.distance_miles} mi</Text>
              </View>
            ) : null}
            {day.duration_minutes ? (
              <View style={styles.statBlock}>
                <Text style={styles.statLabel}>Duration</Text>
                <Text style={styles.statValue}>{day.duration_minutes} min</Text>
              </View>
            ) : null}
            {day.pace_target ? (
              <View style={styles.statBlock}>
                <Text style={styles.statLabel}>Pace</Text>
                <Text style={styles.statValue}>{day.pace_target}</Text>
              </View>
            ) : null}
          </View>

          <Section title="Workout">
            <Text style={styles.bodyText}>{day.description}</Text>
          </Section>

          {day.strength_prehab_notes ? (
            <Section title="Prehab / Strength">
              <Text style={styles.bodyText}>{day.strength_prehab_notes}</Text>
            </Section>
          ) : null}

          {day.nutrition_notes ? (
            <Section title="Nutrition">
              <Text style={styles.bodyText}>{day.nutrition_notes}</Text>
            </Section>
          ) : null}
        </ScrollView>

        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '75%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    marginBottom: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  date: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  workoutTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 16,
  },
  statBlock: {
    gap: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  bodyText: {
    fontSize: 14,
    color: '#1e293b',
    lineHeight: 20,
  },
  closeButton: {
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});
