import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';

import DayCard from '../../../src/components/coaching/DayCard';
import DayDetailModal from '../../../src/components/coaching/DayDetailModal';
import WeekHeader from '../../../src/components/coaching/WeekHeader';
import { useGenerateTrainingPlan } from '../../../src/features/coaching/hooks/useGenerateTrainingPlan';
import { flattenPlanForList } from '../../../src/features/coaching/utils/flattenPlanForList';
import { formatPhaseLabel } from '../../../src/features/coaching/utils/formatters';

// TODO: replace with the athlete's actual profile once onboarding/Zustand
// auth store exists — hardcoded here only to exercise the endpoint end to end.
const DEMO_REQUEST_PAYLOAD = {
  athlete: {
    user_id: 'user_123',
    experience_level: 'advanced',
    current_weekly_mileage: 45,
    long_run_current_distance: 16,
    training_days_per_week: 6,
    injury_history: ['IT band syndrome - 2024'],
  },
  target_events: [
    { event_name: 'Summer 50-Miler', distance_type: '50_mile', event_date: '2026-07-25', priority: 1 },
    {
      event_name: 'Fall Marathon',
      distance_type: 'marathon',
      event_date: '2026-11-08',
      goal_time: '2:50:00',
      priority: 2,
    },
  ],
  training_needs: {
    include_pace_metrics: true,
    include_long_run_progression: true,
    include_strength_training: true,
    include_prehab_rehab: true,
  },
  plan_start_date: '2026-07-14',
};

const CURRENT_USER_ID = DEMO_REQUEST_PAYLOAD.athlete.user_id;

function findCurrentWeek(plan) {
  if (!plan?.weeks?.length) return null;
  const today = new Date().toISOString().slice(0, 10);
  return plan.weeks.find((week) => week.days.some((day) => day.date >= today)) ?? plan.weeks[plan.weeks.length - 1];
}

export default function CoachingScreen() {
  const { mutate, data: plan, isPending, isError, error, isIdle } = useGenerateTrainingPlan(CURRENT_USER_ID);
  const [selectedDay, setSelectedDay] = useState(null);

  const items = useMemo(() => flattenPlanForList(plan), [plan]);
  const currentWeek = useMemo(() => findCurrentWeek(plan), [plan]);

  const stickyHeaderIndices = useMemo(
    () =>
      items.reduce((indices, item, index) => {
        if (item.type === 'header') indices.push(index);
        return indices;
      }, []),
    [items]
  );

  const handleDayPress = useCallback((day) => setSelectedDay(day), []);
  const handleCloseModal = useCallback(() => setSelectedDay(null), []);
  const handleGenerate = useCallback(() => mutate(DEMO_REQUEST_PAYLOAD), [mutate]);

  const renderItem = useCallback(
    ({ item }) => {
      if (item.type === 'header') {
        return (
          <WeekHeader weekNumber={item.weekNumber} phase={item.phase} targetWeeklyMileage={item.targetWeeklyMileage} />
        );
      }
      return <DayCard day={item} onPress={handleDayPress} />;
    },
    [handleDayPress]
  );

  if (isIdle) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>No training plan yet</Text>
        <Text style={styles.emptySubtitle}>Generate a personalized plan based on your goal races.</Text>
        <Pressable style={styles.primaryButton} onPress={handleGenerate}>
          <Text style={styles.primaryButtonText}>Generate My Plan</Text>
        </Pressable>
      </View>
    );
  }

  if (isPending) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0f172a" />
        <Text style={styles.loadingText}>Building your training plan…</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Couldn't generate your plan</Text>
        <Text style={styles.emptySubtitle}>{error?.message}</Text>
        <Pressable style={styles.primaryButton} onPress={handleGenerate}>
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>
          {currentWeek ? `Week ${currentWeek.week_number}: ${formatPhaseLabel(currentWeek.phase)}` : plan.plan_summary}
        </Text>
        <Text style={styles.headerTitle}>{plan.target_events.join(' · ')}</Text>
      </View>

      <FlashList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        getItemType={(item) => item.type}
        estimatedItemSize={72}
        stickyHeaderIndices={stickyHeaderIndices}
      />

      <DayDetailModal day={selectedDay} visible={Boolean(selectedDay)} onClose={handleCloseModal} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#0f172a',
  },
  headerEyebrow: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 8,
    backgroundColor: '#f8fafc',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#b91c1c',
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  primaryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0f172a',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});
