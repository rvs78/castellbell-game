"""Extrae el JSON de Overpass guardado por el conector y lo deja en raw/."""
import json,sys,re,html
for src,dst in zip(sys.argv[1::2],sys.argv[2::2]):
    t=json.load(open(src))['rawHtml']
    m=re.search(r'<pre[^>]*>(.*)</pre>',t,re.S)
    if m:t=html.unescape(m.group(1))
    d=json.loads(t[t.index('{'):t.rindex('}')+1]);json.dump(d,open(dst,'w'),separators=(',',':'),ensure_ascii=False)
    print(dst,len(d['elements']),d.get('remark'),d['osm3s']['timestamp_osm_base'])
