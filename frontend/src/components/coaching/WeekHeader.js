import { StyleSheet, Text, View } from 'react-native';

import { formatPhaseLabel } from '../../features/coaching/utils/formatters';

export default function WeekHeader({ weekNumber, phase, targetWeeklyMileage }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Week {weekNumber}: {formatPhaseLabel(phase)}
      </Text>
      <Text style={styles.subtitle}>{targetWeeklyMileage} mi target</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#1c2733',
  },
  title: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    color: '#9fb3c8',
    fontSize: 13,
    fontWeight: '500',
  },
});
