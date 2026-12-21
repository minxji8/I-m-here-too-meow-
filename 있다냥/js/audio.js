/**
 * 나도 있어냥 - Web Audio API 기반 고양이 울음소리 & 잔잔한 힐링 BGM 합성기
 * 외부 오디오 파일 없이 브라우저에서 100% 동작합니다.
 * - 기분 좋은 야옹, 아기냥 울음, 조르는 울음, 골골송, 하악질(hiss), 싫어하는 울음(dislike), 채터링(chatter) 지원
 */
class CatAudioSystem {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.bgmEnabled = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    return this.soundEnabled;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
    return this.bgmEnabled;
  }

  /**
   * 고양이 울음소리 합성
   * @param {string} type 'happy' | 'kitten' | 'needy' | 'purr' | 'hiss' | 'dislike' | 'chatter' | 'angry'
   * @param {number} pitchMultiplier 성장 단계/품종에 따른 음높이 배율
   */
  playMeow(type = 'happy', pitchMultiplier = 1.0) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'purr') {
      this.playPurr(now);
      return;
    }

    if (type === 'hiss' || type === 'angry') {
      this.playHiss(now, pitchMultiplier);
      return;
    }

    if (type === 'dislike') {
      this.playDislikeSound(now, pitchMultiplier);
      return;
    }

    if (type === 'chatter') {
      this.playChatter(now, pitchMultiplier);
      return;
    }

    // "야~옹" 포먼트 느낌의 2-오실레이터 + 밴드패스 필터 스윕
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';

    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.2, now);

    const base = (type === 'kitten' ? 720 : type === 'sleepy' ? 430 : 540) * pitchMultiplier;
    const peak = base * (type === 'needy' ? 1.44 : 1.28);
    const end = base * (type === 'needy' ? 1.05 : 0.78);
    const dur = type === 'kitten' ? 0.32 : type === 'needy' ? 0.58 : 0.44;

    osc1.frequency.setValueAtTime(base * 0.85, now);
    osc1.frequency.exponentialRampToValueAtTime(peak, now + dur * 0.32);
    osc1.frequency.exponentialRampToValueAtTime(end, now + dur);

    osc2.frequency.setValueAtTime(base * 0.855, now);
    osc2.frequency.exponentialRampToValueAtTime(peak * 1.01, now + dur * 0.32);
    osc2.frequency.exponentialRampToValueAtTime(end * 0.99, now + dur);

    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + dur * 0.35);
    filter.frequency.exponentialRampToValueAtTime(750, now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.05);
    gain.gain.setValueAtTime(0.15, now + dur * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.25;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  playPurr(now) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(27, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(2.4, now);
    lfoGain.gain.setValueAtTime(0.04, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(195, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.15);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 1.1);
    lfo.stop(now + 1.1);
  }

  /**
   * 하악소리 ("카아악!!") - 날카로운 마찰음 + 급강하 파열음
   */
  playHiss(now, pitchMultiplier = 1.0) {
    const ctx = this.ctx;
    const dur = 0.48;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = i < bufferSize * 0.1 ? i / (bufferSize * 0.1) : Math.exp(-(i - bufferSize * 0.1) / (bufferSize * 0.38));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.002, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // 날카로운 초기 어택음
    const osc = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(160 * pitchMultiplier, now + 0.18);
    g2.gain.setValueAtTime(0.09, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g2);
    g2.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  /**
   * 싫어하는 울음소리 ("우우웅~ 냐앙..." 낮고 불만 섞인 진동음)
   */
  playDislikeSound(now, pitchMultiplier = 1.0) {
    const ctx = this.ctx;
    const dur = 0.72;
    const osc = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const fStart = 270 * pitchMultiplier;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.linearRampToValueAtTime(fStart * 1.18, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(fStart * 0.68, now + dur);

    vibrato.type = 'sine';
    vibrato.frequency.setValueAtTime(16, now); // 떨리는 불만 목소리
    vibGain.gain.setValueAtTime(14, now);
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.linearRampToValueAtTime(600, now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    gain.gain.setValueAtTime(0.13, now + dur * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    vibrato.start(now);
    osc.stop(now + dur + 0.03);
    vibrato.stop(now + dur + 0.03);
  }

  /**
   * 채터링 소리 (창밖 새/곤충 볼 때 "깍깍깍!")
   */
  playChatter(now, pitchMultiplier = 1.0) {
    const ctx = this.ctx;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = (820 + (i % 2) * 140) * pitchMultiplier;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.06);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  playEat() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 + i * 35, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.08);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  playBubble() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startF = 420 + Math.random() * 240;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 1.65, now + 0.08);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playChime(notes = [523.25, 659.25, 783.99, 1046.5]) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  startBgm() {
    this.ensureContext();
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    const melody = [
      523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 659.25,
      440.00, 523.25, 659.25, 880.00, 659.25, 523.25, 587.33, 493.88,
      349.23, 440.00, 523.25, 659.25, 523.25, 440.00, 392.00, 440.00,
      392.00, 493.88, 587.33, 783.99, 587.33, 493.88, 523.25, null
    ];
    this.bgmStep = 0;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx) return;
      const freq = melody[this.bgmStep % melody.length];
      this.bgmStep++;
      if (!freq) return;
      const now = this.ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    }, 520);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

window.CatAudio = new CatAudioSystem();
