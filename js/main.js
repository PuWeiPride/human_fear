let appState = {
    currentView: 'entry',
    selectedFearId: null,
    totalVisitors: parseInt(localStorage.getItem('totalVisitors') || '0')
};

// 10条随机文案供分享完成后显示
const sharingMessages = [
    "你点亮了一座孤岛",
    "每一个故事都是一道光",
    "你的分享是给世界的礼物",
    "恐惧不再是秘密，就失去了力量",
    "你与无数人有了连结",
    "勇气是会传染的",
    "谢谢你的分享",
    "你正在创造改变",
    "你并不孤单",
    "这是勇敢的一步"
];

// 10条随机文案供恐惧提交后显示
const fearSubmitMessages = [
    "你直视了深渊，深渊亦凝视于你",
    "恐惧被说出，就不再是秘密",
    "原来它也可以被如此平静地对待",
    "你为自己的勇气留下了一颗星",
    "暗夜之中，你选择点亮自己",
    "这是你与恐惧的一次对视",
    "你正在改写关于恐惧的故事",
    "承认恐惧，本身就是一种力量",
    "你的恐惧被听见了",
    "这片星海因为有你而不同"
];

// ==================== 背景音乐 — 纯音频加载 ====================
const SoundManager = {
    _enabled: true,
    _ambientOn: false,
    _bgAudio: null,
    _muted: false,

    startAmbient() {
        if (this._ambientOn || !this._enabled) return;
        this._ambientOn = true;
        if (this._bgAudio) {
            if (!this._muted) this._bgAudio.play().catch(function(){});
            return;
        }
        var audio = new Audio();
        audio.src = 'audio/ambient.mp3';
        audio.loop = true;
        audio.volume = 0.35;
        audio.preload = 'auto';
        this._bgAudio = audio;
        audio.play().catch(function(){});
    },

    cameraShutter() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        // 两层噪声叠加 — 更明显的快门感
        var buf1 = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
        var d1 = buf1.getChannelData(0);
        for (var i = 0; i < d1.length; i++) {
            d1[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d1.length, 2);
        }
        var n1 = ctx.createBufferSource(); n1.buffer = buf1;
        var bp1 = ctx.createBiquadFilter(); bp1.type = 'bandpass';
        bp1.frequency.setValueAtTime(2500, now); bp1.Q.setValueAtTime(0.6, now);
        var g1 = ctx.createGain();
        g1.gain.setValueAtTime(0.3, now); g1.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        n1.connect(bp1); bp1.connect(g1); g1.connect(ctx.destination);
        n1.start(now); n1.stop(now + 0.12);
        // 第二层 — 低频厚重咔嚓
        var buf2 = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
        var d2 = buf2.getChannelData(0);
        for (var j = 0; j < d2.length; j++) {
            d2[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d2.length, 4);
        }
        var n2 = ctx.createBufferSource(); n2.buffer = buf2;
        var bp2 = ctx.createBiquadFilter(); bp2.type = 'lowpass';
        bp2.frequency.setValueAtTime(800, now);
        var g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.25, now); g2.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        n2.connect(bp2); bp2.connect(g2); g2.connect(ctx.destination);
        n2.start(now + 0.02); n2.stop(now + 0.1);
    },

    clothTear() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var bufSize = ctx.sampleRate * 0.25;
        var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < bufSize; i++) {
            var t = i / bufSize;
            var env = Math.pow(1 - t, 2.5) * (0.3 + 0.7 * Math.sin(t * 60));
            d[i] = (Math.random() * 2 - 1) * env;
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1500, now);
        bp.Q.setValueAtTime(1.5, now);
        var g = ctx.createGain();
        g.gain.setValueAtTime(1, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.35);
    },

    rippleChime() {
        var ctx = null;
        // 兼容性处理
        try { 
            ctx = new (window.AudioContext || window.webkitAudioContext)(); 
        } catch(e) { 
            return; 
        }
        
        var now = ctx.currentTime;
        
        // 五声音阶，保持随机和谐感
        var steps = [0, 2, 4, 7, 9];
        var step = steps[Math.floor(Math.random() * steps.length)];
        
        // 以 G4 (392Hz) 为基准，音色更明亮清晰
        var freq = 392.00 * Math.pow(2, step / 12);
        
        // --- 主音色 ---
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        
        // 'sine' 波更柔和，更接近钟声/铃声的本质
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        
        // --- 音量包络 (ADSR风格) ---
        // 快速启动，然后指数衰减，制造“敲击”感
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.01, now + 0.02); // ✅ 音量减半 (原为 0.12)
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.9); // 更长的自然衰减
        
        // --- 添加微微的颤音 (LFO) ---
        var lfo = ctx.createOscillator();
        var lfoGain = ctx.createGain();
        
        lfo.frequency.setValueAtTime(5, now); // 5Hz 的调制频率，模拟自然颤音
        lfoGain.gain.setValueAtTime(1.5, now); // 轻微的调制幅度
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        
        // --- 连接并播放 ---
        osc.connect(g);
        g.connect(ctx.destination);
        
        osc.start(now);
        lfo.start(now); // 启动LFO
        
        // 停止所有振荡器
        var stopTime = now + 1.0;
        osc.stop(stopTime);
        lfo.stop(stopTime);
        
        // 清理：避免节点堆积（在旧版浏览器中很重要）
        osc.onended = function() {
            g.disconnect();
            lfo.disconnect();
            lfoGain.disconnect();
        };
    },

    // ==================== 鱼点汇聚扫光音效 — 8 组备案 ====================
    // 当前启用: 备案1 — 正弦滑音扫光。切换方法: 将 fishSwarm 函数体替换为下方任一备案。
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var harmonics = [1, 2, 3, 4];
        for (var h = 0; h < harmonics.length; h++) {
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = h === 0 ? 'sine' : 'sine';
            var base = 150 * harmonics[h];
            osc.frequency.setValueAtTime(base, now);
            osc.frequency.exponentialRampToValueAtTime(base * 10, now + 1.5);
            g.gain.setValueAtTime(0, now);
            g.gain.linearRampToValueAtTime(0.04 / harmonics[h], now + 0.1);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now); osc.stop(now + 2.0);
        }
    },

    /*
    // 备案2 — 三角波琶音阶：五声音阶快速上行，像琴弦被拨动
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var notes = [262,294,330,349,392,440,523,587,659,784,880,1047,1175,1318,1568];
        for (var i = 0; i < notes.length; i++) {
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(notes[i], now + i * 0.07);
            osc.frequency.setValueAtTime(notes[i] * 1.002, now + i * 0.07 + 0.02);
            g.gain.setValueAtTime(0, now + i * 0.07);
            g.gain.linearRampToValueAtTime(0.03, now + i * 0.07 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.35);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now + i * 0.07); osc.stop(now + i * 0.07 + 0.45);
        }
    },

    // 备案3 — 噪声带通扫描：白色噪声经过带通滤波器向上扫频
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var bufSize = ctx.sampleRate * 2.5;
        var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
        var noise = ctx.createBufferSource(); noise.buffer = buf;
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.setValueAtTime(200, now);
        bp.frequency.exponentialRampToValueAtTime(3000, now + 2.0);
        bp.Q.setValueAtTime(3, now);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.05, now + 0.15);
        g.gain.setValueAtTime(0.04, now + 1.2);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        noise.connect(bp); bp.connect(g); g.connect(ctx.destination);
        noise.start(now); noise.stop(now + 2.5);
    },

    // 备案4 — 双正弦合唱扫：两路detuned正弦交错滑音
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        for (var ch = 0; ch < 2; ch++) {
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(150, now + ch * 0.06);
            osc.frequency.exponentialRampToValueAtTime(2200, now + ch * 0.06 + 1.6);
            osc.detune.setValueAtTime(ch === 0 ? -8 : 8, now);
            g.gain.setValueAtTime(0, now + ch * 0.06);
            g.gain.linearRampToValueAtTime(0.04, now + ch * 0.06 + 0.1);
            g.gain.exponentialRampToValueAtTime(0.001, now + ch * 0.06 + 2.0);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now + ch * 0.06); osc.stop(now + ch * 0.06 + 2.2);
        }
    },

    // 备案5 — 锯波低音扫 + 高音铃：厚重与清亮双层
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        // 锯波低扫
        var saw = ctx.createOscillator();
        var sg = ctx.createGain();
        saw.type = 'sawtooth';
        saw.frequency.setValueAtTime(60, now);
        saw.frequency.exponentialRampToValueAtTime(400, now + 1.8);
        sg.gain.setValueAtTime(0, now);
        sg.gain.linearRampToValueAtTime(0.025, now + 0.15);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(600, now);
        saw.connect(lp); lp.connect(sg); sg.connect(ctx.destination);
        saw.start(now); saw.stop(now + 2.4);
        // 高音铃点缀
        var bells = [784,880,1047,1175,1318,1568];
        for (var i = 0; i < 6; i++) {
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(bells[i], now + 0.6 + i * 0.15);
            g.gain.setValueAtTime(0, now + 0.6 + i * 0.15);
            g.gain.linearRampToValueAtTime(0.02, now + 0.6 + i * 0.15 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.6 + i * 0.15 + 0.5);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now + 0.6 + i * 0.15); osc.stop(now + 0.6 + i * 0.15 + 0.6);
        }
    },

    // 备案6 — 反向扫光：从高到低滑落，像光扫过后尾迹
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2400, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 1.6);
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.1);
        g.gain.setValueAtTime(0.04, now + 0.8);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 2.0);
    },

    // 备案7 — 泛音列多层扫：基频+2倍+3倍+4倍同时滑音
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var harmonics = [1, 2, 3, 4];
        for (var h = 0; h < harmonics.length; h++) {
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = h === 0 ? 'sine' : 'sine';
            var base = 150 * harmonics[h];
            osc.frequency.setValueAtTime(base, now);
            osc.frequency.exponentialRampToValueAtTime(base * 10, now + 1.5);
            g.gain.setValueAtTime(0, now);
            g.gain.linearRampToValueAtTime(0.04 / harmonics[h], now + 0.1);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now); osc.stop(now + 2.0);
        }
    },

    // 备案8 — 钢琴式五声音阶上滑：5音快速连奏，尾音重叠回荡
    fishSwarm() {
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return; }
        var now = ctx.currentTime;
        var notes = [262,330,392,523,659,784,1047,1318];
        for (var i = 0; i < notes.length; i++) {
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(notes[i], now + i * 0.1);
            g.gain.setValueAtTime(0, now + i * 0.1);
            g.gain.linearRampToValueAtTime(0.035, now + i * 0.1 + 0.012);
            g.gain.linearRampToValueAtTime(0.015, now + i * 0.1 + 0.25);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 1.2);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now + i * 0.1); osc.stop(now + i * 0.1 + 1.4);
        }
    },
    */

    clickendSound: function() {
        if (!this._enabled) return;
        var audio = new Audio();
        audio.src = 'audio/click.mp3';
        audio.volume = 0.3;
        audio.play().catch(function(){});
    },
    // 【位置1：启动页点击【进入暗夜】时的音效】 'audio/click.mp3'

    logoBurstSound: function() {
        if (!this._enabled) return;
        var audio = new Audio();
        audio.src = 'audio/inception.mp3';
        audio.volume = 0.3;
        audio.play().catch(function(){});
    },
    // 【位置2：logo炸开音效】 'audio/inception.mp3'

    stopAmbient() {
        this._ambientOn = false;
        if (!this._bgAudio) return;
        var audio = this._bgAudio;
        var fadeOut = setInterval(function() {
            audio.volume = Math.max(0, audio.volume - 0.002);
            if (audio.volume <= 0) { clearInterval(fadeOut); audio.pause(); }
        }, 80);
    },

    toggleMute() {
        this._muted = !this._muted;
        var btn = document.querySelector('.btn-sound-toggle');
        if (!this._bgAudio) return this._muted;
        if (this._muted) {
            this._bgAudio.pause();
            if (btn) btn.innerHTML = '&#x1F507;';
        } else if (this._ambientOn) {
            this._bgAudio.play().catch(function(){});
            if (btn) btn.innerHTML = '&#x1F50A;';
        }
        return this._muted;
    },

    enable() { this._enabled = true; },
    disable() { this._enabled = false; }
};

