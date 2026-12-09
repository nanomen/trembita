export class Voice {
  constructor(send, report) {
    this.send = send;
    this.report = report;
    this.stream = null;
    this.pc = null;
    this.sender = null;
    this.queue = [];
    this.ctx = null;
    this.workletReady = null;
    this.capture = null;
    this.peerPresent = false;
    this.playAt = 0;
    this.micBusy = false;
    this.generation = 0;
    this.peerState = "";
    this.audio = new Audio();
    this.audio.autoplay = true;
  }
  status(note = "") {
    this.report({
      on: !!this.stream,
      busy: this.micBusy,
      peer: this.peerState,
      note,
    });
  }
  unlock() {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    } catch {}
  }
  receive(frame) {
    if (!this.ctx || frame.byteLength !== 1280 || !this.peerPresent) return;
    if (this.ctx.state !== "running") {
      this.status("Нажми «Слушать», чтобы разрешить звук напарника.");
      return;
    }
    if (this.playAt > this.ctx.currentTime + 0.28) return;
    const ctx = this.ctx,
      raw = new Int16Array(frame),
      buffer = ctx.createBuffer(1, raw.length, 16000);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < raw.length; i++) channel[i] = raw[i] / 32768;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    this.playAt = Math.max(this.playAt, ctx.currentTime + 0.045);
    node.start(this.playAt);
    this.playAt += buffer.duration;
    node.onended = () => node.disconnect();
  }
  async captureForRelay(stream) {
    this.unlock();
    const ctx = this.ctx;
    if (!ctx?.audioWorklet) return;
    this.workletReady ??= ctx.audioWorklet.addModule(
      "./assets/voice-worklet.js",
    );
    await this.workletReady;
    if (this.stream !== stream) return;
    const source = ctx.createMediaStreamSource(stream),
      worklet = new AudioWorkletNode(ctx, "microphone-frames"),
      silent = ctx.createGain();
    silent.gain.value = 0;
    source.connect(worklet).connect(silent).connect(ctx.destination);
    worklet.port.onmessage = (e) => {
      if (
        this.stream === stream &&
        this.peerPresent &&
        this.pc?.connectionState !== "connected"
      )
        this.send(e.data);
    };
    this.capture = { source, worklet, silent };
  }
  endCapture() {
    if (!this.capture) return;
    const { source, worklet, silent } = this.capture;
    source.disconnect();
    worklet.disconnect();
    worklet.port.close();
    silent.disconnect();
    this.capture = null;
  }
  detach() {
    this.peerPresent = false;
    this.playAt = 0;
    if (this.pc) {
      this.pc.onconnectionstatechange = null;
      this.pc.onicecandidate = null;
      this.pc.close();
    }
    this.pc = null;
    this.sender = null;
    this.queue = [];
    this.audio.srcObject = null;
    this.peerState = "";
    this.status();
  }
  stop() {
    this.generation++;
    this.endCapture();
    this.detach();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.micBusy = false;
    this.status();
  }
  async toggle() {
    if (this.micBusy) return;
    if (this.stream) {
      this.endCapture();
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
      if (this.sender) await this.sender.replaceTrack(null).catch(() => {});
      this.status();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.status("Микрофону нужен HTTPS или localhost.");
      return;
    }
    this.unlock();
    const generation = this.generation;
    this.micBusy = true;
    this.status();
    let note = "";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      if (generation !== this.generation) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      const track = stream.getAudioTracks()[0];
      track.onended = () => {
        if (this.stream === stream) {
          this.stream = null;
          this.status("Микрофон отключён устройством.");
        }
      };
      if (this.sender) await this.sender.replaceTrack(track);
      await this.captureForRelay(stream);
    } catch (e) {
      note =
        e.name === "NotAllowedError"
          ? "Доступ к микрофону закрыт в настройках браузера."
          : "Не удалось включить микрофон. Проверь устройство.";
    } finally {
      if (generation === this.generation) {
        this.micBusy = false;
        this.status(note);
      }
    }
  }
  async connect({ initiator, iceServers }) {
    this.detach();
    this.peerPresent = true;
    if (!window.RTCPeerConnection) {
      this.status();
      return;
    }
    const pc = new RTCPeerConnection({ iceServers });
    this.pc = pc;
    this.peerState = "connecting";
    this.status();
    pc.onconnectionstatechange = () => {
      if (this.pc === pc) {
        this.peerState = pc.connectionState;
        this.status();
      }
    };
    pc.onicecandidate = (e) => {
      if (e.candidate && this.pc === pc)
        this.send({ type: "voice", candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      this.audio.srcObject = new MediaStream([e.track]);
      e.track.onunmute = () => this.play();
      this.play();
    };
    if (initiator) {
      this.sender = pc.addTransceiver("audio", {
        direction: "sendrecv",
      }).sender;
      await this.sender.replaceTrack(this.stream?.getAudioTracks()[0] || null);
      await pc.setLocalDescription(await pc.createOffer());
      if (this.pc === pc)
        this.send({ type: "voice", sdp: pc.localDescription });
    }
  }
  async play() {
    this.unlock();
    if (this.audio.srcObject)
      try {
        await this.audio.play();
      } catch {
        this.status("Нажми «Слушать», чтобы разрешить звук напарника.");
      }
  }
  async signal(m) {
    const pc = this.pc;
    if (!pc) return;
    if (m.sdp) {
      await pc.setRemoteDescription(m.sdp);
      if (this.pc !== pc) return;
      if (m.sdp.type === "offer") {
        const t = pc.getTransceivers()[0];
        t.direction = "sendrecv";
        this.sender = t.sender;
        await this.sender.replaceTrack(
          this.stream?.getAudioTracks()[0] || null,
        );
        await pc.setLocalDescription(await pc.createAnswer());
        if (this.pc === pc)
          this.send({ type: "voice", sdp: pc.localDescription });
      }
      for (const candidate of this.queue.splice(0))
        await pc.addIceCandidate(candidate);
    } else if (m.candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(m.candidate);
      else this.queue.push(m.candidate);
    }
  }
}
