// Tone.js 音效：環境音、抽屜、翻紙、印刷機、人物說話、收音機。
// 瀏覽器規定須在使用者第一次點擊後才能發聲，所以全部延後到 unlock() 建立。
const T = () => window.Tone;

export function createAudio() {
  let ready = false, enabled = true, nodes = null, radioPart = null;

  async function unlock() {
    if (ready || !T()) return;
    try { await T().start(); } catch { return; }
    const Tone = T();
    const master = new Tone.Volume(-6).toDestination();
    const reverb = new Tone.Reverb({ decay: 1.8, wet: .18 }).connect(master);

    // 室內底噪
    const room = new Tone.Noise('brown').connect(new Tone.Filter(260, 'lowpass').connect(new Tone.Volume(-40).connect(master)));
    room.start();
    // 印刷機低鳴
    const hum = new Tone.Oscillator(55, 'sawtooth');
    const humVol = new Tone.Volume(-44);
    hum.connect(new Tone.Filter(180, 'lowpass').connect(humVol.connect(master)));
    hum.start();

    const clunk = new Tone.MembraneSynth({ pitchDecay: .02, octaves: 3, envelope: { attack: .001, decay: .12, sustain: 0 } }).connect(new Tone.Volume(-30).connect(master));
    const slide = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: .02, decay: .28, sustain: 0 } }).connect(new Tone.Filter(900, 'bandpass').connect(new Tone.Volume(-14).connect(reverb)));
    const thunk = new Tone.MembraneSynth({ pitchDecay: .01, octaves: 2, envelope: { attack: .001, decay: .18, sustain: 0 } }).connect(new Tone.Volume(-16).connect(reverb));
    const rustle = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: .005, decay: .09, sustain: 0 } }).connect(new Tone.Filter(3200, 'highpass').connect(new Tone.Volume(-24).connect(master)));
    const metal = new Tone.MetalSynth({ envelope: { attack: .001, decay: .08, release: .02 }, harmonicity: 3.1, resonance: 1800, octaves: 1 }).connect(new Tone.Volume(-28).connect(master));
    metal.frequency.value = 320;
    const voice = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .005, decay: .08, sustain: 0, release: .05 } }).connect(new Tone.Volume(-20).connect(reverb));
    const chime = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: .01, decay: .6, sustain: .1, release: .8 } }).connect(new Tone.Volume(-18).connect(reverb));
    const radioSynth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square8' }, envelope: { attack: .01, decay: .2, sustain: .3, release: .4 } });
    const radioFilter = new Tone.Filter(1800, 'lowpass');
    const radioVol = new Tone.Volume(-24);
    radioSynth.chain(radioFilter, radioVol, reverb);
    const radioBass = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .01, decay: .3, sustain: .2, release: .3 } }).chain(new Tone.Volume(-20), master);

    nodes = { Tone, master, humVol, clunk, slide, thunk, rustle, metal, voice, chime, radioSynth, radioBass };
    ready = true;
    master.mute = !enabled;
  }

  const safe = (fn) => (...a) => { if (!ready || !enabled) return; try { fn(...a); } catch (e) { /* 音效失敗不影響操作 */ } };

  const api = {
    unlock,
    get enabled() { return enabled; },
    setEnabled(v) { enabled = v; if (nodes) nodes.master.mute = !v; if (!v) api.radio(false); },
    drawerOpen: safe(() => { nodes.slide.triggerAttackRelease('8n'); nodes.thunk.triggerAttackRelease('C2', '16n', '+0.3'); }),
    drawerClose: safe(() => { nodes.slide.triggerAttackRelease('16n'); nodes.thunk.triggerAttackRelease('A1', '16n', '+0.22'); }),
    locked: safe(() => { nodes.metal.triggerAttackRelease('32n'); nodes.metal.triggerAttackRelease('32n', '+0.09'); }),
    paper: safe(() => nodes.rustle.triggerAttackRelease('16n')),
    click: safe(() => nodes.voice.triggerAttackRelease('G5', '32n')),
    shutter: safe(() => { nodes.metal.triggerAttackRelease('32n'); nodes.rustle.triggerAttackRelease('32n', '+0.05'); }),
    pressClunk: safe((speed) => nodes.clunk.triggerAttackRelease(speed > 2 ? 'E1' : 'C1', '32n')),
    pressLevel: safe((speed) => nodes.humVol.volume.rampTo(-44 + Math.min(speed, 3.5) * 5, .4)),
    speak: safe((text) => {
      const scale = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'];
      const n = Math.min(10, Math.ceil(text.length / 4));
      for (let i = 0; i < n; i++) nodes.voice.triggerAttackRelease(scale[(Math.random() * scale.length) | 0], '32n', `+${i * .085}`);
    }),
    chime: safe(() => nodes.chime.triggerAttackRelease(['E5', 'G5', 'C6'], '8n')),
    tick: safe(() => { }),
    radio(on) {
      if (!ready) return;
      const Tone = nodes.Tone;
      if (radioPart) { radioPart.stop(); radioPart.dispose(); radioPart = null; Tone.Transport.stop(); }
      if (!on || !enabled) return;
      // 原創的輕快小曲（新聞台片頭風格）
      const mel = [['0:0', 'E5'], ['0:0:2', 'G5'], ['0:1', 'C6'], ['0:2', 'B5'], ['0:2:2', 'G5'], ['0:3', 'A5'],
        ['1:0', 'G5'], ['1:0:2', 'E5'], ['1:1', 'F5'], ['1:2', 'D5'], ['1:3', 'G5'],
        ['2:0', 'E5'], ['2:0:2', 'G5'], ['2:1', 'C6'], ['2:2', 'D6'], ['2:2:2', 'C6'], ['2:3', 'A5'],
        ['3:0', 'G5'], ['3:1', 'E5'], ['3:1:2', 'D5'], ['3:2', 'C5']];
      const bass = [['0:0', 'C3'], ['0:2', 'G2'], ['1:0', 'F2'], ['1:2', 'G2'], ['2:0', 'A2'], ['2:2', 'E2'], ['3:0', 'F2'], ['3:2', 'C3']];
      Tone.Transport.bpm.value = 116;
      radioPart = new Tone.Part((time, v) => {
        if (v.b) nodes.radioBass.triggerAttackRelease(v.n, '4n', time);
        else nodes.radioSynth.triggerAttackRelease(v.n, '8n', time);
      }, [...mel.map(([time, n]) => ({ time, n })), ...bass.map(([time, n]) => ({ time, n, b: 1 }))]);
      radioPart.loop = true; radioPart.loopEnd = '4m';
      radioPart.start(0); Tone.Transport.start();
    },
  };
  return api;
}