// ==================== 工具函数：基于ID的伪随机 ====================
function seededRandomFromId(id) {
    // 从ID提取数字部分作为种子
    let seed = 0;
    if (id) {
        const match = id.match(/\d+/);
        if (match) {
            seed = parseInt(match[0]);
        } else {
            for (let i = 0; i < id.length; i++) {
                seed = (seed * 31 + id.charCodeAt(i)) % 1000000;
            }
        }
    }
    // 简单的LCG随机数生成器
    return function() {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
    };
}

// ==================== 工具函数：从cureMessages随机选一条 ====================
function getRandomCureMessage(fear) {
    if (!fear || !fear.cureMessages || fear.cureMessages.length === 0) return null;
    const random = seededRandomFromId(fear.id);
    const index = Math.floor(random() * fear.cureMessages.length);
    return fear.cureMessages[index];
}

// ==================== 工具函数：节流 ====================
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// ==================== 宇宙暗物质黑烟 + 3D环绕灯光 ====================
class CosmicSmoke {
    constructor() {
        this.canvas = document.getElementById('smoke-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.wisps = [];
        this.lights = [];
        this.resize();
        this.init();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.init();
    }

    init() {
        this.wisps = [];
        this.lights = [];
        var w = this.canvas.width;
        var h = this.canvas.height;
        var now = Date.now();

        for (var i = 0; i < 50; i++) {
            this.wisps.push({
                x: Math.random() * w,
                y: Math.random() * h,
                r: 80 + Math.random() * 300,
                vx: (Math.random() - 0.5) * 0.15,
                vy: (Math.random() - 0.5) * 0.08 - 0.12,
                opacity: 0.05 + Math.random() * 0.09,
                phase: Math.random() * Math.PI * 2,
                speed: 0.002 + Math.random() * 0.006
            });
        }

        for (var j = 0; j < 4; j++) {
            var light = {
                x: Math.random() * w,
                y: Math.random() * h,
                r: 200 + Math.random() * 400,
                opacity: 0,
                targetOpacity: 0,
                hue: 220 + Math.random() * 40,
                nextChange: now + 3000 + Math.random() * 12000
            };
            if (j < 2) {
                light.opacity = 0.04 + Math.random() * 0.03;
                light.targetOpacity = light.opacity;
                light.nextChange = now + 2000;
            }
            this.lights.push(light);
        }

        this.draw();
        this.animate();
    }

    animate() {
        if (!this.ctx) return;
        var now = Date.now();

        for (var i = 0; i < this.wisps.length; i++) {
            var wisp = this.wisps[i];
            wisp.x += wisp.vx + Math.sin(now * wisp.speed + wisp.phase) * 0.08;
            wisp.y += wisp.vy;
            wisp.phase += 0.003;
            if (wisp.x < -wisp.r) wisp.x = this.canvas.width + wisp.r;
            if (wisp.x > this.canvas.width + wisp.r) wisp.x = -wisp.r;
            if (wisp.y < -wisp.r) wisp.y = this.canvas.height + wisp.r;
            if (wisp.y > this.canvas.height + wisp.r) {
                wisp.y = -wisp.r;
                wisp.x = Math.random() * this.canvas.width;
            }
        }

        for (var j = 0; j < this.lights.length; j++) {
            var light = this.lights[j];
            if (now > light.nextChange) {
                light.x = Math.random() * this.canvas.width;
                light.y = Math.random() * this.canvas.height;
                light.r = 150 + Math.random() * 500;
                light.hue = 210 + Math.random() * 60;
                light.targetOpacity = 0.02 + Math.random() * 0.06;
                light.nextChange = now + 5000 + Math.random() * 15000;
            }
            light.opacity += (light.targetOpacity - light.opacity) * 0.02;
        }

        this.draw();
        requestAnimationFrame(() => this.animate());
    }

    draw() {
        var ctx = this.ctx;
        var w = this.canvas.width;
        var h = this.canvas.height;
        ctx.clearRect(0, 0, w, h);

        for (var j = 0; j < this.lights.length; j++) {
            var light = this.lights[j];
            if (light.opacity < 0.001) continue;
            var gradient = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.r);
            gradient.addColorStop(0, 'hsla(' + light.hue + ', 60%, 40%, ' + light.opacity + ')');
            gradient.addColorStop(0.5, 'hsla(' + light.hue + ', 40%, 15%, ' + (light.opacity * 0.4) + ')');
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
        }

        for (var i = 0; i < this.wisps.length; i++) {
            var wisp = this.wisps[i];
            var g = ctx.createRadialGradient(wisp.x, wisp.y, 0, wisp.x, wisp.y, wisp.r);
            g.addColorStop(0, 'rgba(30, 40, 80, ' + (wisp.opacity * 1.1) + ')');
            g.addColorStop(0.25, 'rgba(4, 4, 14, ' + (wisp.opacity * 0.8) + ')');
            g.addColorStop(0.6, 'rgba(2, 2, 6, ' + (wisp.opacity * 0.4) + ')');
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.fillRect(wisp.x - wisp.r, wisp.y - wisp.r, wisp.r * 2, wisp.r * 2);
        }
    }
}

class StarBackground {
    constructor() {
        this.canvas = document.getElementById('star-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.stars = [];
        this.scrollY = 0;
        this.resize();
        this.init();
        
        window.addEventListener('resize', () => this.resize());
        
        // 监听滚动！视差效果！
        const scrollContainer = document.getElementById('scroll-container');
        if (scrollContainer) {
            scrollContainer.addEventListener('scroll', (e) => {
                this.scrollY = scrollContainer.scrollTop;
            });
        }
    }
    
    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.init(); // 重新生成星星
    }
    
    init() {
        this.stars = [];
        const area = this.canvas.width * this.canvas.height;
        const density = 0.0015;
        const starCount = Math.max(250, Math.floor(area * density));
        
        for (let i = 0; i < starCount; i++) {
            const depth = Math.random();
            this.stars.push({
                x: Math.random() * this.canvas.width * 1.5 - this.canvas.width * 0.25,
                y: Math.random() * this.canvas.height * 3 - this.canvas.height * 0.5,
                baseY: Math.random() * this.canvas.height * 3 - this.canvas.height * 0.5,
                size: Math.random() * 1.8 + 0.4,
                opacity: Math.random() * 0.6 + 0.15,
                twinkle: Math.random() * 0.02 + 0.01,
                phase: Math.random() * Math.PI * 2,
                depth: depth,
                parallax: 0.1 + depth * 0.3,
                // 渐亮过渡属性
                _lit: false,
                _lightStart: 0,
                _lightDuration: 0
            });
        }
        this.draw();
        this.animate();
    }

    beginAwakening() {
        var now = Date.now();
        var remaining = this.stars.slice();
        var shuffled = [];
        while (remaining.length > 0) {
            var idx = Math.floor(Math.random() * remaining.length);
            shuffled.push(remaining.splice(idx, 1)[0]);
        }
        var delay = 0;
        for (var i = 0; i < shuffled.length; i++) {
            (function(star, d) {
                setTimeout(function() {
                    star._lit = true;
                    star._lightStart = Date.now();
                    star._lightDuration = 300 + Math.random() * 600;
                }, d);
            })(shuffled[i], delay);
            delay += 25 + Math.random() * 60;
        }
    }
    
    animate() {
        if (!this.ctx) return;
        
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
    
    draw() {
        if (!this.ctx) return;
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        var now = Date.now();
        
        for (let star of this.stars) {
            star.phase += star.twinkle;
            const naturalTwinkle = 0.6 + Math.sin(star.phase) * 0.4;
            
            const parallaxY = this.scrollY * star.parallax;
            const y = star.baseY - parallaxY;
            
            let finalY = y % (this.canvas.height * 3);
            if (finalY < -this.canvas.height) finalY += this.canvas.height * 3;
            if (finalY > this.canvas.height * 2) finalY -= this.canvas.height * 3;
            
            if (finalY > -50 && finalY < this.canvas.height + 50) {
                this.ctx.save();

                // 计算亮度：渐亮过渡
                var alpha = 0;
                var drawSize = star.size;
                var flashBoost = false;

                if (star._lit) {
                    var elapsed = now - star._lightStart;
                    if (elapsed < star._lightDuration) {
                        // 渐亮：0→1 缓入
                        var t = elapsed / star._lightDuration;
                        alpha = (1 - Math.pow(1 - t, 3)) * (0.15 + star.opacity * 0.85);
                        flashBoost = t < 0.4;
                    } else {
                        alpha = star.opacity * naturalTwinkle;
                    }
                } else {
                    alpha = 0;
                }

                this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
                
                let color = '#FFFFFF';
                if (star.size > 1.2) color = '#E6F0FF';
                if (star.size > 1.6) color = '#FFF3E6';
                
                this.ctx.fillStyle = color;
                this.ctx.beginPath();
                if (flashBoost) {
                    drawSize = star.size * (2.5 - 1.5 * (elapsed / star._lightDuration));
                }
                this.ctx.arc(star.x, finalY, drawSize, 0, Math.PI * 2);
                this.ctx.fill();

                this.ctx.restore();
            }
        }
    }
}

class NightScrollManager {
    constructor() {
        try {
            console.log('NightScrollManager 构造函数开始');
            this.container = document.getElementById('scroll-container');
            this.content = document.getElementById('scroll-content');
            this.lightPoints = [];
            this.selectedPoint = null;
            this.awakenedPoint = null;
            this.touchStartPos = null;
            this.touchStartTime = null;
            this.hasActivated = false;
            
            console.log('content存在: ' + !!this.content);
            if (this.content) {
                console.log('开始generateLightPoints');
                this.generateLightPoints();
                console.log('generateLightPoints完成');
                this.setupEventListeners();
                console.log('setupEventListeners完成');
            }
            console.log('NightScrollManager 构造函数结束');
        } catch (e) {
            console.error('NightScrollManager 构造函数错误: ' + e.message);
            console.error(e.stack);
        }
    }
    
    activate(targetStarId) {
        console.log('NightScrollManager.activate() 被调用, targetStarId:', targetStarId);
        if (this.hasActivated) return;
        this.hasActivated = true;

        var self = this;
        this.setupScrollActivation();

        // 第一步：背景Canvas星星→逐颗渐亮
        if (window.starBg) {
            window.starBg.beginAwakening();
        }

        // 目标星特殊唤醒
        setTimeout(function() {
            var tp = self._targetPoint;
            if (tp) {
                tp.element.classList.add('target-star', 'visible');
                setTimeout(function() { tp.element.classList.remove('target-star'); }, 3000);
            }
            self.startClickHints();
        }, 800);

        // 随机点亮一个粒子（吸引注意）
        setTimeout(function() {
            if (self.lightPoints.length > 0) {
                var randomIdx = Math.floor(Math.random() * self.lightPoints.length);
                var point = self.lightPoints[randomIdx];
                self.highlightParticle(point.element);
                setTimeout(function() {
                    self.unhighlightParticle(point.element);
                }, 1500);
            }
        }, 1200);

        if (this._targetPoint) {
            var targetY = this._targetPoint.y - window.innerHeight * 0.35;
            var scrollHeight = this.container.scrollHeight - window.innerHeight;
            targetY = Math.max(0, Math.min(scrollHeight, targetY));
            this.container.scrollTop = targetY;
            window.scrollTo(0, 0);
        }
    }

