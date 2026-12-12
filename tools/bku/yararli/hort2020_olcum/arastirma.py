import csv
AD={'Cypodinal+ Fludioxonil':'Cyprodinil + Fludioxonil','Boscalid +Kresoxim-Methyl':'Boscalid + Kresoxim-methyl',
    'Clothianadin':'Clothianidin','Emamectin Benzoate':'Emamectin benzoate',
    'Propamocarb Hydrochloride + Fluopicolide':'Propamocarb hydrochloride + Fluopicolide'}
Y={'O':['Orius_laevigatus'],'A':['Aphidius_colemani'],'P':['Phytoseiulus_persimilis'],
   'All':['Orius_laevigatus','Aphidius_colemani','Phytoseiulus_persimilis']}
def sinif(p):
    return 1 if p<30 else 2 if p<80 else 3 if p<99 else 4
best={}
for r in csv.DictReader(open('/tmp/an/hort2020_konumlar.csv',encoding='utf-8')):
    if r['harf'] not in Y: continue
    m=AD.get(r['kaynak_ad'],r['kaynak_ad'])
    for y in Y[r['harf']]:
        s=sinif(float(r['yuzde']))
        k=(m,y)
        if k not in best or s>best[k]: best[k]=s
rows=[]
for (m,y),s in sorted(best.items()):
    rows.append(dict(etkili_madde=m,yararli=y,sinif=s,kalicilik_hafta='',
                     kaynak='Hort2020 Orius tantillus' if y=='Orius_laevigatus' else 'Hort2020'))
w=csv.DictWriter(open('/tmp/an/arastirma_hort.csv','w',newline='',encoding='utf-8'),fieldnames=list(rows[0]))
w.writeheader(); w.writerows(rows)
print(len(rows))
