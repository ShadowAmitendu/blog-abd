import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  inject,
  Input,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-audio-reader',
  imports: [CommonModule],
  templateUrl: './audio-reader.html',
  styleUrl: './audio-reader.css',
})
export class AudioReader implements OnInit, AfterViewInit, OnDestroy {
  @Input() contentSelector = '';
  @Input() articleTitle = '';
  @Input() readTime = '5 min read';

  isBrowserSpeechSupported = signal(false);
  sentences = signal<string[]>([]);
  currentIndex = signal(0);
  isPlaying = signal(false);
  rate = signal(1.0);
  supportedRates = [1.0, 1.25, 1.5, 2.0];
  isFloating = signal(false);
  
  availableVoices = signal<SpeechSynthesisVoice[]>([]);
  selectedVoice = signal<SpeechSynthesisVoice | null>(null);

  private el = inject(ElementRef);
  private observer?: MutationObserver;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private consecutiveErrors = 0;
  private voices: SpeechSynthesisVoice[] = [];
  
  // Element position tracking for hybrid sticky behavior
  private inlineTopOffset = 0;

  // Background playback keep-alive
  private silentAudio?: HTMLAudioElement;

  ngOnInit() {
    this.isBrowserSpeechSupported.set(
      typeof window !== 'undefined' && !!window.speechSynthesis
    );
    this.initVoices();
    this.initBackgroundAudio();
  }