    startClickHints() {
        var self = this;
        var schedule = function() {
            if (!self.hasActivated) return;
            var visible = [];
            for (var i = 0; i < self.lightPoints.length; i++) {
                if (self.lightPoints[i].element.classList.contains('visible')) {
                    visible.push(self.lightPoints[i]);
                }
            }
            if (visible.length === 0) { self._hintTimer = setTimeout(schedule, 2000); return; }
            var target = visible[Math.floor(Math.random() * visible.length)];
            var el = target.element;
            el.classList.add('tap-hint');
            setTimeout(function() { el.classList.remove('tap-hint'); }, 2200);
            self._hintTimer = setTimeout(schedule, 6000);
        };
        schedule();
    }

    prePosition(targetStarId) {
        if (!targetStarId) return;
        for (var i = 0; i < this.lightPoints.length; i++) {
            if (this.lightPoints[i].fear.id === targetStarId) {
                this._targetPoint = this.lightPoints[i];
                break;
            }
        }
        if (!this._targetPoint) return;

        var targetY = this._targetPoint.y - window.innerHeight * 0.35;
        var scrollHeight = this.container.scrollHeight - window.innerHeight;
        targetY = Math.max(0, Math.min(scrollHeight, targetY));
        this.container.scrollTop = targetY;
        window.scrollTo(0, 0);
    }

    forceUpdateVisibility() {
        var scrollTop = this.container.scrollTop;
        var viewportHeight = window.innerHeight;
        var viewportTop = scrollTop;
        var viewportBottom = scrollTop + viewportHeight;
        var buffer = 120;

        var entering = [];

        for (var i = 0; i < this.lightPoints.length; i++) {
            var point = this.lightPoints[i];
            var el = point.element;
            var pointTop = point.y;
            var pointBottom = point.y + 100;
            var isInView = pointBottom > viewportTop - buffer && pointTop < viewportBottom + buffer;

            if (isInView) {
                if (!el.classList.contains('visible')) {
                    el.classList.remove('exiting');
                    entering.push({ el: el, order: pointTop - viewportTop });
                }
            } else {
                if (el.classList.contains('visible')) {
                    el.classList.remove('visible');
                    el.classList.add('exiting');
                    setTimeout(function(elem) {
                        elem.classList.remove('exiting', 'visible');
                    }, 400, el);
                }
            }
        }

        entering.sort(function(a, b) { return a.order - b.order; });

        for (var j = 0; j < entering.length; j++) {
            (function(item, delay) {
                setTimeout(function() {
                    item.el.classList.add('visible');
                }, delay);
            })(entering[j], j * 80);
        }
    }

    awakenTargetStar(point) {
        var el = point.element;
        if (!el.classList.contains('visible')) {
            el.classList.remove('exiting');
            el.classList.add('visible');
        }

        el.style.transition = 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
        el.style.transform = 'scale(1.4)';
        
        // 0.6秒后回弹到正常大小
        var self = this;
        setTimeout(function() {
            el.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
            var depth = parseFloat(el.dataset.depth || 0.5);
            var normalScale = 0.7 + depth * 0.5;
            el.style.transform = 'scale(' + normalScale + ')';
        }, 600);
    }
    
    scrollToRandomPosition() {
        var scrollHeight = this.container.scrollHeight - window.innerHeight;
        var randomY = Math.max(0, Math.min(scrollHeight, scrollHeight * 0.15));
        this.container.scrollTop = randomY;
    }
    
    setupScrollActivation() {
        if (!this.container) return;

        if (this._scrollHandler) {
            this.container.removeEventListener('scroll', this._scrollHandler);
        }

        var self = this;
        var ticking = false;
        var pendingScroll = false;
        var visibleTimers = {};
        var exitTimers = {};
        var rafId = null;
        var pendingRevealTimers = [];
        var stopTimeout = null;

        var cancelPending = function() {
            for (var t = 0; t < pendingRevealTimers.length; t++) {
                clearTimeout(pendingRevealTimers[t]);
            }
            pendingRevealTimers = [];
        };

        var updateVisibility = function() {
            ticking = false;
            // 滚动触发→取消排队的揭示
            if (stopTimeout) {
                clearTimeout(stopTimeout);
                stopTimeout = null;
            }
            cancelPending();

            var scrollTop = self.container.scrollTop;
            var viewportHeight = window.innerHeight;
            var viewportTop = scrollTop;
            var viewportBottom = scrollTop + viewportHeight;
            var buffer = 120;

            var entering = [];
            var leaving = [];

            for (var i = 0; i < self.lightPoints.length; i++) {
                var point = self.lightPoints[i];
                var el = point.element;
                var pointTop = point.y;
                var pointBottom = point.y + 100;
                var isInView = pointBottom > viewportTop - buffer && pointTop < viewportBottom + buffer;

                if (isInView) {
                    el.classList.remove('exiting');
                    if (exitTimers[point.fear.id]) {
                        clearTimeout(exitTimers[point.fear.id]);
                        delete exitTimers[point.fear.id];
                        el.classList.remove('exiting');
                    }
                    if (!el.classList.contains('visible') && !visibleTimers[point.fear.id]) {
                        entering.push({ el: el, order: pointTop - viewportTop, id: point.fear.id });
                    }
                } else {
                    if (visibleTimers[point.fear.id]) {
                        clearTimeout(visibleTimers[point.fear.id]);
                        delete visibleTimers[point.fear.id];
                    }
                    if (el.classList.contains('visible') && !exitTimers[point.fear.id]) {
                        leaving.push({ el: el, order: pointTop - viewportTop, id: point.fear.id });
                    }
                }
            }

            entering.sort(function(a, b) { return a.order - b.order; });
            leaving.sort(function(a, b) { return a.order - b.order; });

            for (var j = 0; j < entering.length; j++) {
                (function(item, delay) {
                    visibleTimers[item.id] = setTimeout(function() {
                        item.el.classList.add('visible');
                        delete visibleTimers[item.id];
                    }, delay);
                })(entering[j], j * 80);
            }

            for (var k = 0; k < leaving.length; k++) {
                (function(item, delay) {
                    exitTimers[item.id] = setTimeout(function() {
                        item.el.classList.remove('visible');
                        item.el.classList.add('exiting');
                        setTimeout(function(elem) {
                            elem.classList.remove('exiting', 'visible');
                        }, 400, item.el);
                        delete exitTimers[item.id];
                    }, delay);
                })(leaving[k], k * 60);
            }

            // 滚动停止后收集未点亮粒子，从上到下依次点亮
            if (stopTimeout) clearTimeout(stopTimeout);
            stopTimeout = setTimeout(function() {
                stopTimeout = null;
                var scrollTop = self.container.scrollTop;
                var viewportHeight = window.innerHeight;
                var viewportBottom = scrollTop + viewportHeight;
                var buffer = 120;
                var unrevealed = [];
                for (var si = 0; si < self.lightPoints.length; si++) {
                    var p = self.lightPoints[si];
                    var pb = p.y + 100;
                    var isIn = pb > scrollTop - buffer && p.y < viewportBottom + buffer;
                    if (isIn && !p.element.classList.contains('visible') && !p.element.classList.contains('exiting')) {
                        unrevealed.push(p);
                    }
                }
                unrevealed.sort(function(a, b) { return a.y - b.y; });
                for (var uj = 0; uj < unrevealed.length; uj++) {
                    (function(pt, d) {
                        var tid = setTimeout(function() {
                            pt.element.classList.add('visible');
                            SoundManager.rippleChime();
                            var idx = pendingRevealTimers.indexOf(tid);
                            if (idx > -1) pendingRevealTimers.splice(idx, 1);
                        }, d);
                        pendingRevealTimers.push(tid);
                    })(unrevealed[uj], uj * (80 + Math.random() * 40));
                }
            }, 300);
        };
        
        // 滚动事件处理（节流）
        var onScroll = function() {
            pendingScroll = true;
            
            if (!ticking) {
                rafId = requestAnimationFrame(function() {
                    if (pendingScroll) {
                        updateVisibility();
                    }
                    ticking = false;
                });
                ticking = true;
            }
        };
        
        this._scrollHandler = onScroll;
        this.container.addEventListener('scroll', this._scrollHandler);

        setTimeout(updateVisibility, 500);
    }
    
    // ==================== 算法：根据原始数据计算粒子属性 ====================
    
    // 根据恐惧数据计算色温
    getColorFromFearData(fear, alpha1, alpha2) {
        // 使用anxietyIndex和prevalence来计算
        const anxiety = fear.anxietyIndex || 50;
        const prevalence = fear.prevalence || 50;
        
        // anxiety高 → 偏冷色（蓝色），prevalence高 → 偏暖色（橙色）
        const coldWeight = anxiety / 100;
        const warmWeight = prevalence / 100;
        
        // 用ID做种子
        const random = seededRandomFromId(fear.id);
        
        // 随机加入紫色元素（根据子类别或随机）
        const purpleChance = fear.subcategory?.includes('abstract') ? 0.4 : 0.15;
        const usePurple = random() < purpleChance;
        
        // 焦虑值高的粒子更亮
        const brightnessBoost = 1 + Math.min(0.3, anxiety / 300);
        
        if (usePurple) {
            // 紫色系
            const r = Math.round(210 * alpha1 * brightnessBoost);
            const g = Math.round(180 * alpha1 * brightnessBoost);
            const b = Math.round(240 * alpha1 * brightnessBoost);
            return `rgba(${r}, ${g}, ${b}, ${alpha1})`;
        } else if (coldWeight > warmWeight) {
            // 冷色系
            const r = Math.round(180 * alpha1 * brightnessBoost);
            const g = Math.round(200 * alpha1 * brightnessBoost);
            const b = Math.round(240 * alpha1 * brightnessBoost);
            return `rgba(${r}, ${g}, ${b}, ${alpha1})`;
        } else {
            // 暖色系
            const r = Math.round(255 * alpha1 * brightnessBoost);
            const g = Math.round(210 * alpha1 * brightnessBoost);
            const b = Math.round(170 * alpha1 * brightnessBoost);
            return `rgba(${r}, ${g}, ${b}, ${alpha1})`;
        }
    }
    
    // 根据恐惧数据计算呼吸动画时长
    getBreathDurationFromFear(fear) {
        const anxiety = fear.anxietyIndex || 50;
        const random = seededRandomFromId(fear.id);
        
        // anxiety越高，呼吸越快
        if (anxiety > 85) {
            return 1.3 + random() * 0.8; // 极快
        } else if (anxiety > 70) {
            return 1.7 + random() * 0.9; // 快
        } else if (anxiety > 55) {
            return 2.6 + random() * 1.2; // 中等
        } else if (anxiety > 35) {
            return 3.6 + random() * 1.6; // 稍慢
        } else {
            return 5 + random() * 2.5; // 慢
        }
    }
    
    // 获取呼吸动画名称
    getBreathAnimName(duration) {
        if (duration < 2.6) return 'breatheFast';
        if (duration < 4.2) return 'breatheNormal';
        return 'breatheSlow';
    }
    
    // 根据恐惧数据计算光点大小
    getSizeFromFear(fear) {
        const difficulty = fear.difficulty || 50;
        const prevalence = fear.prevalence || 50;
        const anxiety = fear.anxietyIndex || 50;
        
        // difficulty、prevalence和anxiety越高，光点越大
        const score = (difficulty + prevalence + anxiety) / 3;
        
        // 基础尺寸
        let core, outer;
        if (score > 82) {
            core = 40; outer = 110; // 特大
        } else if (score > 70) {
            core = 30; outer = 85; // 大
        } else if (score > 55) {
            core = 22; outer = 65; // 中
        } else if (score > 40) {
            core = 16; outer = 50; // 中小
        } else {
            core = 10; outer = 35; // 小
        }
        
        // 给高焦虑的恐惧额外放大
        if (anxiety > 75) {
            core = Math.round(core * 1.25);
            outer = Math.round(outer * 1.2);
        } else if (anxiety > 60) {
            core = Math.round(core * 1.1);
            outer = Math.round(outer * 1.08);
        }
        
        return { core, outer };
    }
    
