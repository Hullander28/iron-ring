export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  muteSfx = false;
  muteMusic = false;

  unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyMutes();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMutes(sfx: boolean, music: boolean): void {
    this.muteSfx = sfx;
    this.muteMusic = music;
    this.applyMutes();
    if (music) this.stopMusic();
  }

  private applyMutes(): void {
    if (this.sfxGain) this.sfxGain.gain.value = this.muteSfx ? 0 : 0.7;
    if (this.musicGain) this.musicGain.gain.value = this.muteMusic ? 0 : 0.18;
  }

  private now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, dest: GainNode | null, slide = 0): void {
    if (!this.ctx || !dest) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, this.now());
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), this.now() + dur);
    g.gain.setValueAtTime(gain, this.now());
    g.gain.exponentialRampToValueAtTime(0.001, this.now() + dur);
    o.connect(g);
    g.connect(dest);
    o.start();
    o.stop(this.now() + dur + 0.02);
  }

  private noise(dur: number, gain: number, hp = 400): void {
    if (!this.ctx || !this.sfxGain) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, this.now());
    g.gain.exponentialRampToValueAtTime(0.001, this.now() + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  bell(): void {
    this.unlock();
    this.tone(880, 0.18, "square", 0.18, this.sfxGain);
    this.tone(1320, 0.28, "triangle", 0.12, this.sfxGain);
  }

  thud(heavy = false): void {
    this.unlock();
    this.tone(heavy ? 90 : 140, 0.12, "sine", heavy ? 0.35 : 0.22, this.sfxGain, -40);
    this.noise(0.08, heavy ? 0.28 : 0.16, 200);
  }

  whoosh(): void {
    this.unlock();
    this.noise(0.14, 0.18, 800);
    this.tone(420, 0.12, "sawtooth", 0.05, this.sfxGain, -200);
  }

  tell(colorSeed: number): void {
    this.unlock();
    const freq = 520 + (colorSeed % 7) * 70;
    this.tone(freq, 0.1, "square", 0.1, this.sfxGain);
    this.tone(freq * 1.5, 0.14, "triangle", 0.08, this.sfxGain);
  }

  crowd(big = false): void {
    this.unlock();
    this.noise(big ? 0.7 : 0.35, big ? 0.22 : 0.12, 300);
  }

  ko(): void {
    this.unlock();
    this.tone(180, 0.3, "sawtooth", 0.2, this.sfxGain, 400);
    this.tone(660, 0.25, "square", 0.12, this.sfxGain);
    this.noise(0.25, 0.25, 200);
    this.crowd(true);
  }

  ui(): void {
    this.unlock();
    this.tone(640, 0.06, "square", 0.08, this.sfxGain);
  }

  gassed(): void {
    this.unlock();
    this.tone(92, 0.16, "sine", 0.2, this.sfxGain, -30);
    this.tone(70, 0.22, "triangle", 0.12, this.sfxGain, -18);
    this.noise(0.1, 0.08, 180);
  }

  startMusic(): void {
    this.unlock();
    if (this.muteMusic || this.musicTimer != null) return;
    const tick = () => {
      if (!this.ctx || this.muteMusic) return;
      const bass = [110, 110, 146, 130, 110, 98, 110, 164];
      const lead = [440, 0, 523, 494, 440, 392, 440, 587];
      const b = bass[this.step % bass.length]!;
      const l = lead[this.step % lead.length]!;
      this.tone(b, 0.16, "square", 0.22, this.musicGain);
      if (this.step % 2 === 0) this.tone(70, 0.08, "sine", 0.3, this.musicGain);
      if (l) this.tone(l, 0.1, "triangle", 0.1, this.musicGain);
      this.step++;
    };
    tick();
    this.musicTimer = window.setInterval(tick, 180);
  }

  stopMusic(): void {
    if (this.musicTimer != null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
