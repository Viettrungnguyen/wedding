/**
 * Romantic Wedding Audio Engine - Mobile Optimized
 * Uses user's newly replaced audio files with instant playback and zero stutter:
 * 1. music.mp3 (optimized streaming)
 * 2. music.m4a (faststart AAC streaming)
 * 3. Fallback: Web Audio API Romantic Piano synthesizer
 */
class WeddingAudio {
  constructor() {
    this.audioCtx = null;
    this.isPlaying = false;
    this.audioElement = null;
    this.gainNode = null;
    this.useSynthesizer = false;
    this.melodyTimer = null;
    this.noteIndex = 0;
    this.fadeInterval = null;

    this.initAudioElement();
    this.setupVisibilityListener();
  }

  initAudioElement() {
    this.audioElement = new Audio();
    this.audioElement.preload = 'metadata';
    this.audioElement.loop = true;
    this.audioElement.setAttribute('playsinline', 'true');
    this.audioElement.setAttribute('webkit-playsinline', 'true');
    
    // Stable URLs let the CDN/browser reuse music on repeat visits.
    const canPlayM4a = this.audioElement.canPlayType('audio/mp4');
    this.audioElement.src = canPlayM4a ? 'music.m4a' : 'music.mp3';

    this.audioElement.addEventListener('error', (e) => {
      console.warn('Local audio file load error, falling back to Web Audio Piano synthesizer', e);
      this.useSynthesizer = true;
    });
  }

  setupVisibilityListener() {
    // When user switches apps or locks phone, handle gracefully
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.isPlaying && this.audioElement && !this.audioElement.paused) {
          this.wasPlayingBeforeHidden = true;
          this.audioElement.pause();
        }
      } else {
        if (this.wasPlayingBeforeHidden && this.isPlaying) {
          this.wasPlayingBeforeHidden = false;
          this.audioElement.play().catch(() => {});
        }
      }
    });
  }

  ensureContext() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContext();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.setValueAtTime(0.35, this.audioCtx.currentTime);
      this.gainNode.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  // Play romantic chime when breaking wax seal and opening envelope
  playChime() {
    try {
      this.ensureContext();
      const now = this.audioCtx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];

      notes.forEach((freq, idx) => {
        const osc = this.audioCtx.createOscillator();
        const noteGain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        noteGain.gain.setValueAtTime(0, now + idx * 0.08);
        noteGain.gain.linearRampToValueAtTime(0.35, now + idx * 0.08 + 0.02);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.2);

        osc.connect(noteGain);
        noteGain.connect(this.gainNode);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 1.3);
      });
    } catch(e) {
      console.log('Chime sound skipped', e);
    }
  }

  fadeIn() {
    if (!this.audioElement) return;
    clearInterval(this.fadeInterval);
    this.audioElement.volume = 0;
    let vol = 0;
    this.fadeInterval = setInterval(() => {
      vol += 0.05;
      if (vol >= 0.85) {
        this.audioElement.volume = 0.85;
        clearInterval(this.fadeInterval);
      } else {
        this.audioElement.volume = vol;
      }
    }, 100);
  }

  play() {
    this.ensureContext();
    this.isPlaying = true;
    this.updateUI(true);

    if (!this.useSynthesizer && this.audioElement) {
      const playPromise = this.audioElement.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            this.fadeIn();
          })
          .catch(error => {
            console.warn('Audio tag play blocked/failed, switching to synthesizer:', error);
            this.useSynthesizer = true;
            this.startMelodyLoop();
          });
      }
    } else {
      this.startMelodyLoop();
    }
  }

  pause() {
    this.isPlaying = false;
    clearInterval(this.fadeInterval);
    clearTimeout(this.melodyTimer);
    if (this.audioElement) {
      this.audioElement.pause();
    }
    this.updateUI(false);
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  updateUI(playing) {
    const btns = document.querySelectorAll('.music-toggle-btn');
    btns.forEach(btn => {
      if (playing) {
        btn.classList.add('is-playing');
        btn.setAttribute('title', 'Tắt nhạc');
      } else {
        btn.classList.remove('is-playing');
        btn.setAttribute('title', 'Bật nhạc');
      }
    });

    const disc = document.getElementById('music-disc');
    if (disc) {
      if (playing) {
        disc.classList.add('animate-spin-slow');
      } else {
        disc.classList.remove('animate-spin-slow');
      }
    }

    const soundWaves = document.querySelectorAll('.sound-wave-bars');
    soundWaves.forEach(w => {
      if (playing) {
        w.classList.add('active');
      } else {
        w.classList.remove('active');
      }
    });
  }

  // Backup piano synthesizer
  startMelodyLoop() {
    if (!this.isPlaying) return;
    const melody = [
      { note: 293.66, dur: 0.8, vel: 0.7 },
      { note: 369.99, dur: 0.4, vel: 0.6 },
      { note: 440.00, dur: 0.4, vel: 0.6 },
      { note: 587.33, dur: 0.9, vel: 0.8 },
      { note: 220.00, dur: 0.8, vel: 0.7 },
      { note: 277.18, dur: 0.4, vel: 0.6 },
      { note: 329.63, dur: 0.4, vel: 0.6 },
      { note: 440.00, dur: 0.9, vel: 0.8 }
    ];
    const current = melody[this.noteIndex % melody.length];
    this.playPianoNote(current.note, current.dur, current.vel);
    this.noteIndex++;
    this.melodyTimer = setTimeout(() => {
      this.startMelodyLoop();
    }, current.dur * 1000 * 0.9);
  }

  playPianoNote(freq, dur, vel) {
    if (!this.isPlaying || !this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const noteGain = this.audioCtx.createGain();
    const maxVol = (vel || 0.7) * 0.25;
    noteGain.gain.setValueAtTime(0.001, now);
    noteGain.gain.linearRampToValueAtTime(maxVol, now + 0.04);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.6);

    osc.connect(noteGain);
    noteGain.connect(this.gainNode);
    osc.start(now);
    osc.stop(now + dur + 0.7);
  }
}

window.weddingAudio = new WeddingAudio();