  private initBackgroundAudio() {
    if (typeof window === 'undefined') return;
    
    // Base64 silent WAV to keep media session active in background
    this.silentAudio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
    this.silentAudio.loop = true;

    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => this.playSpeech());
      navigator.mediaSession.setActionHandler('pause', () => this.pauseSpeech());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.prevSentence());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.nextSentence());
    }
  }

  private initVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    
    const updateVoices = () => {
      this.voices = window.speechSynthesis.getVoices();
      
      // Filter for English voices so we don't clutter the selector list
      let englishVoices = this.voices.filter(v => v.lang.toLowerCase().startsWith('en'));
      
      // Fallback for some Android browsers that might not specify 'en' properly
      if (englishVoices.length === 0) {
        englishVoices = this.voices;
      }
      
      this.availableVoices.set(englishVoices);

      // Pre-select the best natural English voice automatically as a default
      if (!this.selectedVoice() && englishVoices.length > 0) {
        let defaultVoice = englishVoices.find(v => {
          const name = v.name.toLowerCase();
          return name.includes('natural') || name.includes('online') || name.includes('premium') || name.includes('siri') || name.includes('google');
        });
        
        if (!defaultVoice) {
          defaultVoice = englishVoices.find(v => v.localService);
        }
        if (!defaultVoice) {
          defaultVoice = englishVoices[0];
        }
        
        this.selectedVoice.set(defaultVoice);
      }
    };
    
    updateVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }

  ngAfterViewInit() {
    // Record initial position of the component for scroll triggering
    this.updateOffset();

    // Parse sentences after view settles
    setTimeout(() => {
      this.parseSentences();
      this.observeTarget();
    }, 100);
  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    if (this.isBrowserSpeechSupported()) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Monitor scroll positions to toggle between inline and floating card.
   */
  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    if (typeof window === 'undefined') return;
    const scrollPos = window.scrollY;
    
    // Morph to floating capsule when scrolled past the inline component position (plus margin)
    this.isFloating.set(scrollPos > this.inlineTopOffset + 150);
  }

  @HostListener('window:resize', [])
  onWindowResize(): void {
    this.updateOffset();
  }

  private updateOffset() {
    if (typeof window === 'undefined') return;
    const rect = this.el.nativeElement.getBoundingClientRect();
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    this.inlineTopOffset = rect.top + scrollTop;
  }

  /**
   * Scrapes the target content container and parses it into clean sentences.
   */
  parseSentences(): void {
    if (typeof window === 'undefined' || !this.contentSelector) return;
    
    const articleEl = document.querySelector(this.contentSelector);
    if (!articleEl) return;

    // Scrape structured blocks
    const elements = articleEl.querySelectorAll('p, li, h2, h3, blockquote');
    let textPieces = Array.from(elements)
      .map((el) => (el as HTMLElement).innerText.trim())
      .filter((txt) => txt.length > 0);

    // Resilient fallback
    if (textPieces.length === 0) {
      const wholeText = (articleEl as HTMLElement).innerText.trim();
      if (wholeText.length > 0) {
        textPieces = [wholeText];
      }
    }

    const parsed: string[] = [];
    for (const text of textPieces) {
      const matches = text.split(/(?<=[.!?])\s+/);
      parsed.push(...matches.filter((m) => m.trim().length > 0));
    }

    this.sentences.set(parsed);
  }

  /**
   * Observe target element mutations to handle live content updates (e.g. preview pane typings).
   */
  private observeTarget() {
    if (typeof window === 'undefined' || !this.contentSelector) return;

    const targetEl = document.querySelector(this.contentSelector);
    if (!targetEl) return;

    this.observer = new MutationObserver((mutations) => {
      let hasRealAdditions = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          const realNodes = Array.from(m.addedNodes).filter((node) => {
            if (node instanceof HTMLElement) {
              return !node.classList.contains('code-copy-btn');
            }
            return true;
          });
          if (realNodes.length > 0) {
            hasRealAdditions = true;
            break;
          }
        }
      }

      if (hasRealAdditions) {
        setTimeout(() => {
          this.parseSentences();
        }, 100);
      }
    });

    this.observer.observe(targetEl, { childList: true, subtree: true });
  }

  togglePlay(): void {
    if (this.isPlaying()) {
      this.pauseSpeech();
    } else {
      this.playSpeech();
    }
  }

  playSpeech(isAutoAdvance = false): void {
    if (!this.isBrowserSpeechSupported() || this.sentences().length === 0) return;

    this.isPlaying.set(true);
    
    // Play silent audio to keep background execution alive on mobile
    if (this.silentAudio) {
      this.silentAudio.play().catch(() => {});
    }
    
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'playing';
      if ('MediaMetadata' in window) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: this.articleTitle || 'Article Narration',
          artist: 'Blog Audio',
        });
      }
    }

    const startSpeak = () => {
      if (!this.isPlaying()) return;

      const textToSpeak = this.sentences()[this.currentIndex()];
      if (!textToSpeak) return;

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = this.rate();
      
      const activeVoice = this.selectedVoice();
      if (activeVoice) {
        utterance.voice = activeVoice;
        utterance.lang = activeVoice.lang;
      } else {
        utterance.lang = document.documentElement.lang || 'en-US';
      }

      this.activeUtterance = utterance;

      utterance.onstart = () => {
        this.consecutiveErrors = 0;
      };

      utterance.onend = () => {
        if (this.activeUtterance === utterance) {
          this.activeUtterance = null;
        }
        if (this.isPlaying()) {
          this.consecutiveErrors = 0;
          if (this.currentIndex() < this.sentences().length - 1) {
            this.currentIndex.update((i) => i + 1);
            this.playSpeech(true);
          } else {
            this.resetSpeech();
          }
        }
      };

      utterance.onerror = (event) => {
        if (event.error !== 'interrupted') {
          console.warn('Speech synthesis sentence error:', event.error, 'for text:', textToSpeak);
          
          // Self-healing fallback: If an online voice fails (e.g. blocked by Tracking Prevention),
          // automatically fallback to a local offline voice and retry the exact same sentence.
          const isOnlineVoice = !activeVoice || !activeVoice.localService;
          if (isOnlineVoice) {
            const localFallback = this.availableVoices().find(v => v.localService && v.lang.startsWith('en'));
            if (localFallback && (!activeVoice || localFallback.name !== activeVoice.name)) {
              console.warn(`Online voice failed. Self-healing fallback to local offline voice: ${localFallback.name}`);
              this.selectedVoice.set(localFallback);
              this.consecutiveErrors = 0;
              if (this.isPlaying()) {
                this.playSpeech(); // Resets session and retries same sentence with local voice
              }
              return;
            }
          }

          this.consecutiveErrors++;
          if (this.consecutiveErrors > 3) {
            console.error('Too many consecutive speech synthesis errors. Halting playback.');
            this.resetSpeech();
            return;
          }

          if (this.isPlaying()) {
            if (this.currentIndex() < this.sentences().length - 1) {
              this.currentIndex.update((i) => i + 1);
              this.playSpeech(true);
            } else {
              this.resetSpeech();
            }
          }
        }
      };

      window.speechSynthesis.speak(utterance);

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    };

    if (isAutoAdvance) {
      startSpeak();
    } else {
      window.speechSynthesis.cancel();
      setTimeout(startSpeak, 100);
    }
  }

  pauseSpeech(): void {
    this.isPlaying.set(false);
    this.activeUtterance = null;
    this.consecutiveErrors = 0;
    window.speechSynthesis.cancel();
    
    if (this.silentAudio) {
      this.silentAudio.pause();
    }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'paused';
    }
  }

  resetSpeech(): void {
    this.isPlaying.set(false);
    this.activeUtterance = null;
    this.consecutiveErrors = 0;
    window.speechSynthesis.cancel();
    this.currentIndex.set(0);
    
    if (this.silentAudio) {
      this.silentAudio.pause();
    }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'none';
    }
  }

  nextSentence(): void {
    if (this.currentIndex() < this.sentences().length - 1) {
      this.currentIndex.update((i) => i + 1);
      if (this.isPlaying()) {
        this.playSpeech();
      }
    }
  }

  prevSentence(): void {
    if (this.currentIndex() > 0) {
      this.currentIndex.update((i) => i - 1);
      if (this.isPlaying()) {
        this.playSpeech();
      }
    }
  }

  onSpeedChange(event: Event): void {
    const selectEl = event.target as HTMLSelectElement;
    const speed = parseFloat(selectEl.value);
    if (!isNaN(speed)) {
      this.rate.set(speed);
      if (this.isPlaying()) {
        this.playSpeech(); // Instantly apply change
      }
    }
  }

  getProgressPercentage(): number {
    if (this.sentences().length === 0) return 0;
    return ((this.currentIndex() + 1) / this.sentences().length) * 100;
  }

  onVoiceChange(event: Event): void {
    const selectEl = event.target as HTMLSelectElement;
    const voiceName = selectEl.value;
    const voice = this.voices.find(v => v.name === voiceName);
    if (voice) {
      this.selectedVoice.set(voice);
      if (this.isPlaying()) {
        this.playSpeech(); // Instantly apply change
      }
    }
  }
}