    getSizeMapping(size) {
        switch (size) {
            case 'sm': return { core: 10, outer: 35 };
            case 'md': return { core: 18, outer: 50 };
            case 'lg': return { core: 26, outer: 70 };
            case 'xl': return { core: 35, outer: 90 };
            default: return { core: 18, outer: 50 };
        }
    }
    
    getCategoryVerticalBase(category, index, totalInCategory, fearId) {
        // 星系布局算法！更大的间距，更稀疏！
        const categoryOrder = {
            'animal': 0,
            'nature': 1,
            'situation': 2,
            'social': 3,
            'medical': 4,
            'abstract': 5
        };
        
        let catIndex = 2;
        if (categoryOrder.hasOwnProperty(category)) {
            catIndex = categoryOrder[category];
        }
        
        const totalFears = fearData.length;
        // 更大的间距，避免密集！极其稀疏
        const spacing = totalFears > 150 ? 350 : (totalFears > 100 ? 400 : 450);
        
        const random = seededRandomFromId(fearId);
        
        // 星系式螺旋布局！
        // 每个类别是一个星系臂
        const baseY = 300 + catIndex * (spacing * 15);
        const armAngle = (catIndex / 6) * Math.PI * 2 + random() * 0.5;
        const spiralTightness = 0.4 + random() * 0.3;
        
        // 在螺旋上的位置
        const t = index / Math.max(1, totalInCategory - 1);
        const spiralRadius = 200 + t * 600 + random() * 150;
        const spiralAngle = armAngle + t * Math.PI * 2 * spiralTightness;
        
        // 加入星系的随机扰动，更自然
        const jitterRadius = random() * 80;
        const jitterAngle = random() * Math.PI * 2;
        
        const offsetCore = (index - (totalInCategory - 1) / 2) * spacing;
        const y = baseY + offsetCore + Math.sin(spiralAngle) * 50;
        
        return y;
    }
    
    generateLightPoints() {
        try {
            console.log('generateLightPoints 开始');
            
            const groups = {};
            fearData.forEach((fear, idx) => {
                if (!groups[fear.category]) groups[fear.category] = [];
                groups[fear.category].push({ ...fear, idx });
            });
            
            if (this.content) {
                this.content.innerHTML = '';
                this.lightPoints = [];
            }
            
            let maxY = 0;
            
            const categoryList = Object.keys(groups);
            console.log('类别列表:', categoryList.join(', '));
            categoryList.forEach(category => {
                const groupItems = groups[category];
                const totalInGroup = groupItems.length;
                
                groupItems.forEach((item) => {
                    const fear = fearData[item.idx];
                    const idxInGroup = groupItems.findIndex(i => i.idx === item.idx);
                    
                    const point = this.createLightPoint(fear, idxInGroup, totalInGroup);
                    this.lightPoints.push(point);
                    if (this.content) {
                        this.content.appendChild(point.element);
                    }
                    maxY = Math.max(maxY, point._rawY || point.y);
                });
            });
            
            console.log('完成生成！生成了' + this.lightPoints.length + '个光点！');
            
            this.resolveCollisions();
            
            if (this.content) {
                const contentHeight = maxY + 400;
                this.content.style.minHeight = Math.max(contentHeight, 2000) + 'px';
                console.log('设置 content 高度为: ' + this.content.style.minHeight);
            }
        } catch (e) {
            console.error('generateLightPoints 错误: ' + e.message);
            console.error(e.stack);
        }
    }
    
    // 碰撞检测和优化
    resolveCollisions() {
        const iterations = 50; // 最多迭代次数
        const MIN_DISTANCE = 400; // 最小距离（像素）- 极其稀疏！
        
        for (let iter = 0; iter < iterations; iter++) {
            let hasCollision = false;
            
            for (let i = 0; i < this.lightPoints.length; i++) {
                for (let j = i + 1; j < this.lightPoints.length; j++) {
                    const pointA = this.lightPoints[i];
                    const pointB = this.lightPoints[j];
                    
                    const dx = pointA.x - pointB.x;
                    const dy = pointA.y - pointB.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < MIN_DISTANCE) {
                        hasCollision = true;
                        
                        // 计算推开向量
                        const pushX = dx / distance * (MIN_DISTANCE - distance + 5) * 0.5;
                        const pushY = dy / distance * (MIN_DISTANCE - distance + 5) * 0.5;
                        
                        // 推开粒子
                        pointA.x += pushX;
                        pointA.y += pushY;
                        pointB.x -= pushX;
                        pointB.y -= pushY;
                        
                        // 确保粒子不会离开屏幕
                        const screenW = window.innerWidth;
                        pointA.x = Math.max(50, Math.min(screenW - 50, pointA.x));
                        pointB.x = Math.max(50, Math.min(screenW - 50, pointB.x));
                        pointA.y = Math.max(20, pointA.y);
                        pointB.y = Math.max(20, pointB.y);
                        
                        // 更新DOM
                        pointA.element.style.left = `${pointA.x}px`;
                        pointA.element.style.top = `${pointA.y}px`;
                        pointB.element.style.left = `${pointB.x}px`;
                        pointB.element.style.top = `${pointB.y}px`;
                    }
                }
            }
            
            if (!hasCollision) break;
        }
    }
    
    createLightPoint(fear, idxInGroup, totalInGroup, overrideX, overrideY) {
        const element = document.createElement('div');
        
        // 基于ID的伪随机，每次刷新位置稳定
        const random = seededRandomFromId(fear.id);
        const screenW = window.innerWidth;
        
        // 深度！唯美层次感！更大的深度差！
        const depth = random(); // 0 ~ 1
        const zIndex = Math.round(10 - depth * 10); // 10 ~ 0
        const sizeScale = 0.5 + depth * 0.8; // 越远越小，范围更大
        const blur = (1 - depth) * 1.2; // 近的不模糊，远的轻微模糊
        const brightness = 0.5 + depth * 0.5; // 远的更暗，近的更亮
        
        var x, y;
        if (overrideX !== undefined && overrideY !== undefined) {
            x = Math.max(60, Math.min(screenW - 60, overrideX));
            y = Math.max(200, overrideY);
        } else {
            // 星系式 X 位置！每个类别形成一个星系臂！
            const categoryOrder = {
                'animal': 0,
                'nature': 1,
                'situation': 2,
                'social': 3,
                'medical': 4,
                'abstract': 5
            };
            
            let catIndex = 2;
            if (categoryOrder.hasOwnProperty(fear.category)) {
                catIndex = categoryOrder[fear.category];
            }
            
            // 星系核心位置，每个类别有自己的中心
            const centerX = (screenW / 6) * (catIndex + 0.5);
            const t = idxInGroup / Math.max(1, totalInGroup - 1);
            
            // 螺旋位置！
            const armAngle = (catIndex / 6) * Math.PI * 2 + random() * 0.5;
            const spiralAngle = armAngle + t * Math.PI * 1.5;
            const spiralRadius = Math.min(30 + t * (screenW * 0.25) + random() * 40, screenW * 0.42);
            
            x = centerX + Math.cos(spiralAngle) * spiralRadius;
            y = this.getCategoryVerticalBase(fear.category, idxInGroup, totalInGroup, fear.id);

            x = Math.max(60, Math.min(screenW - 60, x));
            y = Math.max(200, y);
        }

        element.style.left = `${x}px`;
        element.style.top = `${y}px`;
        element.style.zIndex = `${zIndex}`;
        
        // 把深度保存起来！
        element.dataset.depth = depth;
        
        // 算法计算粒子属性
        const sizeMap = this.getSizeFromFear(fear);
        const breatheDuration = this.getBreathDurationFromFear(fear);
        const breatheDelay = -random() * breatheDuration;
        const breatheAnim = this.getBreathAnimName(breatheDuration);
        
        // 确定大小类名
        let sizeClass = 'md';
        if (sizeMap.core >= 35) sizeClass = 'xl';
        else if (sizeMap.core >= 26) sizeClass = 'lg';
        else if (sizeMap.core <= 10) sizeClass = 'sm';
        element.className = `light-point ${sizeClass}`;
        
        // 只设置颜色，尺寸让 CSS 负责！这样样式更稳定！
        // 提高对比度和亮度
        const color1 = this.getColorFromFearData(fear, 0.9, 0.6);
        const color2 = this.getColorFromFearData(fear, 0.5, 0.3);
        const color3 = this.getColorFromFearData(fear, 0.2, 0.1);
        
        var glowLayer1 = document.createElement('div');
        glowLayer1.className = 'glow-layer';
        glowLayer1.style.background = 'radial-gradient(circle, ' + color1 + ' 0%, ' + color2 + ' 40%, transparent 70%)';
        if (blur > 0.3) glowLayer1.style.filter = 'blur(' + (blur * 0.3) + 'px)';
        
        var glowLayer2 = document.createElement('div');
        glowLayer2.className = 'glow-layer';
        glowLayer2.style.background = 'radial-gradient(circle, ' + color2 + ' 0%, ' + color3 + ' 30%, transparent 70%)';
        if (blur > 0.3) glowLayer2.style.filter = 'blur(' + (blur * 0.7) + 'px)';
        
        element.appendChild(glowLayer1);
        element.appendChild(glowLayer2);
        
        // 设置呼吸动画
        element.style.animation = `${breatheAnim} ${breatheDuration}s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite`;
        element.style.animationDelay = `${breatheDelay}s`;
        
        const nameEl = document.createElement('div');
        nameEl.className = 'light-point-name';
        nameEl.textContent = fear.name_zh;
        nameEl.style.setProperty('--glow-color', this.getColorFromFearData(fear, 0.4, 0.4));
        element.appendChild(nameEl);
        
        element.dataset.fearId = fear.id;
        
        // 鼠标悬停高亮（桌面端）
        const self = this;
        element.addEventListener('mouseenter', function() {
            self.highlightParticle(element);
        });
        element.addEventListener('mouseleave', function() {
            self.unhighlightParticle(element);
        });

        // 触摸高亮（移动端）
        element.addEventListener('touchstart', function(e) {
            e.preventDefault();
            self.highlightParticle(element);
        }, { passive: false });
        element.addEventListener('touchend', function(e) {
            e.preventDefault();
            self.unhighlightParticle(element);
        });
        element.addEventListener('touchcancel', function(e) {
            self.unhighlightParticle(element);
        });

        // 点击事件
        element.addEventListener('click', function(e) {
            e.stopPropagation();
            self.unhighlightParticle(element);
            SoundManager.rippleChime();
            var nameEl = element.querySelector('.light-point-name');
            element.style.transform = 'scale(1.6)';
            element.style.filter = 'brightness(1.8) drop-shadow(0 0 30px rgba(255,220,140,0.8))';
            if (nameEl) {
                nameEl.style.color = '#ffffff';
                nameEl.style.textShadow = '0 0 20px rgba(255,220,140,1)';
            }
            setTimeout(function() {
                if (!element.matches(':hover')) {
                    element.style.transform = 'scale(1)';
                    element.style.filter = '';
                }
                if (nameEl) {
                    nameEl.style.color = '';
                    nameEl.style.textShadow = '';
                }
            }, 600);

            if (self.selectedPoint && self.selectedPoint.fear.id === fear.id) {
                self.selectFear(fear);
                switchView('detail');
            } else {
                if (self.selectedPoint) {
                    self.selectedPoint.element.classList.remove('selected');
                }
                self.selectedPoint = { element, fear, x: parseFloat(element.style.left), y: parseFloat(element.style.top) };
                element.classList.add('selected');
                element.classList.add('show-name');
                self.positionName(self.selectedPoint);
            }
        });

        return { element, fear, x: x, y: y };
    }
    
