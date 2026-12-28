from PIL import Image, ImageDraw, ImageFont
import textwrap, os
S='/tmp/w/shots/'; O='/tmp/w/out/'
F='/usr/share/fonts/truetype/dejavu/'
def font(n,s): return ImageFont.truetype(F+n,s)
SERIF='DejaVuSerif-Bold.ttf'; SANS='DejaVuSans.ttf'; SB='DejaVuSans-Bold.ttf'
BG=(10,18,32); GOLD=(240,189,110); TXT=(235,240,248); MUT=(150,165,190)
FOOT={'cs':'Interaktivní atlas · pracovní verze · data se průběžně ověřují','en':'Interactive atlas · work in progress · data is still being verified'}
URL='polik9000.github.io/World-through-their-eyes'
T={ # kicker,title,sub per slide
'cs':[('Řím · 100 n. l.','Co o světě doložitelně věděl Řím?','Atlas ukazuje, co v daném roce skutečně dokládají prameny.'),
 ('Čína · 100 n. l.','Čína za dynastie Chan','Stejný rok, jiná perspektiva. Barva značí druh dokladu.'),
 ('Porovnání · 100 n. l.','Řím a Čína ve stejném roce','Dvě perspektivy vedle sebe, každá podle svých dokladů.'),
 ('Časová osa','Posuňte rok, mapa se změní','Latinská Evropa: rok 1000 a rok 1491 n. l.'),
 ('Cesty cestovatelů','Marco Polo, 1271–1295','Doložené a odvozené úseky cesty jsou odlišeny.'),
 ('Zdroj a nejistota','Každé tvrzení má svůj doklad','Šedá = v datasetu chybí relevantní doklad, ne neznalost. Starověké Řecko, 300 př. n. l.'),
 ('Mobil i počítač','Otevřete atlas','Funguje i na telefonu. '+URL)],
'en':[('Rome · 100 CE','What did Rome demonstrably know about the world?','The atlas shows what the sources actually document for a given year.'),
 ('China · 100 CE','China under the Han dynasty','Same year, different perspective. Colour shows the kind of evidence.'),
 ('Comparison · 100 CE','Rome and China in the same year','Two perspectives side by side, each by its own evidence.'),
 ('Timeline','Move the year, the map changes','Latin Europe: 1000 CE and 1491 CE.'),
 ('Traveller routes','Marco Polo, 1271–1295','Documented and inferred route sections are marked apart.'),
 ('Source and uncertainty','Every claim has its evidence','Grey = no relevant evidence in the dataset, not ignorance. Ancient Greece, 300 BCE.'),
 ('Mobile and desktop','Open the atlas','Works on a phone too. '+URL)]}
def wrap(d,t,f,w):
    out=[];line=''
    for wd in t.split():
        x=(line+' '+wd).strip()
        if d.textlength(x,font=f)<=w: line=x
        else: out.append(line); line=wd
    out.append(line); return out
def paste(c,im,box,xy,w=None,h=None):
    im=im.crop(box)
    if w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    if h: im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS)
    c.paste(im,xy); ImageDraw.Draw(c).rectangle([xy[0],xy[1],xy[0]+im.width,xy[1]+im.height],outline=(70,90,120),width=2); return im
def head(c,d,lang,i,W,pad,ty,tsz,ssz):
    k,t,s=T[lang][i]
    d.text((pad,ty),k.upper(),font=font(SB,ssz-6),fill=GOLD)
    y=ty+ssz+14
    for l in wrap(d,t,font(SERIF,tsz),W-2*pad): d.text((pad,y),l,font=font(SERIF,tsz),fill=TXT); y+=round(tsz*1.2)
    y+=8
    for l in wrap(d,s,font(SANS,ssz),W-2*pad): d.text((pad,y),l,font=font(SANS,ssz),fill=MUT); y+=round(ssz*1.4)
    return y
