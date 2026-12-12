import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {  Pressable, StyleSheet, Text, View } from 'react-native';

export default function App() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <Text style={styles.tempo}>120</Text>
      <Text style={styles.unit}>BPM</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Stop metronome' : 'Start metronome'}
        onPress={() => setIsPlaying((playing) => !playing)}
        style={styles.button}
      >
        <Text style={styles.buttonText}>
          {isPlaying ? 'Stop' : 'Start'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tempo: {
    fontSize: 72,
    fontWeight: '700',
  },
  unit: {
    fontSize: 16,
    marginBottom: 32,
  },
  button: {
    minWidth: 160,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#5b3cc4',
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
