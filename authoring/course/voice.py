from pathlib import Path
import sys,re,subprocess,json
p=Path(__file__).parent.resolve()
sys.path.insert(0,str(p.parent/'.voice-runtime'))
from piper_tts import PiperVoice,SynthesisConfig
v=PiperVoice.load(p.parent/'.voice-model/en_GB-alba-medium.onnx')
for num in sys.argv[1:]:
 n=f'{int(num):02}'
 history=p/f'asr-{n}.json'
 previous=json.loads(history.read_text('utf8')) if history.exists() else {}
 for k,line in re.findall(r'^\| ([\w-]+)\.mp3 \| (.+?) \|',(p/f'AUDIO-LIST-{n}.md').read_text('utf8'),re.M):
  path=p.parent.parent/'app/audio'/(k+'.mp3')
  if path.exists() and previous.get(k,{}).get('script')==line:continue
  parts=re.split(r'(?<=[.?!]) +',line.replace('’',"'"))
  buffers=[]
  for s in parts:
   data=b''.join(c.audio_int16_bytes for c in v.synthesize(s,syn_config=SynthesisConfig(length_scale=1.1,noise_scale=.5,noise_w_scale=.333)))
   assert data,k
   buffers.append(data)
  pause=.24
  if k.endswith('-listen-8'):
   duration=sum(map(len,buffers))/44100
   pause=max(.22,(24-duration)/max(1,len(buffers)-1))
  raw=bytes(4410)+bytes(2*int(pause*22050)).join(buffers)+bytes(8820)
  temp=path.with_suffix('.temp.mp3')
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','22050','-ac','1','-i','-','-b:a','96k',str(temp)],input=raw,check=True)
  temp.replace(path)
  if k.endswith('-listen-8'):print(k,len(raw)/44100,flush=True)
 print(n,'synthesized')
