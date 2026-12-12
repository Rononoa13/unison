import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {  Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MetronomeEngine } from './src/audio/MetronomeEngine';


export default function App() {
  const [isPlaying, setIsPlaying] = useState(false);
  const engineRef = useRef<MetronomeEngine | null>(null);
  if (engineRef.current === null) {
    engineRef.current = new MetronomeEngine();
  }

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
    };
  }, []);

  const handlePress = async () => {
    const engine = engineRef.current;
    if (engine === null) return;

    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);

    try {
      await engine.start();
    } catch (error) {
      engine.stop();
      setIsPlaying(false);
      console.error('Error starting metronome:', error);
      Alert.alert('Error', 'Failed to start the metronome. Please try again.');
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <Text style={styles.tempo}>120</Text>
      <Text style={styles.unit}>BPM</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Stop metronome' : 'Start metronome'}
        onPress={handlePress}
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
