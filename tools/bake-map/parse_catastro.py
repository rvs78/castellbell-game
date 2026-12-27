"""Convierte las respuestas GML del Catastro (INSPIRE BU.BUILDINGPART) en un JSON compacto."""
import json,re,sys
out={}
for f in sys.argv[2:]:
    t=json.load(open(f))['rawHtml']
    for b in re.findall(r'<bu-ext2d:BuildingPart (.*?)</bu-ext2d:BuildingPart>',t,re.S):
        i=re.search(r'localId>([^<]+)<',b).group(1)
        p=[float(v) for v in re.search(r'<gml:exterior>.*?<gml:posList[^>]*>([^<]+)<',b,re.S).group(1).split()]
        fl=re.search(r'FloorsAboveGround>(\d+)<',b)
        out[i]={'id':i,'floors':int(fl.group(1)) if fl else 1,'ring':[[p[k],p[k+1]] for k in range(0,len(p),2)]}
json.dump(list(out.values()),open(sys.argv[1],'w'),separators=(',',':'));print(len(out),'partes')