    selectFear(fear) {
        // 选中恐惧，更新appState，然后渲染详情页
        appState.selectedFearId = fear.id;
        
        const detailImage = document.querySelector('.detail-image');
        const detailTitle = document.querySelector('.detail-title');
        const detailCategory = document.querySelector('.detail-category');
        const detailPositive = document.querySelector('.detail-positive');
        const detailFactText = document.querySelector('.detail-fact-text');
        const detailFactSource = document.querySelector('.detail-fact-source');
        
        if (detailTitle) detailTitle.textContent = fear.name_zh;
        if (detailCategory) {
            let catName = fear.category;
            const categoryNames = {
                'animal': '动物',
                'nature': '自然',
                'situation': '情境',
                'social': '社交',
                'medical': '医疗',
                'abstract': '抽象'
            };
            if (categoryNames[catName]) catName = categoryNames[catName];
            detailCategory.textContent = catName;
        }
        if (detailPositive) {
            if (fear.cureMessages && fear.cureMessages.length > 0) {
                // 随机选一条
                const randomIdx = Math.floor(Math.random() * fear.cureMessages.length);
                detailPositive.textContent = fear.cureMessages[randomIdx];
            } else if (fear.positivePrompt) {
                detailPositive.textContent = fear.positivePrompt;
            }
        }
        if (detailFactText && fear.factText) detailFactText.textContent = fear.factText;
        if (detailFactSource && fear.factSource) detailFactSource.textContent = fear.factSource;
    }
    
    setupEventListeners() {
        if (!this.container) return;
        
        this.container.addEventListener('touchmove', (e) => this.handlePointerMove(e), { passive: false });
        this.container.addEventListener('touchstart', (e) => this.handlePointerDown(e));
        this.container.addEventListener('touchend', (e) => this.handlePointerUp(e));
        
        this.container.addEventListener('mousemove', throttle((e) => this.handlePointerMove(e), 50));
        this.container.addEventListener('mousedown', (e) => this.handlePointerDown(e));
        this.container.addEventListener('mouseup', (e) => this.handlePointerUp(e));
        
        // 监听scroll事件，滚动时更新
        this.container.addEventListener('scroll', throttle(() => {
            if (this.awakenedPoint) {
                this.positionName(this.awakenedPoint);
            }
            if (this.selectedPoint) {
                this.positionName(this.selectedPoint);
            }
        }, 100));
    }
    
    handlePointerDown(e) {
        const point = e.touches ? e.touches[0] : e;
        this.touchStartPos = { x: point.clientX, y: point.clientY };
        this.touchStartTime = Date.now();
    }
    
    // 获取相对于content的坐标
    getRelativeCoords(clientX, clientY) {
        const scrollTop = this.container ? this.container.scrollTop : 0;
        const scrollLeft = this.container ? this.container.scrollLeft : 0;
        return {
            x: clientX + scrollLeft,
            y: clientY + scrollTop
        };
    }
    
    handlePointerMove(e) {
        if (e.touches) e.preventDefault();
        
        const point = e.touches ? e.touches[0] : e;
        const relCoords = this.getRelativeCoords(point.clientX, point.clientY);
        
        let closest = null, closestDist = Infinity;
        
        this.lightPoints.forEach(pointData => {
            const dx = relCoords.x - pointData.x;
            const dy = relCoords.y - pointData.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < closestDist) {
                closestDist = dist;
                closest = pointData;
            }
        });
        
        if (closest && closestDist < 90) {
            if (this.awakenedPoint && this.awakenedPoint !== closest) {
                this.awakenedPoint.element.classList.remove('awakened');
                this.awakenedPoint.element.classList.remove('show-name');
            }
            closest.element.classList.add('awakened');
            closest.element.classList.add('show-name');
            this.positionName(closest);
            this.awakenedPoint = closest;
        } else if (this.awakenedPoint) {
            this.awakenedPoint.element.classList.remove('awakened');
            this.awakenedPoint.element.classList.remove('show-name');
            this.awakenedPoint = null;
        }
    }
    
    handlePointerUp(e) {
        const point = e.changedTouches ? e.changedTouches[0] : e;
        const endX = point.clientX;
        const endY = point.clientY;
        const relCoords = this.getRelativeCoords(endX, endY);
        
        const duration = Date.now() - (this.touchStartTime || Date.now());
        const dx = endX - (this.touchStartPos ? this.touchStartPos.x : endX);
        const dy = endY - (this.touchStartPos ? this.touchStartPos.y : endY);
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (duration < 350 && dist < 15) {
            let clicked = null;
            this.lightPoints.forEach(pointData => {
                const pdx = relCoords.x - pointData.x;
                const pdy = relCoords.y - pointData.y;
                const pdist = Math.sqrt(pdx * pdx + pdy * pdy);
                const sizeFromData = this.getSizeFromFear(pointData.fear);
                const clickRadius = sizeFromData.outer + 30;
                if (pdist < clickRadius) clicked = pointData;
            });
            
            if (clicked) {
                this.selectPoint(clicked);
            } else if (this.selectedPoint) {
                this.deselectPoint();
            }
        }
        
        this.touchStartPos = null;
        this.touchStartTime = null;
    }
    
    selectPoint(point) {
        if (this.selectedPoint === point) {
            this.enterDetail(point);
            return;
        }
        
        if (this.selectedPoint) {
            this.selectedPoint.element.classList.remove('selected');
            this.selectedPoint.element.classList.remove('dimmed');
        }
        
        this.selectedPoint = point;
        point.element.classList.add('selected');
        
        this.lightPoints.forEach(p => {
            if (p !== point) p.element.classList.add('dimmed');
        });
        
        this.positionName(point);
    }
    
    deselectPoint() {
        if (!this.selectedPoint) return;
        this.selectedPoint.element.classList.remove('selected');
        this.selectedPoint.element.classList.remove('dimmed');
        this.lightPoints.forEach(p => p.element.classList.remove('dimmed'));
        this.selectedPoint = null;
    }
    
    positionName(point) {
        const nameEl = point.element.querySelector('.light-point-name');
        const screenH = window.innerHeight;
        const showBelow = point.y < screenH / 2;
        
        if (showBelow) {
            nameEl.style.top = '90px';
            nameEl.style.bottom = 'auto';
            nameEl.style.left = '50%';
            nameEl.style.transform = 'translateX(-50%)';
        } else {
            nameEl.style.bottom = '90px';
            nameEl.style.top = 'auto';
            nameEl.style.left = '50%';
            nameEl.style.transform = 'translateX(-50%)';
        }
    }
    
    enterDetail(point) {
        appState.selectedFearId = point.fear.id;
        switchView('detail');
    }
    
    refresh() {
        this.generateLightPoints();
        this.setupEventListeners();
    }

    regenerateParticles() {
        this.content.innerHTML = '';
        this.lightPoints = [];
        this.selectedPoint = null;
        this.awakenedPoint = null;
        this._targetPoint = null;
        this.generateLightPoints();
        this.hasActivated = false;
        this.setupScrollActivation();
        var self = this;
        setTimeout(function() {
            self.forceUpdateVisibility();
        }, 500);
    }

    scrollToNewParticle(fearId) {
        var targetPoint = null;
        for (var i = 0; i < this.lightPoints.length; i++) {
            if (this.lightPoints[i].fear.id === fearId) {
                targetPoint = this.lightPoints[i];
                break;
            }
        }
        if (!targetPoint) return;

        var viewportCenterY = window.innerHeight / 2;
        var scrollTarget = Math.max(0, targetPoint.y - viewportCenterY);
        var startScroll = this.container.scrollTop;
        var distance = scrollTarget - startScroll;
        var duration = Math.max(1000, Math.min(2500, Math.abs(distance) * 1.5));
        var startTime = Date.now();

        var bulletTime = function(t) {
            // "子弹时间"曲线：极慢起停，中间爆发
            return t < 0.15 ? 5.5 * t * t * t :
                   t < 0.85 ? 1 - 2 * Math.pow(1 - (t - 0.15) / 0.7, 3) :
                   1 + 2 * Math.pow(t - 1, 3);
        };

        var animateScroll = function() {
            var elapsed = Date.now() - startTime;
            var progress = Math.min(1, elapsed / duration);
            var eased = bulletTime(progress);
            self.container.scrollTop = startScroll + distance * eased;
            if (progress < 1) {
                requestAnimationFrame(animateScroll);
            }
        };
        requestAnimationFrame(animateScroll);

        targetPoint.element.classList.add('visible', 'new-particle', 'show-name');
        this.positionName(targetPoint);

        var el = targetPoint.element;
        setTimeout(function() {
            if (el) {
                el.classList.remove('new-particle');
            }
        }, 6000);
    }

    addNewParticle(fear) {
        var margin = 60;
        var x = margin + Math.random() * (window.innerWidth - margin * 2);
        var maxY = this.content.scrollHeight || 4000;
        var y = 200 + Math.random() * (maxY - 200);

        var point = this.createLightPoint(fear, 0, 1, x, y);
        this.content.appendChild(point.element);
        this.lightPoints.push({ element: point.element, fear: fear, x: x, y: y });
        return { element: point.element, fear: fear, x: x, y: y };
    }

    highlightParticle(el) {
        if (!el) return;
        el.style.transform = 'scale(1.6)';
        el.style.filter = 'brightness(1.8) drop-shadow(0 0 30px rgba(255,220,140,0.8))';
        var nameEl = el.querySelector('.light-point-name');
        if (nameEl) {
            nameEl.style.color = '#ffffff';
            nameEl.style.textShadow = '0 0 20px rgba(255,220,140,1), 0 0 40px rgba(255,200,100,0.8)';
        }
    }

    unhighlightParticle(el) {
        if (!el) return;
        el.style.transform = 'scale(1)';
        el.style.filter = '';
        var nameEl = el.querySelector('.light-point-name');
        if (nameEl) {
            nameEl.style.color = '';
            nameEl.style.textShadow = '';
        }
    }
}

let scrollManager = null;

function getNextId() {
    const existingIds = fearData.map(f => f.id);
    const maxId = existingIds.length > 0 ? Math.max(...existingIds.map(id => parseInt(id.split('_')[1]) || 0)) : 0;
    return `fear_${maxId + 1}`;
}

function isNameExists(name_zh, name_en) {
    return fearData.some(f => f.name_zh === name_zh || f.name_en === name_en);
}

