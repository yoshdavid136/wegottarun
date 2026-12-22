import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useConnectStrava } from '../../features/strava/hooks/useConnectStrava';

// Styled as a reasonable placeholder — Strava's API agreement requires apps
// to use their official "Connect with Strava" button asset/brand guidelines
// before shipping publicly. Swap the graphic in before release:
// https://developers.strava.com/guidelines/
export default function ConnectStravaButton({ onConnected }) {
  const { connect, isRequestReady, isExchanging, isConnected, error } = useConnectStrava({ onConnected });

  if (isConnected) {
    return (
      <View style={styles.connectedPill}>
        <Text style={styles.connectedText}>Strava Connected</Text>
      </View>
    );
  }

  return (
    <View>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
          (!isRequestReady || isExchanging) && styles.buttonDisabled,
        ]}
        onPress={connect}
        disabled={!isRequestReady || isExchanging}
      >
        {isExchanging ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>Connect with Strava</Text>}
      </Pressable>
      {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#FC4C02',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  errorText: {
    marginTop: 6,
    color: '#b91c1c',
    fontSize: 13,
  },
  connectedPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#dcfce7',
  },
  connectedText: {
    color: '#166534',
    fontWeight: '700',
    fontSize: 13,
  },
});
