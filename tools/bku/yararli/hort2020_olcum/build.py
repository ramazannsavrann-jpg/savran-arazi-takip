import sys, csv
sys.path.insert(0,'/tmp/scripts')
from olc import analyze
INS=(183.0,662.0,'p4 basligi: 0% ust kenar 183, 100% alt kenar 662')
FUN=(175.0,654.0,'p6 fungisit basligi: 0% 175, 100% 654')
# (sayfa, bar_index, kaynak_ad, ticari, olcek, ucgen_harfleri, kutular[(harfler,y)], ekstra[(harf,y,not)])
SPEC=[
 ('p4',0,'Chlorantraniliprole','Coragen',INS,'LPEA',[],[]),
 ('p4',1,'Buprofezin','Applaud',INS,'PEO',[],[]),
 ('p4',2,'Bifenthrin','Talstar',INS,'',[('All',659.0)],[]),
 ('p4',3,'Bifenazate','Acramite',INS,'',[('A,C,O,P',214.3)],[]),
 ('p4',4,'Bacillus thuringiensis','Dipel and Xentari',INS,'',[('All',191.0)],[]),
 ('p4',5,'Afidopyrofen','Versys',INS,'PAC',[],[]),
 ('p4',6,'Abamectin','Vertimec',INS,'LOPCA',[],[]),
 ('p5',0,'Pirimicarb','Pirimor',INS,'LCPEOA',[],[]),
 ('p5',1,'NPV','Vivus',INS,'',[('All',199.0)],[]),
 ('p5',2,'Milbemectin','Milbeknock',INS,'EOCP',[],[]),
 ('p5',3,'Indoxacarb','Avatar',INS,'EPCAGLO',[],[]),
 ('p5',4,'Imidacloprid','Confidor',INS,'CPEO',[],[('A',566.0,'ust sirada, taban ortasi'),('L',597.0,'ust sirada, taban ortasi')]),
 ('p5',5,'Hexythiazox','Calibre',INS,'',[('A,E,C,P',202.0)],[]),
 ('p5',6,'Flubendiamide','Belt',INS,'ECPA',[],[]),
 ('p5',7,'Flonicamid','Mainman',INS,'ECPA',[],[]),
 ('p5',8,'Etoxazole','Paramite',INS,'OAPC',[],[]),
 ('p5',9,'Emamectin Benzoate','Proclaim',INS,'LAPO',[],[]),
 ('p5',10,'Cyantraniliprole','Benevia',INS,'LPEOCAG',[],[]),
 ('p5',11,'Clothianadin','Samurai',INS,'',[('A,C,P,L',601.0)],[]),
 ('p5',12,'Chlorpyrifos','Lorsban',INS,'',[('All',661.2)],[]),
 ('p6',0,'Dimethomorph','Acrobat',FUN,'PO',[],[]),
 ('p6',1,'Cypodinal+ Fludioxonil','Switch',FUN,'EAPO',[],[]),
 ('p6',2,'Cyflufenamid','Flute',FUN,'',[('G,L,P,A',194.0)],[]),
 ('p6',3,'Chlorothalonil','',FUN,'',[('O,P,A,E',200.5)],[]),
 ('p6',4,'Boscalid +Kresoxim-Methyl','Colliss',FUN,'AC',[],[]),
 ('p6',5,'Azoxystrobin','Amistar',FUN,'',[('O,P,A,E',197.0)],[]),
 ('p6',6,'Sulfoxaflor','Transform',INS,'PC',[('A,O,E,G,L',556.0)],[]),
 ('p6',7,'Spirotetramat','Movento',INS,'OAGCP',[('L,E',183.2)],[]),
 ('p6',8,'Spinetoram','Success Neo',INS,'LGPC',[('A,O,E',619.0)],[]),
 ('p6',9,'Pyriproxyfen','Admiral Advance',INS,'OL',[('A,P,C,E',282.5)],[]),
 ('p7',0,'Zineb','',FUN,'',[('O,P,A,E',213.5)],[]),
 ('p7',1,'Triadimenol','Bayfidan',FUN,'',[('O,C,P,A,E',219.0)],[]),
 ('p7',2,'Propamocarb Hydrochloride + Fluopicolide','Infinito',FUN,'PCOEA',[],[]),
 ('p7',3,'Penthiopyrad','Fontelis',FUN,'E',[],[]),
 ('p7',4,'Oxathiapiprolin','Zorvec Enicade',FUN,'A',[],[]),
 ('p7',5,'Metiram','Polyram',FUN,'AEP',[],[]),
 ('p7',6,'Metalaxyl','Ridomil Gold',FUN,'EOAP',[],[]),
 ('p7',7,'Mancozeb','',FUN,'AEOCP',[],[]),
]
SAYFA={'p4':4,'p5':5,'p6':6,'p7':7}
cache={}
rows=[]
for p,bi,ad,tic,sc,lets,boxes,extra in SPEC:
    if p not in cache: cache[p]=analyze(f'/tmp/an/{p}.png')
    b=cache[p][bi]
    top,bot=b['top'],b['bottom']
    tips=[t['y'] for t in b['tips']]
    # kenar artiklari: cubuk ust/alt cizgisine 2 px'ten yakin
    tips=[y for y in tips if abs(y-top)>2 and abs(y-bot)>2]
    # kutu oku olan yerleri cikar
    tips=[y for y in tips if all(abs(y-by)>12 for _,by in boxes)]
    # 3.5 px'ten yakin cift minimumlari birlestir
    m=[]
    for y in sorted(tips):
        if m and y-m[-1][-1]<=3.5: m[-1].append(y)
        else: m.append([y])
    tips=[sum(g)/len(g) for g in m]
    assert len(tips)==len(lets), (p,bi,ad,tips,lets)
    x0,x100,olcek=sc
    def add(harf,y,tur,not_=''):
        pct=(y-x0)/(x100-x0)*100
        cubuk=(y-top)/(bot-top)*100
        rows.append(dict(sayfa=SAYFA[p],kaynak_ad=ad,ticari=tic,harf=harf,isaret=tur,konum_px=round(y,1),
            yuzde=round(max(pct,0),1),cubuk_kenari_yuzde=round(max(cubuk,0),1),olcek=olcek,not_=not_))
    for L,y in zip(lets,tips): add(L,y,'ucgen')
    for hs,y in boxes:
        for L in hs.split(','): add(L,y,'kutu_ok' if hs!='All' else 'kutu_ok_All')
    for L,y,n in extra: add(L,y,'ucgen_ust_sira',n)
w=csv.DictWriter(open('/tmp/an/hort2020_konumlar.csv','w',newline='',encoding='utf-8'),fieldnames=list(rows[0]))
w.writeheader(); w.writerows(rows)
for r in rows:
    if r['harf'] in 'OAP' or r['harf']=='All': print(r['kaynak_ad'][:28].ljust(28),r['harf'],r['yuzde'],r['cubuk_kenari_yuzde'],r['isaret'])
