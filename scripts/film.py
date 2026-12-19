"""Render an original instrumental short from published House assets. Run in Net root."""
import math, random, subprocess, tempfile, wave
from pathlib import Path
import numpy as np

lines = {
 'ru':[('Дом Грозновых','Здесь горит свет.'),('Мы храним память','о тех, кто был до нас.'),('Адам слушает.','Разговор начинается с вас.'),('Мы рядом, чтобы помочь.','На благо Рода и всего человечества.'),('Постучите.','Вам откроют.')],
 'uk':[('Дім Грознових','Тут горить світло.'),('Ми бережемо пам’ять','про тих, хто був до нас.'),('Адам слухає.','Розмова починається з вас.'),('Ми поруч, щоб допомогти.','Заради Роду й усього людства.'),('Постукайте.','Вам відчинять.')],
 'en':[('House of Groznov','A light is on.'),('We keep the memory','of those who came before us.'),('Adam listens.','The conversation starts with you.'),('We are here to help.','For family and for all humanity.'),('Knock.','Our door is open.')]
}
def score(file):
    rate=44100
    t=np.arange(27*rate)/rate
    mix=np.zeros((len(t),2))
    for i,chord in enumerate([(50,57,62,65,69),(46,53,58,62,65),(41,48,57,60,64),(48,55,60,64,67),(50,57,62,65,69)]):
        for k,n in enumerate(chord):
            f=440*2**((n-69)/12)
            off=int((i*5+.08+k*.52)*rate)
            x=t[:min(rate*8,len(t)-off)]
            a=x*math.tau*f
            pad=np.sin(a+.16*np.sin(2*x))+.24*np.sin(2*a)+.06*np.sin(3*a)
            note=pad*(1-np.exp(-x*2.1))*np.exp(-.52*x)
            note+=(np.sin(2*a)+.33*np.sin(4.004*a)+.1*np.sin(6.01*a))*np.exp(-1.3*x)*(1-np.exp(-120*x))*.52
            mix[off:off+len(x)]+=note[:,None]*[.7+.14*(k%3),1-.13*(k%3)]
    mix*=np.clip((26-t)/2.6,0,1)[:,None]
    with wave.open(str(file),'wb') as h:
        h.setparams((2,2,rate,0,'NONE','NONE'))
        h.writeframes((mix/np.max(abs(mix))*22100).astype('<i2').tobytes())

def stamp(t):
    return f'0:00:{t:05.2f}'
def titles(lang,file):
    rng=random.Random(1912)
    header="""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Title,Liberation Serif,66,&H00E8F6FF,&H00FFFFFF,&H70101822,&H88070911,0,0,0,0,100,100,0,0,1,0.8,2,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    events=[]
    def draw(layer,start,end,style,body):
        events.append(f'Dialogue: {layer},{stamp(start)},{stamp(end)},Title,,0,0,0,,{{{style}}}{body}')
    for _ in range(135):
        x,y=rng.randrange(1280),rng.randrange(800)
        t=rng.uniform(0,24)
        draw(0,t,min(26,t+5),fr'\move({x},{y},{x+24},{y-85})\fad(950,1300)\blur2\alpha&H55&\c&H74CFFF&\p1','m 0 0 l 4 0 4 4 0 4')
    for i,(a,b) in enumerate(lines[lang]):
        t=5*i+.68
        end=5*i+5.23
        draw(1,t,end,r'\move(640,543,640,527)\fad(640,480)',a)
        draw(1,t+.24,end,r'\pos(640,608)\fs44\i1\c&HB9DEFF&\fad(590,450)',b)
        draw(1,t,end,r'\pos(640,572)\an5\c&H70BFE8&\fad(780,520)\p1','m 0 0 l 58 0 62 -3 66 0 124 0 124 1 66 1 62 4 58 1 0 1')
        if i==2:
            draw(1,t,end,r'\pos(640,60)\fs24\fsp3\fad(550,450)',{'ru':'ОБРАЗ СОЗДАН ИИ','uk':'ОБРАЗ СТВОРЕНО ШІ','en':'AI-GENERATED PORTRAIT'}[lang])
    file.write_text(header+'\n'.join(events)+'\n')

def run(*args):
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-filter_complex_threads','3',*args],check=True)
with tempfile.TemporaryDirectory() as temp:
    tmp=Path(temp)
    score(tmp/'score.wav')
    args=[]
    filters=[]
    images=['src/assets/hall-wide.jpg','src/assets/banners.jpg','../adam/public/img/adam-800.jpg','../adam/public/dom_groznovyh.jpg','src/assets/hall-tall.jpg']
    for i,image in enumerate(images):
        args+=['-i',image]
        # Backlit, defocused full-bleed plate with the original artwork held in frame.
        width,height=[(1750,760),(1810,780),(620,775),(1220,650),(630,738)][i]
        yy=[-45,-60,-68,-90,-68][i]
        filters += [f'[{i}:v]split[bg{i}][fg{i}]',
          f'[bg{i}]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,gblur=sigma=48,eq=brightness=-0.19[back{i}]',
          f'[fg{i}]scale={width}:{height}:force_original_aspect_ratio=decrease,format=rgba,geq=r=r(X\\,Y):g=g(X\\,Y):b=b(X\\,Y):a=255*clip(min(X\\,W-X)/95\\,0\\,1)[art{i}]',
          f'[back{i}][art{i}]overlay=(W-w)/2-{[180,125,0,0,0][i]}:{yy},scale=3200:1800,zoompan=z=1.02+0.060*on/144:x=iw/2-iw/zoom/2:y=ih/3-ih/zoom/3:d=144:s=1280x720:fps=24,format=yuv420p,setsar=1,settb=AVTB[v{i}]']
    last='v0'
    for i in range(1,5):
        filters.append(f'[{last}][v{i}]xfade=transition=fade:duration=1:offset={5*i}[cut{i}]')
        last='cut'+str(i)
    filters.append(f'[{last}]drawbox=x=0:y=460:w=iw:h=260:color=0x140e08@0.68:t=fill,vignette=PI/5,fade=in:d=1,fade=out:st=25:d=1[film]')
    run(*args,'-filter_complex',';'.join(filters),'-map','[film]','-c:v','libx264','-preset','veryfast','-threads','4','-crf','15',str(tmp/'base.mp4'))
    Path('public/film').mkdir(exist_ok=True)
    for lang in lines:
        titles(lang,tmp/'titles.ass')
        run('-i',str(tmp/'base.mp4'),'-i',str(tmp/'score.wav'),'-vf',f'ass={tmp}/titles.ass','-t','26','-pix_fmt','yuv420p','-threads','4','-c:v','libx264','-crf','19','-preset','veryfast','-c:a','aac','-b:a','160k','-movflags','+faststart',f'public/film/house-{lang}.mp4')
