import {
  ALL_FORMATS,
  AudioBufferSink,
  BlobSource,
  CanvasSink,
  Input,
} from "mediabunny";

export interface MediabunnyPlayerCallbacks {
  onFrame: (canvas: HTMLCanvasElement, timestamp: number) => void;
  onTimeUpdate: (timestamp: number) => void;
  onEnded: () => void;
}

/**
 * WebCodecs/Mediabunny playback engine used when the browser's native `<video>`
 * element cannot decode a container or codec (e.g., HEVC in MKV/MOV/TS).
 */
export class MediabunnyFallbackPlayer {
  private input: Input;
  private videoSink: CanvasSink | null = null;
  private audioSink: AudioBufferSink | null = null;
  private duration = 0;

  private frameCanvas: HTMLCanvasElement;
  private frameCtx: CanvasRenderingContext2D | null;
  private currentTime = 0;

  private disposed = false;
  private isPlaying = false;
  private isMuted = false;
  private playbackRate = 1;

  private playSessionId = 0;
  private anchorTime = 0;
  private anchorPerfMs = 0;

  private pendingSeekTime: number | null = null;
  private isSeeking = false;

  private audioCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private activeAudioNodes = new Set<AudioBufferSourceNode>();
  private audioAnchorCtxTime = 0;

  private initPromise: Promise<void>;

  constructor(
    file: File,
    private callbacks: MediabunnyPlayerCallbacks
  ) {
    this.input = new Input({
      source: new BlobSource(file),
      formats: ALL_FORMATS,
    });
    this.frameCanvas = document.createElement("canvas");
    this.frameCtx = this.frameCanvas.getContext("2d");
    this.initPromise = this.init();
  }

  private async init(): Promise<void> {
    const videoTrack = await this.input.getPrimaryVideoTrack();
    if (!videoTrack || !(await videoTrack.canDecode())) {
      throw new Error("WebCodecs cannot decode this video track.");
    }
    this.duration = await videoTrack
      .computeDuration()
      .catch(() => this.input.computeDuration().catch(() => 0));
    this.videoSink = new CanvasSink(videoTrack, { poolSize: 2 });

    const audioTrack = await this.input.getPrimaryAudioTrack();
    if (audioTrack && (await audioTrack.canDecode().catch(() => false))) {
      this.audioSink = new AudioBufferSink(audioTrack);
    }

    await this.renderFrameAt(0);
  }

  async ready(): Promise<void> {
    await this.initPromise;
  }

  getCurrentCanvas(): HTMLCanvasElement | null {
    if (this.frameCanvas.width <= 0 || this.frameCanvas.height <= 0) {
      return null;
    }
    return this.frameCanvas;
  }

  getCurrentTime(): number {
    if (this.isPlaying) {
      const elapsed =
        ((performance.now() - this.anchorPerfMs) / 1000) * this.playbackRate;
      return Math.min(this.duration || Infinity, this.anchorTime + elapsed);
    }
    return this.currentTime;
  }

  private copyToFrameCanvas(source: HTMLCanvasElement | OffscreenCanvas): void {
    const w = source.width;
    const h = source.height;
    if (w <= 0 || h <= 0 || !this.frameCtx) return;
    if (this.frameCanvas.width !== w) this.frameCanvas.width = w;
    if (this.frameCanvas.height !== h) this.frameCanvas.height = h;
    this.frameCtx.clearRect(0, 0, w, h);
    this.frameCtx.drawImage(source, 0, 0, w, h);
  }

  private async renderFrameAt(timestamp: number): Promise<void> {
    if (this.disposed || !this.videoSink) return;
    const clamped = Math.max(0, Math.min(timestamp, this.duration || timestamp));
    const wrapped = await this.videoSink.getCanvas(clamped);
    if (this.disposed || !wrapped) return;
    this.copyToFrameCanvas(wrapped.canvas);
    this.currentTime = clamped;
    this.callbacks.onFrame(this.frameCanvas, clamped);
  }

  async seek(timestamp: number): Promise<void> {
    await this.initPromise;
    if (this.disposed) return;

    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.pause();
    }

    this.pendingSeekTime = timestamp;
    if (this.isSeeking) return;

