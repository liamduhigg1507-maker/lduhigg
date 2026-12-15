import csv, json, hashlib, sys
rows=[]
for r in csv.DictReader(open('leads/sydney-south-trades-leads.csv',encoding='utf-8')):
    i=hashlib.md5((r['Business']+'|'+r['Phone']).encode()).hexdigest()[:10]
    rows.append({'id':i,'n':r['Business'],'k':r['Niche'],'s':r['Suburb'],'a':r['Address'],'p':r['Phone'],'w':r['Website on directory']})
data=json.dumps(rows,separators=(',',':')).replace('<','\\u003c')
html=open('tracker/template.html',encoding='utf-8').read().replace('__LEADS__',data)
open('tracker/index.html','w',encoding='utf-8').write(html)
print(len(rows),'leads',len(set(x['id'] for x in rows)),'unique ids')
