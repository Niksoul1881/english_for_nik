export function createEffects({sound = false, vibration = true} = {}) {
  let audio = null, armed = false;
  const acquire = () => {
    if (!sound || !armed) return;
    try {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (Context && !audio) audio = new Context();
      audio?.resume().catch(()=>{});
    } catch {}
  };
  return {
    settings(next) {sound=next.sound;vibration=next.vibration;acquire();},
    arm() {armed=true;acquire();},
    cue(ok) {
      if (!armed) return;
      if (vibration) {
        const telegram=globalThis.Telegram?.WebApp;
        try {
          if(telegram?.initData && telegram.HapticFeedback)telegram.HapticFeedback.notificationOccurred(ok?'success':'warning');
          else globalThis.navigator?.vibrate?.(ok?12:20);
        } catch {}
      }
      if (!sound || audio?.state!=='running') return;
      const oscillator=audio.createOscillator(), gain=audio.createGain(), start=audio.currentTime;
      oscillator.type='sine';
      oscillator.frequency.setValueAtTime(ok?440:350,start);
      oscillator.frequency.linearRampToValueAtTime(ok?540:320,start+.1);
      gain.gain.setValueAtTime(.035,start);
      gain.gain.linearRampToValueAtTime(.001,start+.13);
      oscillator.connect(gain);gain.connect(audio.destination);
      oscillator.start(start);oscillator.stop(start+.14);
    }
  };
}
