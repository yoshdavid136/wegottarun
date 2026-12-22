import { Pressable, StyleSheet, Text } from 'react-native';

export default function ClubCard({ club, onPress }) {
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && styles.cardPressed]} onPress={() => onPress(club)}>
      <Text style={styles.name} numberOfLines={1}>
        {club.name}
      </Text>
      <Text style={styles.distance}>{club.distance_miles.toFixed(1)} mi away</Text>
      {club.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {club.description}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 200,
    marginRight: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
  },
  cardPressed: {
    backgroundColor: '#f1f5f9',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  distance: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0ea5e9',
    marginTop: 2,
  },
  description: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 6,
  },
});