// 恐惧提交动画：光点钻进黑暗 + 浮现文案
function showFearSubmissionAnimation(showCure = false, messageText) {
    const overlay = document.getElementById('animation-overlay');
    const fearParticles = document.getElementById('fear-particles-container');
    const cureRay = document.getElementById('cure-ray-container');
    const cureGlow = document.getElementById('cure-glow-container');
    const converging = document.getElementById('converging-container');
    const messageEl = document.getElementById('animation-message');
    const msgText = messageEl.querySelector('.message-text');
    
    // 隐藏另一种动画
    converging.style.display = 'none';
    
    // 重置当前动画
    fearParticles.innerHTML = '';
    cureRay.style.display = 'none';
    cureGlow.style.display = 'none';

    messageEl.style.opacity = '0';
    messageEl.style.animation = 'none';
    messageEl.offsetHeight;
    if (messageText) {
        msgText.textContent = messageText;
    }
    
    for (let i = 0; i < 12; i++) {
        const particle = document.createElement('div');
        particle.className = 'fear-particle';
        particle.style.left = `${15 + Math.random() * 70}%`;
        particle.style.top = `${20 + Math.random() * 60}%`;
        particle.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 400}px`);
        particle.style.setProperty('--drift-y', `${Math.random() * 300 + 50}px`);
        particle.style.setProperty('--final-x', `${(Math.random() - 0.5) * 500}px`);
        particle.style.setProperty('--final-y', `${Math.random() * 400 + 100}px`);
        particle.style.animationDelay = `${i * 0.12}s`;
        fearParticles.appendChild(particle);
    }
    
    if (showCure) {
        cureRay.style.display = 'block';
        cureGlow.style.display = 'block';
    }
    
    overlay.classList.add('active');
    
    // 粒子消散后显示文案
    setTimeout(function() {
        if (messageText) {
            messageEl.style.animation = 'messageAppear 1.2s cubic-bezier(0.25, 0.1, 0.3, 1) forwards';
            messageEl.style.opacity = '1';
        }
    }, 2000);
    
    setTimeout(function() {
        overlay.classList.remove('active');
        setTimeout(function() {
            cureRay.style.display = 'none';
            cureGlow.style.display = 'none';
        }, 500);
    }, 4500);
}

// 药方/故事提交动画：许多光点从屏幕一端汇聚到中心
function showConvergingAnimation() {
    const overlay = document.getElementById('animation-overlay');
    const container = overlay.querySelector('.animation-container');
    const fearParticles = document.getElementById('fear-particles-container');
    const cureRay = document.getElementById('cure-ray-container');
    const cureGlow = document.getElementById('cure-glow-container');
    const converging = document.getElementById('converging-container');
    const messageEl = document.getElementById('animation-message');
    const messageText = messageEl.querySelector('.message-text');
    
    // 隐藏另一种动画
    fearParticles.innerHTML = '';
    cureRay.style.display = 'none';
    cureGlow.style.display = 'none';
    
    // 重置并显示汇聚动画
    converging.innerHTML = '';
    converging.style.display = 'block';
    messageEl.style.opacity = '0';
    messageEl.style.animation = 'none';
    messageEl.offsetHeight; // 触发重排
    
    // 添加中心光晕
    const centerGlow = document.createElement('div');
    centerGlow.className = 'converging-center-glow';
    converging.appendChild(centerGlow);
    
    // 添加汇聚光点，从四周到中心
    const particleCount = 15;
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'converging-particle';
        
        // 随机从四个边进入屏幕
        const side = Math.floor(Math.random() * 4);
        let startX, startY;
        
        if (side === 0) { // 顶部
            startX = Math.random() * 100;
            startY = -30;
        } else if (side === 1) { // 右侧
            startX = 130;
            startY = Math.random() * 100;
        } else if (side === 2) { // 底部
            startX = Math.random() * 100;
            startY = 130;
        } else { // 左侧
            startX = -30;
            startY = Math.random() * 100;
        }
        
        // 转换到CSS变量，从各自起点到屏幕中心（50%,50%）
        particle.style.setProperty('--start-x', `${(startX - 50)}vw`);
        particle.style.setProperty('--start-y', `${(startY - 50)}vh`);
        
        // 随机起始位置微调
        particle.style.left = '50%';
        particle.style.top = '50%';
        
        particle.style.animationDelay = `${i * 0.12}s`;
        converging.appendChild(particle);
    }
    
    // 随机选择一条文案
    const randomIndex = Math.floor(Math.random() * sharingMessages.length);
    messageText.textContent = sharingMessages[randomIndex];
    
    overlay.classList.add('active');

    // 第1阶段：汇聚动画（2.8秒）
    setTimeout(() => {
        // 第2阶段：进入黑暗，显示文案
        messageEl.style.animation = 'messageAppear 1.2s cubic-bezier(0.25, 0.1, 0.3, 1) forwards';
        messageEl.style.opacity = '1';
        
        // 第3阶段：文案停留2.2秒，然后返回
        setTimeout(() => {
            overlay.classList.remove('active');
            setTimeout(() => {
                converging.style.display = 'none';
                messageEl.style.opacity = '0';
                switchView('scroll'); // 直接返回暗夜
            }, 500);
        }, 2200);
    }, 2800);
}

function addNewFear() {
    const nameZh = document.getElementById('add-fear-name-zh').value.trim();
    const nameEn = document.getElementById('add-fear-name-en').value.trim();
    const emoji = document.getElementById('add-fear-emoji').value;
    const category = document.getElementById('add-fear-category').value;
    
    if (!nameZh || !nameEn || !emoji) return;
    
    if (isNameExists(nameZh, nameEn)) {
        alert('该恐惧名称已存在');
        return;
    }
    
    const categoryMap = {
        'animal': '自然之惧',
        'natural': '自然之惧',
        'situational': '现代隐痛',
        'social': '现代隐痛',
        'medical': '生命无常',
        'abstract': '猎奇恐惧'
    };
    
    const newFear = {
        id: getNextId(),
        title: nameZh,
        name_zh: nameZh,
        name_en: nameEn,
        emoji: emoji,
        category: categoryMap[category] || '现代隐痛',
        subcategory: category,
        colorTemp: ['cold', 'warm', 'purple'][Math.floor(Math.random() * 3)],
        starSize: ['sm', 'md', 'md', 'lg'][Math.floor(Math.random() * 4)],
        twinkleSpeed: ['slow', 'normal', 'normal', 'fast'][Math.floor(Math.random() * 4)],
        prevalence: Math.floor(Math.random() * 50) + 20,
        anxietyIndex: Math.floor(Math.random() * 60) + 30,
        resonanceScore: Math.floor(Math.random() * 50) + 30,
        difficulty: Math.floor(Math.random() * 5) + 1,
        positivePrompt: '直面恐惧，方能超越恐惧',
        factText: '每一种恐惧都有其存在的意义',
        factSource: '人类恐惧档案馆',
        cureMessages: [],
        communityStories: []
    };
    
    var newFearId = newFear.id;
    
    fearData.push(newFear);
    localStorage.setItem('fearData', JSON.stringify(fearData));
    
    document.getElementById('add-fear-name-zh').value = '';
    document.getElementById('add-fear-name-en').value = '';
    document.getElementById('add-fear-emoji').value = '';
    
    var randomMsg = fearSubmitMessages[Math.floor(Math.random() * fearSubmitMessages.length)];
    showFearSubmissionAnimation(false, randomMsg);

    setTimeout(function() {
        switchView('scroll');
        // 新增粒子直接插入星海
        var newParticle = window.nightManager.addNewParticle(newFear);
        newFearId = newParticle.fear.id;
        // 滚动并高亮新粒子
        setTimeout(function() {
            var targetY = newParticle.y - window.innerHeight * 0.35;
            targetY = Math.max(0, targetY);
            var scrollContainer = document.getElementById('scroll-container');
            scrollContainer.scrollTo({ top: targetY, behavior: 'smooth' });

            var el = newParticle.element;
            window.nightManager.highlightParticle(el);
            el.classList.add('visible', 'show-name');
            setTimeout(function() {
                window.nightManager.unhighlightParticle(el);
            }, 600);

            window.nightManager.positionName(newParticle);
        }, 600);
    }, 4800);
}

async function shareStoryWithCure() {
    const input = document.querySelector('.share-input');
    const text = input.value.trim();
    const cureCheckbox = document.querySelector('.share-cure-checkbox');
    const cureInput = document.querySelector('.share-cure-input');
    const cureText = cureInput.value.trim();
    
    if (!text) return;
    
    const fear = getSelectedFear();
    if (!fear) return;
    
    const newStory = {
        story: text,
        date: new Date().toISOString().split('T')[0]
    };
    
    fear.communityStories.push(newStory);
    
    if (cureCheckbox.checked && cureText) {
        fear.cureMessages.push({
            message: cureText,
            date: new Date().toISOString().split('T')[0]
        });
    }
    
    // 保存故事到云端
    if (typeof db !== 'undefined') {
        db.collection('community_stories').add({
            fearId: fear.id,
            story: text
        }).then(() => {
            console.log('故事已保存到云端');
        }).catch(err => {
            console.error('保存云端失败', err);
        });

        if (cureCheckbox.checked && cureText) {
            db.collection('community_stories').add({
                fearId: fear.id,
                story: '【药方】' + cureText
            }).catch(err => {});
        }
    }
    
    // 同时更新本地存储
    localStorage.setItem('fearData', JSON.stringify(fearData));
    
    input.value = '';
    cureInput.value = '';
    cureCheckbox.checked = false;
    cureInput.classList.remove('active');
    
    // 隐藏分享表单
    document.getElementById('stories-share-form').style.display = 'none';
    
    // 使用汇聚动画（内部会自动处理文案显示和返回）
    showConvergingAnimation();
}

function openShareForm() {
    document.getElementById('stories-share-form').style.display = 'block';
}

function closeShareForm() {
    document.getElementById('stories-share-form').style.display = 'none';
}

function switchView(viewName) {
    console.log('switchView 被调用了，viewName:', viewName);
    appState.currentView = viewName;

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const targetView = document.getElementById(`view-${getViewIndex(viewName)}`);
    if (targetView) {
        targetView.classList.add('active');
    } else {
        console.error('找不到对应的 view！viewName:', viewName);
    }

    var scrollContainer = document.getElementById('scroll-container');
    var view1 = document.getElementById('view-1');
    if (scrollContainer) {
        if (viewName === 'scroll') {
            scrollContainer.style.display = '';
            scrollContainer.style.pointerEvents = 'auto';
            if (view1) {
                view1.style.zIndex = '';
                view1.style.pointerEvents = '';
            }
        } else {
            scrollContainer.style.display = 'none';
            scrollContainer.style.pointerEvents = 'none';
            if (view1) {
                view1.style.zIndex = '-1';
                view1.style.pointerEvents = 'none';
            }
        }
    }

    if (viewName === 'detail') {
        renderDetailView();
    } else if (viewName === 'prescription') {
        renderPrescriptionView();
    } else if (viewName === 'stories') {
        renderStoriesView();
    } else if (viewName === 'scroll') {
        appState.totalVisitors++;
        localStorage.setItem('totalVisitors', appState.totalVisitors.toString());
    }
}

function getViewIndex(viewName) {
    const indices = { 'entry': 0, 'scroll': 1, 'detail': 2, 'prescription': 3, 'stories': 4, 'addFear': 5 };
    return indices[viewName] || 0;
}

function getSelectedFear() {
    return fearData.find(f => f.id === appState.selectedFearId);
}

function renderDetailView() {
    const fear = getSelectedFear();
    if (!fear) return;
    
    const detailView = document.getElementById('view-2');
    detailView.querySelector('.detail-emoji').textContent = fear.emoji;
    detailView.querySelector('.detail-title').textContent = fear.name_zh || fear.title;
    detailView.querySelector('.detail-category').textContent = fear.category;
    
    // 如果有positivePrompt显示，如果没有，用第一条cureMessage
    if (fear.positivePrompt) {
        detailView.querySelector('.detail-positive').textContent = fear.positivePrompt;
    } else if (fear.cureMessages && fear.cureMessages.length > 0) {
        detailView.querySelector('.detail-positive').textContent = fear.cureMessages[0];
    }
    
    // 事实部分，如果没有就隐藏或用默认
    const factTextEl = detailView.querySelector('.detail-fact-text');
    const factSourceEl = detailView.querySelector('.detail-fact-source');
    if (fear.factText) {
        factTextEl.textContent = fear.factText;
        factSourceEl.textContent = fear.factSource || '';
    } else {
        factTextEl.textContent = '当恐惧出现时，深呼吸，记住：你不是一个人在战斗。';
        factSourceEl.textContent = '人类恐惧档案馆';
    }
    
    const img = detailView.querySelector('.detail-image');
    img.src = `assets/images/${fear.id}_scene.webp`;
    img.onload = () => img.classList.add('loaded');
    img.onerror = () => {
        img.src = `https://picsum.photos/800/1200?random=${fear.id}`;
        img.classList.add('loaded');
    };
    
    const prescriptionBg = document.querySelector('.prescription-bg');
    prescriptionBg.style.backgroundImage = `url(${img.src})`;
}

