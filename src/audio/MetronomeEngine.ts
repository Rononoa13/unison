import {
    AudioContext,
    AudioManager,
    type OscillatorNode,
} from 'react-native-audio-api';
import { DEFAULT_TEMPO_BPM } from '../constants/metronome';

// Define timing settings
const TEMPO_BPM = DEFAULT_TEMPO_BPM;
const SECONDS_PER_BEAT = 60 / TEMPO_BPM;
const SCHEDULER_INTERVAL_MS = 25;
const SCHEDULE_AHEAD_SECONDS = 0.1;

export class MetronomeEngine {
    private audioContext: AudioContext | null = null;
    private schedulerId: ReturnType<typeof setInterval> | null = null;
    private activeOscillators: Set<OscillatorNode> = new Set();
    private isPlaying: boolean = false;
    private nextBeatTime: number = 0;
    // Interruption handling
    private interruptionSubscription: { remove(): void } | null = null;
    private isInterrupted = false;
    private wasPlayingBeforeInterruption = false;
    private pausePromise: Promise<void> = Promise.resolve();

    async start(): Promise<void> {
        if (this.isInterrupted) {
            throw new Error('Audio is currently interrupted.');
        }
        if (this.isPlaying) return;

        this.isPlaying = true;
        const context = this.getAudioContext();
        this.ensureInterruptionListener();

        try {
            await context.resume();
        } catch (error) {
            this.isPlaying = false;
            throw error;
        }

        if (!this.isPlaying || this.isInterrupted) return;
        this.startScheduling();

    }

    stop(): void {
        this.isPlaying = false;
        this.wasPlayingBeforeInterruption = false;
        this.clearScheduler();
        this.stopScheduledClicks();
    }

    dispose(): void {
        this.stop();

        this.interruptionSubscription?.remove();
        this.interruptionSubscription = null;
        AudioManager.observeAudioInterruptions(false);

        const context = this.audioContext;
        this.audioContext = null;

        if (context !== null) {
            void context.close();
        }
    }

    private getAudioContext(): AudioContext {
        if (this.audioContext === null) {
            this.audioContext = new AudioContext();
        }
        return this.audioContext;
    }

    private scheduleAhead(): void {
        const context = this.audioContext;

        if (
            !this.isPlaying ||
            context === null ||
            context.state !== 'running'
        ) {
            return;
        }

        const now = context.currentTime;

        // Skip beats missed during a pause; don't play them all at once.
        if (this.nextBeatTime <= now) {
            const missedBeats =
                Math.floor((now - this.nextBeatTime) / SECONDS_PER_BEAT) + 1;
            this.nextBeatTime += missedBeats * SECONDS_PER_BEAT;
        }

        while (this.nextBeatTime < now + SCHEDULE_AHEAD_SECONDS) {
            this.scheduleClick(this.nextBeatTime);
            this.nextBeatTime += SECONDS_PER_BEAT;
        }
    }

    private scheduleClick(when: number): void {
        const context = this.audioContext;
        if (context === null) return;

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.frequency.setValueAtTime(1200, when);

        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.linearRampToValueAtTime(0.3, when + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.025);

        oscillator.connect(gain);
        gain.connect(context.destination);

        this.activeOscillators.add(oscillator);
        oscillator.onended = () => {
            this.activeOscillators.delete(oscillator);
            oscillator.disconnect();
            gain.disconnect();
        };

        oscillator.start(when);
        oscillator.stop(when + 0.03);
    }

    // 
    private ensureInterruptionListener(): void {
        if (this.interruptionSubscription !== null) return;

        AudioManager.observeAudioInterruptions(true);

        this.interruptionSubscription =
            AudioManager.addSystemEventListener('interruption', (event) => {
                if (event.type === 'began') {
                    this.isInterrupted = true;
                    this.wasPlayingBeforeInterruption = this.isPlaying;

                    if (!this.wasPlayingBeforeInterruption) return;

                    this.clearScheduler();
                    this.stopScheduledClicks();

                    const context = this.audioContext;
                    if (context?.state === 'running') {
                        this.pausePromise = context.suspend().catch((error) => {
                            console.error('Could not pause audio for interruption:', error);
                        });
                    }
                    return;
                }
                const shouldResume =
                    event.shouldResume &&
                    this.wasPlayingBeforeInterruption &&
                    this.isPlaying;

                this.isInterrupted = false;
                this.wasPlayingBeforeInterruption = false;

                if (shouldResume) {
                    void this.resumeAfterInterruption();
                }
            }) ?? null;
    }

    private async resumeAfterInterruption(): Promise<void> {
        const context = this.audioContext;
        if (context === null) return;

        await this.pausePromise;

        if (!this.isPlaying || this.isInterrupted) return;

        try {
            await context.resume();
        } catch (error) {
            console.error('Could not resume audio after interruption:', error);
            return;
        }

        if (!this.isPlaying || this.isInterrupted) return;

        this.startScheduling();
    }

    private startScheduling(): void {
        const context = this.audioContext;

        if (
            context === null ||
            context.state !== 'running' ||
            this.schedulerId !== null
        ) {
            return;
        }

        this.nextBeatTime = context.currentTime + 0.05;
        this.scheduleAhead();

        this.schedulerId = setInterval(
            () => this.scheduleAhead(),
            SCHEDULER_INTERVAL_MS
        );
    }

    private clearScheduler(): void {
        if (this.schedulerId !== null) {
            clearInterval(this.schedulerId);
            this.schedulerId = null;
        }
    }

    private stopScheduledClicks(): void {
        const context = this.audioContext;
        if (context === null) return;

        for (const oscillator of this.activeOscillators) {
            oscillator.stop(context.currentTime);
        }
    }
}   