import json, subprocess, os
from PIL import Image, ImageDraw, ImageFont
F='/usr/share/fonts/truetype/dejavu/'
fo=lambda n,s: ImageFont.truetype(F+n,s)
BG=(10,18,32); GOLD=(240,189,110); TXT=(235,240,248); MUT=(150,165,190)
URL='polik9000.github.io/World-through-their-eyes'
meta=json.load(open('/tmp/w/vid/meta.json'))
FOOT={'cs':'Interaktivní atlas · pracovní verze · data se průběžně ověřují','en':'Interactive atlas · work in progress · data is still being verified'}
# key, start offset within recorded action (s after ss), dur, crop(x,y,w,h), (kicker,title,sub) per lang
SC=[('rome',0,2.2,(540,180,1100,720),{'cs':('Řím · 100 n. l.','Co věděl Řím o světě?','Podívejme se, co dokládají prameny.'),'en':('Rome · 100 CE','What did Rome know of the world?','Let us see what the sources document.')}),
('rome',2.2,2.7,(540,180,1100,720),{'cs':('Řím · 100 n. l.','Řím v roce 100','Barva značí druh dokladu.'),'en':('Rome · 100 CE','Rome in 100 CE','Colour shows the kind of evidence.')}),
('han',0.3,4.0,(500,180,1200,720),{'cs':('Čína · 100 n. l.','Čína ve stejném roce','Dynastie Chan, rok 100 n. l.'),'en':('China · 100 CE','China, the same year','Han dynasty, 100 CE.')}),
('cmp',0.3,3.5,(840,200,840,730),{'cs':('Porovnání','Obě perspektivy','Překryv v jedné mapě.'),'en':('Comparison','Both perspectives','Overlaid on one map.')}),
('tl',0.4,5.5,(340,0,1240,1079),{'cs':('Čas','Posuňte časovou osu','Latinská Evropa, 1100 až 1491 n. l.'),'en':('Time','Move the timeline','Latin Europe, 1100 CE to 1491 CE.')}),
('jour',0.4,5.0,(100,40,1440,1040),{'cs':('Cestovatelé','Marco Polo','Cesta 1271–1295.'),'en':('Travellers','Marco Polo','Journey 1271–1295.')}),
('evid',0.2,4.0,(840,57,1080,880),{'cs':('Doklady','Šedá není neznalost','Šedá = v datasetu chybí doklad.'),'en':('Evidence','Grey is not ignorance','Grey = no evidence in the dataset.')}),
('end',0,3.5,None,{'cs':('Interaktivní atlas','World Through Their Eyes','Otevřete atlas: '+URL),'en':('Interactive atlas','World Through Their Eyes','Open the atlas: '+URL)})]
def wrap(d,t,f,w):
    o=[];l=''
    for x in t.split():
        y=(l+' '+x).strip()
        if d.textlength(y,font=f)<=w:l=y
        else:o.append(l);l=x
    o.append(l);return o
def plate(lang,i,sc):
    k,t,s=sc[4][lang]; c=Image.new('RGB',(1080,1920),BG); d=ImageDraw.Draw(c)
    d.text((60,250),k.upper(),font=fo('DejaVuSans-Bold.ttf',34),fill=GOLD)
    y=296; f=fo('DejaVuSerif-Bold.ttf',70)
    for l in wrap(d,t,f,960): d.text((60,y),l,font=f,fill=TXT); y+=82
    f2=fo('DejaVuSans.ttf',38)
    for l in wrap(d,s,f2,960): d.text((60,y+8),l,font=f2,fill=MUT); y+=50
    d.text((60,1520),FOOT[lang],font=fo('DejaVuSans.ttf',26),fill=MUT)
    p=f'/tmp/w/rp/{lang}-{i}.png'; c.save(p); return p
os.makedirs('/tmp/w/rp',exist_ok=True)
for lang in('cs','en'):
    parts=[]
    for i,sc in enumerate(SC):
        pl=plate(lang,i,sc); out=f'/tmp/w/rp/{lang}-{i}.mp4'
        if sc[0]=='end':
            cmd=['ffmpeg','-v','error','-y','-loop','1','-t',str(sc[2]),'-i',pl,'-vf','format=yuv420p,fps=25','-c:v','libx264','-crf','26',out]
        else:
            m=meta[f'{sc[0]}-{lang}']; x,y,w,h=sc[3]
            sh=min(880,round(h*1080/w)); 
            vf=f"[1:v]crop={w}:{h}:{x}:{y},scale=1080:{sh},pad=1080:880:0:(880-{sh})/2:color=0x0a1220[v];[0:v][v]overlay=0:600,format=yuv420p,fps=25"
            cmd=['ffmpeg','-v','error','-y','-loop','1','-i',pl,'-ss',f"{m['ss']+sc[1]:.2f}",'-t',str(sc[2]),'-i',f'/tmp/w/vid/{sc[0]}-{lang}.webm','-filter_complex',vf,'-t',str(sc[2]),'-c:v','libx264','-crf','26',out]
        subprocess.run(cmd,check=True); parts.append(out)
    open(f'/tmp/w/rp/{lang}.txt','w').write(''.join(f"file '{p}'\n" for p in parts))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'/tmp/w/rp/{lang}.txt','-c:v','libx264','-preset','slow','-crf','27','-maxrate','1.3M','-bufsize','2.6M','-pix_fmt','yuv420p','-movflags','+faststart','-an',f'/tmp/w/out/reel-{lang}.mp4'],check=True)
