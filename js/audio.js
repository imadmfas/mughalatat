/* مؤثرات صوتية مولَّدة برمجياً (لا ملفات صوت خارجية) */
window.SFX = (function(){
  let ctx = null, on = true;
  function ac(){
    if(!ctx){ try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } }
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, d, type, vol){
    const c = ac(); if(!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type||'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, c.currentTime+t0);
    g.gain.exponentialRampToValueAtTime(vol||0.15, c.currentTime+t0+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime+t0+d);
    o.connect(g).connect(c.destination); o.start(c.currentTime+t0); o.stop(c.currentTime+t0+d+0.05);
  }
  function noise(d, f1, f2, vol){
    const c = ac(); if(!c) return;
    const n = Math.floor(c.sampleRate*d), buf = c.createBuffer(1,n,c.sampleRate), data = buf.getChannelData(0);
    for(let i=0;i<n;i++){ data[i] = (Math.random()*2-1) * Math.sin(Math.PI*i/n); }
    const s = c.createBufferSource(); s.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=0.8;
    bp.frequency.setValueAtTime(f1,c.currentTime); bp.frequency.linearRampToValueAtTime(f2,c.currentTime+d);
    const g = c.createGain(); g.gain.value = vol;
    s.connect(bp).connect(g).connect(c.destination); s.start();
  }
  return {
    set(v){ on = !!v; }, get(){ return on; },
    flip(){ if(on){ noise(0.42, 900, 3200, 0.5); } },
    tap(){ if(on){ tone(660,0,0.08,'triangle',0.08); } },
    ok(){ if(on){ tone(660,0,0.18,'sine',0.16); tone(880,0.12,0.28,'sine',0.16); } },
    bad(){ if(on){ tone(150,0,0.28,'square',0.07); tone(120,0.1,0.3,'square',0.07); } },
    pass(){ if(on){ [523,659,784,1046].forEach((f,i)=>tone(f,i*0.14,0.4,'sine',0.16)); } },
    open(){ if(on){ tone(392,0,0.2,'triangle',0.08); } }
  };
})();