function renderPrescriptionView() {
    const fear = getSelectedFear();
    if (!fear) return;
    
    const card = document.querySelector('.prescription-card');
    card.querySelector('.prescription-emoji').textContent = fear.emoji;
    card.querySelector('.prescription-title').textContent = fear.name_zh || fear.title;
    
    // 随机选择一条cureMessage作为处方
    const cureMessage = getRandomCureMessage(fear);
    if (cureMessage) {
        card.querySelector('.prescription-text').textContent = cureMessage;
    } else if (fear.positivePrompt) {
        card.querySelector('.prescription-text').textContent = fear.positivePrompt;
    }
    
    const date = new Date();
    const dateStr = `${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}`;
    const seq = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    card.querySelector('.prescription-id').textContent = `#FLA-${dateStr}-${seq}`;
    
    setTimeout(() => card.classList.add('visible'), 100);
}

function renderStoriesView() {
    const fear = getSelectedFear();
    if (!fear) return;
    
    document.getElementById('stories-share-form').style.display = 'none';

    // 从云端加载最新故事（异步更新）
    if (typeof db !== 'undefined') {
        db.collection('community_stories')
            .where({ fearId: fear.id })
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get()
            .then(res => {
                if (res.data && res.data.length > 0) {
                    res.data.forEach(item => {
                        const exists = fear.communityStories.some(s => s.story === item.story);
                        if (!exists) {
                            fear.communityStories.push({
                                story: item.story,
                                date: item.createdAt ? new Date(item.createdAt).toISOString().split('T')[0] : '未知'
                            });
                        }
                    });
                    // 刷新故事列表
                    renderStoriesView();
                }
            }).catch(err => console.error('加载云端故事失败', err));
    }

    const list = document.getElementById('stories-list');
    list.innerHTML = '';
    
    if (fear.communityStories.length === 0) {
        var emptyDiv = document.createElement('div');
        emptyDiv.className = 'stories-empty';
        emptyDiv.textContent = '此处空荡荡，你愿意种植一份希望吗？';
        list.appendChild(emptyDiv);
    } else {
        fear.communityStories.forEach(function(story) {
            var card = document.createElement('div');
            card.className = 'story-card';
            card.innerHTML = '<p class="story-text">' + story.story + '</p><span class="story-date">' + story.date + '</span>';
            list.appendChild(card);
        });
    }
    
    document.getElementById('stories-count').textContent = appState.totalVisitors;
}

function savePrescription() {
    const card = document.getElementById('prescription-card');
    html2canvas(card, {
        backgroundColor: '#FAFAFA',
        scale: 2
    }).then(canvas => {
        const link = document.createElement('a');
        link.download = `fear_prescription_${appState.selectedFearId}.png`;
        link.href = canvas.toDataURL();
        link.click();
    });
}

function initEmojiSelector() {
    const selector = document.getElementById('emoji-selector');
    const hiddenInput = document.getElementById('add-fear-emoji');
    
    selector.innerHTML = selector.textContent.split(' ').map(emoji => {
        return `<span>${emoji}</span>`;
    }).join('');
    
    selector.addEventListener('click', (e) => {
        if (e.target.tagName === 'SPAN') {
            selector.querySelectorAll('span').forEach(s => s.classList.remove('selected'));
            e.target.classList.add('selected');
            hiddenInput.value = e.target.textContent;
        }
    });
}

// ==================== 加权随机选取函数 ====================
function pickIntroMessages(count) {
    const pool = introMessages.map((m, i) => ({ ...m, originalIndex: i }));
    const selected = [];
    
    for (let i = 0; i < count && pool.length > 0; i++) {
        const totalWeight = pool.reduce((sum, m) => sum + m.weight, 0);
        let rand = Math.random() * totalWeight;
        let idx = 0;
        for (let j = 0; j < pool.length; j++) {
            rand -= pool[j].weight;
            if (rand <= 0) {
                idx = j;
                break;
            }
        }
        selected.push(pool[idx]);
        pool.splice(idx, 1);
    }
    return selected;
}

// ==================== 启动过渡动画类 ====================
class IntroTransitionManager {
    constructor() {
        this.container = document.getElementById('intro-transition');
        this.textEl = document.getElementById('intro-text');
        this.skipEl = document.getElementById('intro-skip');
        this.loadingEl = document.getElementById('intro-loading');
        
        this.isActive = false;
        this.isSkipped = false;
        this.currentIndex = 0;
        this.messages = [];
        this.phase = 0;
        this.targetStarId = null;
        
        this.init();
    }
    
    init() {
        if (!this.container) return;
        
        var self = this;
        
        if (this.skipEl) {
            this.skipEl.addEventListener('click', function() {
                self.skip();
            });
        }
        
        this.container.addEventListener('click', function(e) {
            if (e.target !== self.skipEl) {
                self.skip();
            }
        });
    }
    
    startFishConvergence() {
        if (this.isActive) return;
        this.isActive = true;
        this.isSkipped = false;

        SoundManager.fishSwarm();

        var self = this;
        var light = document.getElementById('central-light');
        var centerX = window.innerWidth / 2;
        var centerY = window.innerHeight * 0.35;
        var particles = [];
        var count = 20;

        light.classList.remove('shrinking', 'big-light');
        light.style.animation = 'none';
        light.style.opacity = '0.7';
        light.style.width = '2px';
        light.style.height = '2px';
        light.style.setProperty('--fluff-opacity', '0.75');
        light.style.setProperty('--fluff-scale', '0.35');
        light.style.display = '';

        for (var i = 0; i < count; i++) {
            var angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.8;
            var startRadius = Math.max(window.innerWidth, window.innerHeight) * (0.5 + Math.random() * 0.4);
            var sx = centerX + Math.cos(angle) * startRadius;
            var sy = centerY + Math.sin(angle) * startRadius;

            var particle = document.createElement('div');
            particle.className = 'fish-particle';
            particle.style.left = sx + 'px';
            particle.style.top = sy + 'px';
            document.body.appendChild(particle);

            var speedTier = Math.random();
            var spd;
            if (speedTier < 0.2) {
                spd = 0.003 + Math.random() * 0.002;
            } else if (speedTier < 0.6) {
                spd = 0.005 + Math.random() * 0.005;
            } else if (speedTier < 0.9) {
                spd = 0.008 + Math.random() * 0.006;
            } else {
                spd = 0.012 + Math.random() * 0.008;
            }

            particles.push({
                el: particle,
                sx: sx, sy: sy,
                tx: centerX + (Math.random() - 0.5) * 4,
                ty: centerY + (Math.random() - 0.5) * 4,
                delay: Math.random() * 600,
                progress: 0,
                speed: spd
            });
        }

        var startTime = Date.now();

        function animateFish() {
            var elapsed = Date.now() - startTime;
            var allDone = true;
            var arrivedCount = 0;

            for (var i = 0; i < particles.length; i++) {
                var p = particles[i];
                if (elapsed < p.delay) { allDone = false; continue; }
                p.progress += p.speed;
                if (p.progress >= 1) {
                    p.progress = 1;
                    p.el.style.opacity = '0';
                    p.el.style.transform = 'translate(' + (p.tx - p.sx) + 'px, ' + (p.ty - p.sy) + 'px)';
                    arrivedCount++;
                } else {
                    allDone = false;
                    var t = p.progress;
                    var ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
                    var cx = p.sx + (p.tx - p.sx) * ease;
                    var cy = p.sy + (p.ty - p.sy) * ease;
                    cx += Math.sin(t * Math.PI * 3) * (1 - t) * 30;
                    cy += Math.cos(t * Math.PI * 2.5) * (1 - t) * 30;
                    p.el.style.transform = 'translate(' + (cx - p.sx) + 'px, ' + (cy - p.sy) + 'px)';
                }
            }

            if (arrivedCount > 0) {
                var prevCount = self._lastArrivedCount || 0;
                self._lastArrivedCount = arrivedCount;
                var fraction = arrivedCount / count;
                var eased = fraction < 0.5 ? 2 * fraction * fraction : -1 + (4 - 2 * fraction) * fraction;
                var coreSize = 2 + eased * 100;
                light.style.width = coreSize + 'px';
                light.style.height = coreSize + 'px';
                light.style.opacity = 0.7 + fraction * 0.3;
                light.style.setProperty('--fluff-opacity', 0.75 + fraction * 0.25);
                light.style.setProperty('--fluff-scale', 0.35 + fraction * 6.65);
            }

            if (!allDone && elapsed < 5000) {
                requestAnimationFrame(animateFish);
            } else {
                for (var j = 0; j < particles.length; j++) {
                    if (particles[j].el.parentNode) particles[j].el.parentNode.removeChild(particles[j].el);
                }
                self.growBurst();
            }
        }

        requestAnimationFrame(animateFish);
    }

    growBurst() {
        var self = this;
        var light = document.getElementById('central-light');

        light.style.width = '130px';
        light.style.height = '130px';
        light.style.opacity = '1';
        light.style.setProperty('--fluff-opacity', '1');
        light.style.setProperty('--fluff-scale', '10');

        light.classList.add('big-light');

        // 注入子元素（只需创建一次）
        var logoImg = light.querySelector('.burst-logo');
        if (!logoImg) {
            logoImg = document.createElement('img');
            logoImg.className = 'burst-logo';
            logoImg.src = 'icon/logo.svg';
            logoImg.alt = '';
            light.appendChild(logoImg);
        }
        var haloDisc = light.querySelector('.halo-disc');
        if (!haloDisc) {
            haloDisc = document.createElement('div');
            haloDisc.className = 'halo-disc';
            light.appendChild(haloDisc);
        }
        var burstRing = light.querySelector('.burst-ring');
        if (!burstRing) {
            burstRing = document.createElement('div');
            burstRing.className = 'burst-ring';
            light.appendChild(burstRing);
        }

        // 重置所有状态
        logoImg.classList.remove('revealing', 'fully-revealed');
        logoImg.style.display = '';
        haloDisc.classList.remove('active');
        burstRing.classList.remove('active');
        void logoImg.offsetWidth;

        // 阶段1：光晕收缩盘启动 + 撕裂音效
        SoundManager.clothTear();
        SoundManager.logoBurstSound();
        haloDisc.classList.add('active');
        burstRing.classList.add('active');

        // 阶段2：光晕收缩到一半时，logo开始擦亮
        setTimeout(function() {
            logoImg.classList.add('revealing');
        }, 1100);

        // 阶段3：logo完全擦亮，定格2.5s
        setTimeout(function() {
            logoImg.classList.remove('revealing');
            logoImg.classList.add('fully-revealed');
        }, 2200);

        // 收场
        setTimeout(function() {
            light.style.removeProperty('width');
            light.style.removeProperty('height');
            light.style.removeProperty('opacity');
            light.style.removeProperty('--fluff-opacity');
            light.style.removeProperty('--fluff-scale');
            logoImg.classList.remove('fully-revealed', 'revealing');
            logoImg.style.display = 'none';
            haloDisc.classList.remove('active');
            burstRing.classList.remove('active');
            light.classList.remove('big-light');
            light.classList.add('shrinking');

            setTimeout(function() {
                self.isActive = false;
                self.start();
            }, 500);
        }, 5000);
    }

    start() {
        if (this.isActive) return;
        this.isActive = true;
        this.isSkipped = false;
        this.currentIndex = 0;
        
        if (this.container) {
            this.container.classList.add('active');
            this.container.style.display = 'flex';
        }
        
        this.messages = pickIntroMessages(5);
        this.startPhase1();
    }
    
    startPhase1() {
        this.phase = 1;

        if (this.loadingEl) {
            this.loadingEl.style.opacity = '1';
        }
        
        var self = this;
        setTimeout(function() {
            if (!self.isSkipped) {
                self.startPhase2();
            }
        }, 2000);
    }
    