def foot(d,lang,W,H,pad,sz):
    d.text((pad,H-pad//2-sz-10),FOOT[lang],font=font(SANS,sz),fill=MUT)
    n=1
imgs=lambda n,l:Image.open(f'{S}{n}-{l}.png').convert('RGB')
def land(lang,i):
    W,H=1920,1080; c=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(c)
    y=head(c,d,lang,i,W,80,50,56,26)
    top=max(y+20,250); avail=H-top-80
    I=lambda n:imgs(n,lang)
    if i in(0,1): paste(c,I('a-rome' if i==0 else 'b-han'),(0,170,1920,900),(80,top),h=avail)
    elif i==2: im=paste(c,I('c-cmp'),(0,235,1920,880),(80,top),w=1760)
    elif i==3:
        paste(c,I('d-tl1'),(560,190,1520,650),(80,top+0),w=860); paste(c,I('d-tl2'),(560,190,1520,650),(980,top),w=860)
        paste(c,I('d-tl2'),(0,975,1920,1080),(80,top+450),w=1760)
        d.text((80,top+415),'1000 n. l.' if lang=='cs' else '1000 CE',font=font(SB,26),fill=GOLD); d.text((980,top+415),'1491 n. l.' if lang=='cs' else '1491 CE',font=font(SB,26),fill=GOLD)
    elif i==4: paste(c,I('e-jour'),(0,57,1540,1030),(80,top),h=avail)
    elif i==5: paste(c,I('f-evid'),(0,57,1920,680),(80,top),w=1760)
    elif i==6:
        m=Image.open(f'{S}g-mob-{lang}.png').convert('RGB'); paste(c,m,(0,0,1170,2532),(1300,40),h=1000)
        d.text((80,top+30),'👉'if 0 else URL,font=font(SB,40),fill=GOLD)
        d.text((80,top+100),{'cs':'Nic se neinstaluje. Otevřete odkaz v prohlížeči.','en':'Nothing to install. Open the link in a browser.'}[lang],font=font(SANS,28),fill=TXT)
    foot(d,lang,W,H,80,22); return c
def port(lang,i):
    W,H=1080,1350; c=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(c)
    y=head(c,d,lang,i,W,60,70,60,30)
    top=max(y+30,400); I=lambda n:imgs(n,lang)
    if i in(0,1): paste(c,I('a-rome' if i==0 else 'b-han'),(780,170,1780,970),(60,top),w=900)
    elif i==2:
        a=I('c-cmp'); paste(c,a,(0,400,960,760),(60,top+40),w=960); paste(c,a,(960,290,1920,650),(60,top+440),w=960)
        d.text((60,top),'Čína · Chan' if lang=='cs' else 'China · Han',font=font(SB,28),fill=GOLD); d.text((60,top+400),'Řím' if lang=='cs' else 'Rome',font=font(SB,28),fill=GOLD)
    elif i==3:
        paste(c,I('d-tl1'),(560,190,1520,650),(190,top+30),w=700); paste(c,I('d-tl2'),(560,190,1520,650),(190,top+480),w=700)
        d.text((60,top),'1000 n. l.' if lang=='cs' else '1000 CE',font=font(SB,28),fill=GOLD); d.text((60,top+450),'1491 n. l.' if lang=='cs' else '1491 CE',font=font(SB,28),fill=GOLD)
    elif i==4: paste(c,I('e-jour'),(0,57,1540,1030),(60,top),w=960)
    elif i==5: paste(c,I('f-evid'),(440,57,1920,680),(60,top),w=960)
    elif i==6:
        m=Image.open(f'{S}g-mob-{lang}.png').convert('RGB'); paste(c,m,(0,0,1170,2532),(60,top-20),h=760)
        d.text((420,top+200),URL.split('/')[0],font=font(SB,28),fill=GOLD); d.text((420,top+240),'/World-through-',font=font(SB,28),fill=GOLD); d.text((420,top+280),'their-eyes',font=font(SB,28),fill=GOLD)
    foot(d,lang,W,H,60,24); return c
for lang in('cs','en'):
    for i in range(7):
        land(lang,i).save(f'{O}slide-{lang}-{i+1:02d}.png',optimize=True)
        port(lang,i).convert('RGB').save(f'{O}carousel-{lang}-{i+1:02d}.jpg',quality=88)