    this.isSeeking = true;
    try {
      while (this.pendingSeekTime !== null && !this.disposed) {
        const next = this.pendingSeekTime;
        this.pendingSeekTime = null;
        await this.renderFrameAt(next);
      }
    } finally {
      this.isSeeking = false;
    }
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : 1;
    }
  }

  setPlaybackRate(rate: number): void {
    if (this.playbackRate === rate) return;
    const nowTime = this.getCurrentTime();
    this.playbackRate = rate;
    if (this.isPlaying) {
      this.play(nowTime);
    }
  }

  play(fromTime?: number): void {
    if (this.disposed) return;
    const startTime = Math.max(
      0,
      fromTime ?? this.currentTime
    );

    this.playSessionId += 1;
    const sessionId = this.playSessionId;
    this.isPlaying = true;
    this.anchorTime = startTime;
    this.anchorPerfMs = performance.now();
    this.currentTime = startTime;

    this.stopAudioNodes();
    void this.runPlaybackSession(sessionId, startTime);
  }

  pause(): void {
    if (!this.isPlaying) return;
    this.currentTime = this.getCurrentTime();
    this.isPlaying = false;
    this.playSessionId += 1;
    this.stopAudioNodes();
  }

  private stopAudioNodes(): void {
    for (const node of this.activeAudioNodes) {
      try {
        node.stop();
      } catch {
        // Ignore already-stopped nodes.
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
    }
    this.activeAudioNodes.clear();
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = this.isMuted ? 0 : 1;
      this.gainNode.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private async runPlaybackSession(
    sessionId: number,
    startTime: number
  ): Promise<void> {
    await this.initPromise;
    if (this.disposed || sessionId !== this.playSessionId || !this.videoSink) {
      return;
    }

    const videoPromise = this.runVideoLoop(sessionId, startTime);
    const audioPromise = this.audioSink
      ? this.runAudioLoop(sessionId, startTime)
      : Promise.resolve();

    await Promise.all([videoPromise, audioPromise]);
  }

  private async runVideoLoop(
    sessionId: number,
    startTime: number
  ): Promise<void> {
    if (!this.videoSink) return;

    try {
      for await (const wrapped of this.videoSink.canvases(startTime)) {
        if (this.disposed || sessionId !== this.playSessionId) return;

        while (sessionId === this.playSessionId && !this.disposed) {
          const clock =
            this.anchorTime +
            ((performance.now() - this.anchorPerfMs) / 1000) *
              this.playbackRate;
          const remainingS = wrapped.timestamp - clock;
          if (remainingS <= 0.008) break;

          const sleepMs = Math.min(
            40,
            Math.max(4, (remainingS * 1000) / Math.max(0.25, this.playbackRate))
          );
          await new Promise<void>((r) => window.setTimeout(r, sleepMs));
        }

        if (this.disposed || sessionId !== this.playSessionId) return;

        this.copyToFrameCanvas(wrapped.canvas);
        this.currentTime = wrapped.timestamp;
        this.callbacks.onFrame(this.frameCanvas, wrapped.timestamp);
        this.callbacks.onTimeUpdate(wrapped.timestamp);
      }

      if (!this.disposed && sessionId === this.playSessionId) {
        this.isPlaying = false;
        this.stopAudioNodes();
        this.callbacks.onEnded();
      }
    } catch {
      if (!this.disposed && sessionId === this.playSessionId) {
        this.pause();
      }
    }
  }

  private async runAudioLoop(
    sessionId: number,
    startTime: number
  ): Promise<void> {
    if (!this.audioSink) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.gainNode) return;

    this.audioAnchorCtxTime = ctx.currentTime + 0.04;

    try {
      for await (const wrapped of this.audioSink.buffers(startTime)) {
        if (this.disposed || sessionId !== this.playSessionId) return;

        const rate = Math.max(0.25, this.playbackRate);
        const startOffsetS = (wrapped.timestamp - startTime) / rate;
        const when = this.audioAnchorCtxTime + startOffsetS;
        const durationS = wrapped.duration / rate;

        if (when + durationS < ctx.currentTime) {
          continue;
        }

        while (
          when > ctx.currentTime + 0.45 &&
          !this.disposed &&
          sessionId === this.playSessionId
        ) {
          await new Promise<void>((r) => window.setTimeout(r, 35));
        }

        if (this.disposed || sessionId !== this.playSessionId) return;

        const source = ctx.createBufferSource();
        source.buffer = wrapped.buffer;
        source.playbackRate.value = rate;
        source.connect(this.gainNode);

        this.activeAudioNodes.add(source);
        source.onended = () => {
          this.activeAudioNodes.delete(source);
          try {
            source.disconnect();
          } catch {
            // Ignore cleanup error.
          }
        };

        const playWhen = Math.max(ctx.currentTime, when);
        const bufferOffset =
          when < ctx.currentTime ? (ctx.currentTime - when) * rate : 0;
        if (bufferOffset < wrapped.buffer.duration) {
          source.start(playWhen, bufferOffset);
        }
      }
    } catch {
      // Ignore audio decode interruptions during rapid seek/dispose.
    }
  }

  dispose(): void {
    this.disposed = true;
    this.pause();
    this.videoSink = null;
    this.audioSink = null;
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.gainNode = null;
    }
    this.input.dispose();
  }
}