    startPhase2() {
        this.phase = 2;
        
        if (this.loadingEl) {
            this.loadingEl.style.opacity = '0';
        }
        
        if (this.skipEl) {
            this.skipEl.style.opacity = '1';
        }
        
        this.showNextMessage();
    }
    
    showNextMessage() {
        if (this.isSkipped || this.currentIndex >= this.messages.length) {
            this.startPhase3();
            return;
        }
        
        var msg = this.messages[this.currentIndex];
        var self = this;
        
        if (this.textEl) {
            this.textEl.style.opacity = '0';
            this.textEl.textContent = msg.text;
            
            setTimeout(function() {
                self.textEl.style.transition = 'opacity 0.8s ease';
                self.textEl.style.opacity = '1';
            }, 100);
        }
        
        setTimeout(function() {
            if (self.isSkipped) return;
            
            if (self.textEl) {
                self.textEl.style.transition = 'opacity 0.8s ease';
                self.textEl.style.opacity = '0';
            }
            
            setTimeout(function() {
                if (self.isSkipped) return;
                self.currentIndex++;
                self.showNextMessage();
            }, 800);
        }, 3500);
    }
    
    startPhase3() {
        this.phase = 3;
        
        if (this.textEl) {
            this.textEl.style.transition = 'opacity 1s ease';
            this.textEl.style.opacity = '0';
        }
        if (this.skipEl) {
            this.skipEl.style.transition = 'opacity 1s ease';
            this.skipEl.style.opacity = '0';
        }
        
        if (window.nightManager && window.nightManager.lightPoints.length > 0) {
            var randomIdx = Math.floor(Math.random() * window.nightManager.lightPoints.length);
            this.targetStarId = window.nightManager.lightPoints[randomIdx].fear.id;
        }
        
        var self = this;
        setTimeout(function() {
            self.transitionToStarMap();
        }, 1500);
    }
    
    transitionToStarMap() {
        var self = this;
        var view0 = document.getElementById('view-0');
        var view1 = document.getElementById('view-1');
        var fog = document.getElementById('fog-overlay');

        view0.classList.add('fading');

        if (this.container) this.container.classList.add('edge-phase');

        if (window.nightManager) {
            window.nightManager.prePosition(self.targetStarId);
        }

        // 立即启动背景星渐亮，让星海在过渡结束前就位
        if (window.starBg) {
            window.starBg.beginAwakening();
        }

        setTimeout(function() {
            if (window.warpDrive) {
                window.warpDrive.start(function() {
                    var fog = document.getElementById('fog-overlay');

                    if (fog) {
                        fog.style.display = 'none';
                    }

                    if (self.container) {
                        self.container.classList.remove('active', 'edge-phase');
                        self.container.style.display = 'none';
                    }

                    view0.classList.remove('fading');
                    view0.classList.remove('active');
                    view0.style.opacity = '0';

                    // 显示星海
                    view1.classList.add('visible', 'fade-in');

                    if (window.nightManager && self.targetStarId) {
                        window.nightManager.activate(self.targetStarId);
                    } else if (window.nightManager) {
                        window.nightManager.activate(null);
                    }
                }, self.isSkipped);
            } else {
                setTimeout(function() {
                    view1.classList.add('visible', 'fade-in');
                    if (self.container) {
                        self.container.classList.remove('active', 'edge-phase');
                        self.container.style.display = 'none';
                    }
                    view0.classList.remove('fading');
                    view0.classList.remove('active');
                    view0.style.opacity = '0';

                    if (window.nightManager && self.targetStarId) {
                        window.nightManager.activate(self.targetStarId);
                    } else if (window.nightManager) {
                        window.nightManager.activate(null);
                    }
                }, 300);
            }
        }, 300);
    }
    
    skip() {
        if (this.isSkipped) return;
        this.isSkipped = true;

        if (!this.targetStarId && window.nightManager && window.nightManager.lightPoints.length > 0) {
            var randomIdx = Math.floor(Math.random() * window.nightManager.lightPoints.length);
            this.targetStarId = window.nightManager.lightPoints[randomIdx].fear.id;
        }

        this.transitionToStarMap();
    }
}

// ==================== 超光速穿梭动画类 ====================
class WarpDrive {
    constructor() {
        this.canvas = document.getElementById('warp-canvas');
        if (!this.canvas) return;

        this.ctx = this.canvas.getContext('2d');
        this.stars = [];
        this.isAnimating = false;
        this.time = 0;
        this.duration = 2000;
        this.resize();

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;
    }

    initStars() {
        this.stars = [];
        for (var i = 0; i < 60; i++) {
            var layer = Math.random();
            var color, size;
            if (layer < 0.5) {
                color = 'rgba(255, 255, 255,';
                size = Math.random() * 1.2 + 0.4;
            } else if (layer < 0.8) {
                color = 'rgba(200, 220, 255,';
                size = Math.random() * 1.5 + 0.6;
            } else {
                color = 'rgba(255, 235, 200,';
                size = Math.random() * 1.5 + 0.6;
            }

            this.stars.push({
                x: (Math.random() - 0.5) * this.canvas.width * 2.5,
                y: (Math.random() - 0.5) * this.canvas.height * 2.5,
                z: Math.random() * 2000 + 100,
                pz: 0,
                color: color,
                size: size
            });
        }
    }

    start(callback, shortDuration) {
        if (this.isAnimating) return;

        this.isAnimating = true;
        this.callback = callback;
        this.time = 0;
        this.duration = shortDuration ? 2000 : 4500;
        this.initStars();

        this.canvas.classList.add('active', 'edge-warp');

        this.animate();
    }

    showFog(callback) {
        var fog = document.getElementById('fog-overlay');
        var light = document.getElementById('central-light');

        if (this.canvas) {
            this.canvas.classList.remove('active', 'edge-warp');
        }

        var intro = document.getElementById('intro-transition');
        if (intro) {
            intro.classList.remove('edge-phase');
            intro.style.opacity = '0';
        }

        if (light) {
            light.style.removeProperty('opacity');
            light.style.removeProperty('width');
            light.style.removeProperty('height');
            light.style.removeProperty('--fluff-opacity');
            light.style.removeProperty('--fluff-scale');
            light.style.animation = '';
            light.style.display = 'none';
            light.classList.remove('shrinking', 'big-light');
        }

        if (fog) {
            fog.style.background = '#000';
            fog.classList.add('active');

            setTimeout(function() {
                fog.classList.add('clearing');
            }, 700);

            setTimeout(function() {
                fog.classList.remove('active', 'clearing');
                fog.style.background = '';
                if (callback) callback();
            }, 2500);
        } else {
            if (callback) callback();
        }
    }

    animate() {
        if (!this.isAnimating) return;

        this.time += 16;
        var t = this.time / this.duration;

        var speed;
        if (t < 0.3) {
            speed = t * 0.8;
        } else if (t < 0.7) {
            speed = 0.24 + (t - 0.3) * 0.8;
        } else if (t < 0.9) {
            speed = 0.56 - (t - 0.7) * 1.3;
        } else {
            speed = 0.3 - (t - 0.9) * 3;
        }
        speed = Math.max(0, speed);

        this.draw(speed);

        if (this.time < this.duration) {
            var self = this;
            requestAnimationFrame(function() { self.animate(); });
        } else {
            this.isAnimating = false;

            // 清理穿梭画布 + central-light
            if (this.canvas) {
                this.canvas.classList.remove('active', 'edge-warp');
            }
            var intro = document.getElementById('intro-transition');
            if (intro) {
                intro.classList.remove('edge-phase');
                intro.style.opacity = '0';
            }
            var light = document.getElementById('central-light');
            if (light) {
                light.style.removeProperty('opacity');
                light.style.removeProperty('width');
                light.style.removeProperty('height');
                light.style.removeProperty('--fluff-opacity');
                light.style.removeProperty('--fluff-scale');
                light.style.animation = '';
                light.style.display = 'none';
                light.classList.remove('shrinking', 'big-light');
            }

            if (this.callback) {
                this.callback();
            }
        }
    }

    draw(speed) {
        if (!this.ctx) return;

        this.ctx.fillStyle = 'rgba(2, 2, 8, 0.12)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        var warpFactor = speed * 150;

        for (var i = 0; i < this.stars.length; i++) {
            var star = this.stars[i];
            star.pz = star.z;
            star.z -= warpFactor;

            if (star.z <= 1) {
                star.x = (Math.random() - 0.5) * this.canvas.width * 3;
                star.y = (Math.random() - 0.5) * this.canvas.height * 3;
                star.z = 1500 + Math.random() * 300;
                star.pz = star.z;
            }

            var sx = (star.x / star.z) * 500 + this.centerX;
            var sy = (star.y / star.z) * 500 + this.centerY;
            var px = (star.x / star.pz) * 500 + this.centerX;
            var py = (star.y / star.pz) * 500 + this.centerY;

            var size = star.size * (500 / star.z);
            var alpha = Math.min(1, Math.max(0, 1 - star.z / 2000));

            if (alpha > 0.03 && sx > -10 && sx < this.canvas.width + 10 && sy > -10 && sy < this.canvas.height + 10) {
                this.ctx.beginPath();
                this.ctx.arc(sx, sy, size, 0, Math.PI * 2);
                this.ctx.fillStyle = star.color + alpha + ')';
                this.ctx.fill();
            }
        }
    }
}

// 全局穿梭实例
let warpDrive;
let nightManager;

window.enterTheDark = function() {
    console.log('enterTheDark 被调用了！');
    console.log('现在直接切换View！');

    switchView('scroll');
    console.log('切换完了');

    setTimeout(() => {
        if (window.nightManager) {
            console.log('激活！');
            window.nightManager.activate();
        } else {
            console.log('nightManager不存在！');
        }
    }, 300);
};

function init() {
    console.log('init() 开始');
    window.starBg = new StarBackground();
    window.warpDrive = new WarpDrive();
    window.introManager = new IntroTransitionManager();
    window.nightManager = new NightScrollManager();
    
    console.log('初始化完成');
    console.log('window.warpDrive:', !!window.warpDrive);
    console.log('window.introManager:', !!window.introManager);
    console.log('window.nightManager:', !!window.nightManager);
    
    document.querySelector('.detail-back').addEventListener('click', () => {
        switchView('scroll');
    });
    
    document.querySelector('.btn-generate').addEventListener('click', () => {
        switchView('prescription');
    });
    
    document.querySelector('.btn-save').addEventListener('click', savePrescription);
    
    document.querySelector('.btn-stories').addEventListener('click', () => {
        switchView('stories');
    });

    document.querySelector('.btn-back-stories').addEventListener('click', () => {
        switchView('scroll');
    });
    
    document.querySelector('.btn-share').addEventListener('click', shareStoryWithCure);
    
    document.querySelector('.btn-add-fear').addEventListener('click', () => {
        switchView('addFear');
    });
    
    document.querySelector('.btn-close-add').addEventListener('click', () => {
        switchView('scroll');
    });
    
    document.querySelector('.btn-submit-fear').addEventListener('click', addNewFear);
    
    // 分享入口按钮
    document.querySelector('.btn-open-share').addEventListener('click', openShareForm);
    document.querySelector('.btn-close-share').addEventListener('click', closeShareForm);
    
    document.querySelector('.share-cure-checkbox').addEventListener('change', (e) => {
        const cureInput = document.querySelector('.share-cure-input');
        if (e.target.checked) {
            cureInput.classList.add('active');
            cureInput.disabled = false;
        } else {
            cureInput.classList.remove('active');
            cureInput.disabled = true;
        }
    });
    
    initEmojiSelector();
    
    document.querySelectorAll('.view').forEach((view, idx) => {
        if (idx === 0) view.classList.add('active');
    });
}

document.addEventListener('DOMContentLoaded', init);