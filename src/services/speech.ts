import { LanguageCode } from '../types';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';

// Web Speech Recognition & Synthesis Helper
export class SpeechService {
  private recognition: any = null;
  private isListening: boolean = false;
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 1;
      }

      if ('speechSynthesis' in window) {
        this.synth = window.speechSynthesis;
      }
    }
  }

  public isSpeechRecognitionSupported(): boolean {
    return this.recognition !== null;
  }

  public isSpeechSynthesisSupported(): boolean {
    return this.synth !== null;
  }

  public getSpeechCode(lang: LanguageCode): string {
    const found = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
    return found ? found.speechCode : 'en-IN';
  }

  public startListening(
    lang: LanguageCode,
    onResult: (text: string, isFinal: boolean) => void,
    onError: (err: string) => void,
    onEnd: () => void
  ): boolean {
    if (!this.recognition) {
      onError('Speech recognition not supported in this browser.');
      return false;
    }

    if (this.isListening) {
      this.stopListening();
    }

    // Stop any ongoing speech playback before listening
    this.stopSpeaking();

    const speechCode = this.getSpeechCode(lang);
    this.recognition.lang = speechCode;

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    this.recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }

      const text = final || interim;
      onResult(text, Boolean(final));
    };

    this.recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      this.isListening = false;
      onError(event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      onEnd();
    };

    try {
      this.recognition.start();
      return true;
    } catch (e: any) {
      console.error('Failed to start speech recognition:', e);
      onError(e.message || 'Mic could not start');
      return false;
    }
  }

  public stopListening(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        // ignore
      }
      this.isListening = false;
    }
  }

  public speakText(text: string, lang: LanguageCode, onEnd?: () => void): void {
    if (!this.synth) return;

    this.stopSpeaking();

    if (!text || text.trim() === '') return;

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      const speechCode = this.getSpeechCode(lang);
      utterance.lang = speechCode;
      utterance.rate = 0.92; // Slightly slower for clear medical understanding
      utterance.pitch = 1.0;

      // Try finding a matching native voice
      const voices = this.synth.getVoices();
      const matchingVoice = voices.find(
        (v) => v.lang.startsWith(speechCode.slice(0, 2)) || v.lang === speechCode
      );
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      utterance.onend = () => {
        this.currentUtterance = null;
        if (onEnd) onEnd();
      };

      utterance.onerror = (e) => {
        console.warn('TTS error:', e);
        this.currentUtterance = null;
        if (onEnd) onEnd();
      };

      this.currentUtterance = utterance;
      this.synth.speak(utterance);
    } catch (e) {
      console.error('TTS speech failed:', e);
    }
  }

  public stopSpeaking(): void {
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch (e) {
        // ignore
      }
      this.currentUtterance = null;
    }
  }

  public isSpeaking(): boolean {
    return Boolean(this.synth && this.synth.speaking);
  }
}

export const speechService = new SpeechService();
