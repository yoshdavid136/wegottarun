import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

export default function ClubMarker({ club, onPress }) {
  return (
    <Marker
      coordinate={{ latitude: club.latitude, longitude: club.longitude }}
      title={club.name}
      description={`${club.distance_miles.toFixed(1)} mi away`}
      onPress={() => onPress(club)}
    >
      <View style={styles.pin}>
        <Text style={styles.pinText}>🏃</Text>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  pin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  pinText: {
    fontSize: 16,
  },
});
