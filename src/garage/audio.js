export function EngineAudio(){
  let context,motor,whine,starter,master,base,turbo,crank,noise,release,filter;
  let previousThrottle=0,wasRunning=false;
  function open(){
    context=new AudioContext();master=context.createGain();master.gain.value=.18;master.connect(context.destination);
    function oscillator(type){
      const o=context.createOscillator(),g=context.createGain();o.type=type;g.gain.value=0;o.connect(g);o.start();return [o,g];
    }
    [motor,base]=oscillator('sawtooth');filter=context.createBiquadFilter();filter.type="lowpass";filter.frequency.value=220;base.connect(filter).connect(master);
    [whine,turbo]=oscillator('sine');turbo.connect(master);[starter,crank]=oscillator('triangle');crank.connect(master);
    const samples=context.createBuffer(1,context.sampleRate,context.sampleRate),data=samples.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.7;
    noise=context.createBufferSource();noise.buffer=samples;noise.loop=true;release=context.createGain();release.gain.value=0;
    const band=context.createBiquadFilter();band.type="bandpass";band.frequency.value=1700;noise.connect(band).connect(release).connect(master);noise.start();
  }
  return {async enable(enabled){if(enabled){if(!context)open();await context.resume()}else if(context)await context.suspend()},
    update(s,throttle){if(!context||context.state!=="running")return;const t=context.currentTime;
      motor.frequency.setTargetAtTime(Math.max(24,s.rpm/60*4),t,.04);base.gain.setTargetAtTime(s.running?.20+.15*throttle:0,t,.07);
      filter.frequency.setTargetAtTime(155+throttle*790,t,.09);whine.frequency.setTargetAtTime(420+2100*s.spool,t,.12);turbo.gain.setTargetAtTime(s.running?s.spool*.045:0,t,.07);
      if(s.running&&!wasRunning){starter.frequency.setValueAtTime(83,t);starter.frequency.linearRampToValueAtTime(150,t+.24);crank.gain.setValueAtTime(.11,t);crank.gain.exponentialRampToValueAtTime(.001,t+.36)}
      if(s.running&&previousThrottle-throttle>.15){release.gain.cancelScheduledValues(t);release.gain.setValueAtTime(.24,t);release.gain.exponentialRampToValueAtTime(.001,t+.25);if(s.spool>.38){crank.gain.setValueAtTime(.3,t+.04);starter.frequency.setValueAtTime(58,t+.04);crank.gain.exponentialRampToValueAtTime(.001,t+.12)}}
      previousThrottle=throttle;wasRunning=s.running;
    },dispose(){if(context)void context.close()}};
}
