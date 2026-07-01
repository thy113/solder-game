// ============================================================
// 🔊 音效管理器 — Web Audio API 合成，无需外部音频文件
// ============================================================

class SoundManager {
    constructor() {
        this.ctx = null;           // AudioContext（延迟初始化，需用户交互后创建）
        this.solderOsc = null;     // 焊接中的白噪声振荡器
        this.solderGain = null;    // 焊接音量节点
    }

    // 初始化（必须在用户点击后调用，浏览器策略）
    init() {
        if (this.ctx) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }

    // --- 焊接开始：滋滋声 ---
    startSoldering() {
        if (!this.ctx) return;
        // 白噪声模拟锡丝融化
        const bufferSize = this.ctx.sampleRate * 0.2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.15;
        }

        this.solderOsc = this.ctx.createBufferSource();
        this.solderOsc.buffer = buffer;
        this.solderOsc.loop = true;

        // 带通滤波，模拟"滋滋"声
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 3000;
        filter.Q.value = 0.5;

        this.solderGain = this.ctx.createGain();
        this.solderGain.gain.value = 0.3;

        this.solderOsc.connect(filter);
        filter.connect(this.solderGain);
        this.solderGain.connect(this.ctx.destination);
        this.solderOsc.start();
    }

    // --- 焊接结束 ---
    stopSoldering() {
        if (this.solderOsc) {
            this.solderGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.05);
            this.solderOsc.stop(this.ctx.currentTime + 0.1);
            this.solderOsc = null;
            this.solderGain = null;
        }
    }

    // --- 焊接中音调变化（随时间变化） ---
    updateSolderTone(time) {
        // 随焊接时间，音调微微升高（模拟温度上升）
        if (!this.ctx || !this.solderGain) return;
        const freq = 2000 + time * 1000;
        // 通过 gain 变化表达
        const vol = 0.2 + Math.min(time * 0.3, 0.4);
        this.solderGain.gain.value = vol;
    }

    // --- 完美焊点：清脆"叮" ---
    playGood() {
        if (!this.ctx) return;
        this._playTone(880, 0.12, 'sine', 0.3);
        setTimeout(() => {
            if (this.ctx) this._playTone(1320, 0.1, 'sine', 0.2);
        }, 80);
    }

    // --- 虚焊：低沉"噗" ---
    playCold() {
        if (!this.ctx) return;
        this._playTone(150, 0.2, 'triangle', 0.25);
    }

    // --- 过热：短促"滋啦" ---
    playBurnt() {
        if (!this.ctx) return;
        this._playTone(200, 0.15, 'sawtooth', 0.2);
    }

    // --- 通电成功：胜利旋律 ---
    playPowerOn() {
        if (!this.ctx) return;
        const notes = [523, 659, 784, 1047];  // C5 E5 G5 C6
        notes.forEach((freq, i) => {
            setTimeout(() => {
                if (this.ctx) this._playTone(freq, 0.2, 'sine', 0.25);
            }, i * 150);
        });
    }

    // --- 短路/失败 ---
    playShortCircuit() {
        if (!this.ctx) return;
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                if (this.ctx) this._playTone(100 + Math.random() * 200, 0.08, 'sawtooth', 0.15);
            }, i * 40);
        }
    }

    // --- 按钮点击 ---
    playClick() {
        if (!this.ctx) return;
        this._playTone(660, 0.06, 'sine', 0.15);
    }

    // --- 元件吸附到位 ---
    playSnap() {
        if (!this.ctx) return;
        this._playTone(440, 0.08, 'sine', 0.2);
        setTimeout(() => {
            if (this.ctx) this._playTone(660, 0.06, 'sine', 0.15);
        }, 60);
    }

    // --- 底层：播放一个音调 ---
    _playTone(freq, duration, type = 'sine', volume = 0.3) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.value = freq;

        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + duration + 0.01);
    }
}

// 全局单例
const sound = new SoundManager();
