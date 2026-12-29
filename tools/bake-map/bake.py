"""Genera public/map/* a partir de OSM, Catastro y el terreno del ICGC (mdt.py). El horizonte lejano sale de AWS Terrain Tiles.
Sistema local en metros: x=este, z=sur, y=altitud. Origen en el Borràs."""
import json,math,gzip,io,os,urllib.request,sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
from shapely.geometry import LineString,Polygon,Point,MultiPolygon,box
from shapely.ops import linemerge,polygonize,unary_union
from shapely.strtree import STRtree
import shapely
from mdt import mdt
HERE=os.path.dirname(os.path.abspath(__file__));RAW=HERE+'/raw/';OUT=HERE+'/../../public/map/'
LAT0,LON0=41.6290,1.8620;KY=111132.0;KX=111320*math.cos(math.radians(LAT0))
def xy(lat,lon):return ((lon-LON0)*KX,-(lat-LAT0)*KY)
X0,Z0,NX,NZ,S=-1404,-1764,576,832,4;X1,Z1=X0+NX*S,Z0+NZ*S;AREA=box(X0,Z0,X1,Z1)
def tile(z,x,y):
    p=f'{RAW}tiles/{z}_{x}_{y}.png';os.makedirs(RAW+'tiles',exist_ok=True)
    if not os.path.exists(p):open(p,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png').read())
    a=np.asarray(Image.open(p).convert('RGB')).astype(float);return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def dem(xs,zs,z):
    lat=LAT0-zs/KY;lon=LON0+xs/KX;n=2**z*256
    px=(lon+180)/360*n-.5;py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-.5
    tx0,tx1,ty0,ty1=int(px.min()//256),int(px.max()//256)+1,int(py.min()//256),int(py.max()//256)+1
    big=np.block([[tile(z,x,y) for x in range(tx0,tx1+1)] for y in range(ty0,ty1+1)])
    return map_coordinates(big,[py-ty0*256,px-tx0*256],order=1)
gx,gz=np.meshgrid(X0+np.arange(NX+1)*S,Z0+np.arange(NZ+1)*S)
suelo=mdt(X0,Z0,NX*S,NZ*S,lambda x,z:(LON0+x/KX,LAT0-z/KY),RAW+'mdt')
H=gaussian_filter(suelo(gx,gz),.7) # solo quita el escalón de los grises
def hs(A,x,z):return map_coordinates(A,[(np.asarray(z)-Z0)/S,(np.asarray(x)-X0)/S],order=1,mode='nearest')
L=json.load(open(RAW+'lines.json'))['elements'];A=json.load(open(RAW+'areas.json'))['elements'];C=json.load(open(RAW+'catastro.json'))
geo=lambda g:[xy(p['lat'],p['lon']) for p in g if p]
# --- río
riv=next(e for e in A if e['type']=='relation' and e['tags'].get('name')=='Riu Llobregat')
ls=[LineString(geo(m['geometry'])) for m in riv['members'] if len(geo(m['geometry']))>1]
RP=unary_union([p for p in polygonize(unary_union(ls))]).intersection(AREA.buffer(300))
cl=LineString(geo(next(e for e in L if e.get('tags',{}).get('waterway')=='river')['geometry']))
cl=cl.intersection(AREA.buffer(200))
if cl.geom_type!='LineString':cl=max(cl.geoms,key=lambda g:g.length)
print('rio area',RP.area,'long',cl.length)
RP=unary_union([RP,cl.buffer(13)])
D=np.arange(0,cl.length,10);pts=np.array([cl.interpolate(d).coords[0] for d in D])
lev=suelo(pts[:,0],pts[:,1]);lev=np.minimum.accumulate(gaussian_filter(lev,6))
lev=np.minimum.accumulate(gaussian_filter(lev,10))-1.0
print('nivel rio',lev[0],lev[-1])
P=shapely.points(gx,gz);dr=shapely.distance(RP,P);inside=dr==0
near=dr<90;WL=np.zeros_like(H)
idx=shapely.line_locate_point(cl,P[near]);WL[near]=np.interp(idx,D,lev)
edge=shapely.distance(RP.boundary,P)
H[inside]=(WL-np.clip(edge*.25,.4,2.6))[inside]
bank=(~inside)&near;t=np.clip(dr/40,0,1)
H[bank]=np.clip(H,WL+.35+np.minimum(dr*.1,3),WL+.5+dr*.5+np.maximum(0,dr-30)*2)[bank]
# --- edificios
B=[]
for c in C:
    r=[xy(*p) for p in c['ring']];p=Polygon(r)
    if not p.is_valid:p=p.buffer(0)
    if p.is_empty or p.geom_type!='Polygon' or p.area<6 or not AREA.buffer(-20).contains(p):continue
    if c['floors']<1:continue
    q=p.simplify(.25);B.append(dict(g=c['id'].split('_')[0],f=c['floors'],p=shapely.geometry.polygon.orient(q,1)))
cat=STRtree([b['p'] for b in B]);n0=len(B)
for e in A:   # OSM solo donde el Catastro no tiene nada
    t=e.get('tags',{})
    if e['type']!='way' or 'building' not in t or t['building'] in('roof','ruins') or len(e['geometry'])<4:continue
    p=Polygon(geo(e['geometry'])).buffer(0)
    if p.geom_type!='Polygon' or p.area<12 or not AREA.buffer(-20).contains(p) or len(cat.query(p,'intersects')):continue
    B.append(dict(g='o%d'%e['id'],f=int(t.get('building:levels','2') or 2),p=shapely.geometry.polygon.orient(p.simplify(.3),1)))
print('edificios',n0,'+',len(B)-n0)
BT=STRtree([b['p'] for b in B])
# --- calles y vías
W=dict(motorway=10,trunk=8,primary=8,tertiary=7,residential=6,unclassified=5,service=4,living_street=5,pedestrian=5,track=3.2,path=1.6,footway=1.8,cycleway=2,steps=2,motorway_link=5,trunk_link=5,primary_link=5,tertiary_link=5)
DRV={'motorway','trunk','primary','tertiary','residential','unclassified','service','living_street','motorway_link','trunk_link','primary_link','tertiary_link'}
def resample(p,step):
    o=[p[0]]
    for a,b in zip(p,p[1:]):
        n=max(1,int(math.ceil(math.dist(a,b)/step)))
        o+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(1,n+1)]
    return o
def clip(g):
    c=LineString(g).intersection(AREA.buffer(-6))
    return [list(x.coords) for x in (c.geoms if hasattr(c,'geoms') else [c]) if x.geom_type=='LineString' and x.length>2]
roads=[];br={};GN={};GE=[]
for e in L:
    t=e.get('tags',{})
    if e['type']!='way':continue
    k=t.get('highway') or {'rail':'rail','narrow_gauge':'rail'}.get(t.get('railway'))
    if k not in W and k!='rail':continue
    if t.get('area')=='yes' or 'tunnel' in t or t.get('covered')=='yes':continue
    g=geo(e['geometry']);w=W.get(k,3.4)
    if k in DRV and k not in('motorway','rail'):
        l=LineString(g);ds=[BT.geometries[BT.nearest(l.interpolate(d))].distance(l.interpolate(d)) for d in np.arange(0,l.length+.1,5)]
        w=max(3.2,min(w,2*np.percentile(ds,20)-.6))
    gauge='n' if t.get('railway')=='narrow_gauge' else 'w' if k=='rail' else None
    if 'bridge' in t and t['bridge']!='no':
        br.setdefault((k,t.get('name') or t.get('ref') or ''),[]).append((g,w,gauge));
    else:
        for c in clip(g):roads.append(dict(k=k,w=round(float(w),1),n=t.get('name',''),p=resample(c,5),g=gauge))
    if k in DRV and k not in('motorway','motorway_link'):
        ow=t.get('oneway')
        for a,b in zip(g,g[1:]):
            if not(AREA.buffer(-15).contains(Point(a)) and AREA.buffer(-15).contains(Point(b))):continue
            ia,ib=[GN.setdefault((round(q[0],1),round(q[1],1)),len(GN)) for q in(a,b)]
            GE.append([ia,ib,1 if ow=='yes' else -1 if ow=='-1' else 0,round(float(w),1)])
# --- terreno plano bajo las calles
num=np.zeros_like(H);den=np.zeros_like(H);H0=H.copy()
isroad=np.zeros(H.shape,bool);hard=np.full(H.shape,1e9)
for r in roads:
    p=np.array(r['p']);hh=hs(H0,p[:,0],p[:,1])
    if len(hh)>4:
        q=gaussian_filter(hh,2.0,mode='nearest');u=np.minimum(np.arange(len(hh)),np.arange(len(hh))[::-1])/3;u=np.clip(u,0,1);hh=hh*(1-u)+q*u
    r['h']=hh;l=LineString(r['p']);hw=r['w']/2;blend=9 if r['w']>3 else 4
    x0,z0,x1,z1=l.bounds;m=hw+blend+3
    i0,i1=max(0,int((x0-m-X0)//S)),min(NX,int((x1+m-X0)//S)+1);j0,j1=max(0,int((z0-m-Z0)//S)),min(NZ,int((z1+m-Z0)//S)+1)
    sl=(slice(j0,j1+1),slice(i0,i1+1));pp=P[sl];d=shapely.distance(l,pp)
    s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p,axis=0).T))]);loc=shapely.line_locate_point(l,pp)
    tgt=np.interp(loc,s,hh);wt=np.clip(1-(d-hw-2.8)/blend,0,1)
    if r['k'] in('path','footway','steps'):wt*=.6
    ww=wt**2*(1/(.5+np.maximum(0,d-hw)))**2
    num[sl]+=ww*tgt;den[sl]+=ww;hard[sl]=np.minimum(hard[sl],1-wt)
m=den>0;wt=np.where(m,1-np.minimum(hard,1),0)
prot=inside|(dr<3)
H=np.where(m&~prot,H0*(1-wt)+wt*(num/np.where(m,den,1)),H0)
for r in roads:r['h']=np.maximum(hs(H,*np.array(r['p']).T),0)
# --- puentes
for (k,n),v in br.items():
    mg=linemerge([LineString(g) for g,_,_ in v]) if len(v)>1 else LineString(v[0][0])
    for l in (mg.geoms if hasattr(mg,'geoms') else [mg]):
        for c in clip(list(l.coords)):
            p=resample(c,5);a=np.array(p);s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(a,axis=0).T))])
            ends=hs(H,a[[0,-1],0],a[[0,-1],1]);hh=ends[0]+(ends[1]-ends[0])*s/s[-1]
            if n=='el Pont Vell':hh=hh+2.2*np.sin(np.pi*s/s[-1])
            roads.append(dict(k=k,w=max(v[0][1],3 if n=='el Pont Vell' else 1.8),n=n,p=p,h=hh,g=v[0][2],b=1))
# --- clases de suelo: 0 bosque 1 prado 2 urbano 3 roca 4 lecho 5 campo 6 deporte
sy,sx=np.gradient(H,S);slope=np.hypot(sx,sy)
db=np.full(H.shape,99.);ib=BT.query_nearest(P.ravel(),all_matches=False);db=shapely.distance(P.ravel(),np.array(BT.geometries)[ib[1]]).reshape(H.shape)
K=np.zeros(H.shape,np.uint8);K[db<26]=1;K[(db<11)]=2;K[(slope>.95)&(db>8)]=3
pools=[]
for e in A:
    t=e.get('tags',{})
    if e['type']!='way' or len(e.get('geometry',[]))<4:continue
    p=Polygon(geo(e['geometry'])).buffer(0);lu=t.get('landuse');le=t.get('leisure')
    v=5 if lu in('farmland','allotments','meadow','farmyard') else 1 if le in('park','playground') or lu=='grass' else 6 if le=='pitch' else 2 if lu in('industrial','railway','cemetery') or t.get('amenity')=='parking' or le=='sports_centre' else 3 if lu=='quarry' else None
    if le=='swimming_pool' and AREA.contains(p) and p.geom_type=='Polygon':pools.append((p,t.get('name','')))
    if v is not None:K[shapely.contains(p,P)&(db>2)]=v
K[(dr>0)&(dr<7)]=1
for r in roads:
    if r.get('b') or r['w']<3.1:continue
    l=LineString(r['p']);x0,z0,x1,z1=l.bounds;m=r['w']/2+.3
    sl=(slice(max(0,int((z0-m-Z0)//S)),int((z1+m-Z0)//S)+2),slice(max(0,int((x0-m-X0)//S)),int((x1+m-X0)//S)+2))
    K[sl][shapely.distance(l,P[sl])<m]=8 if r['k']=='track' or r['k']=='rail' else 7
K[inside]=4
# --- piscinas: explanada
PO=[]
for p,n in pools:
    c=p.centroid;h=float(hs(H,[c.x],[c.y])[0]);q=p.buffer(5 if not n else 14);mm=shapely.contains(q,P);H[mm]=h;K[mm]=2
    PO.append(dict(r=[round(v,2) for pt in p.exterior.coords[:-1] for v in pt],h=round(h,2),n=n))
# --- agua
cells=[];mask=dr<5
for j in range(NZ):
    row=mask[j,:-1]|mask[j,1:]|mask[j+1,:-1]|mask[j+1,1:]
    i=np.flatnonzero(row)
    if len(i):
        for a in np.split(i,np.flatnonzero(np.diff(i)>1)+1):cells.append([j,int(a[0]),int(a[-1])+1])
wl=[round(float(v),2) for v in lev]
# --- edificios: base y puerta
RT=[r for r in roads if r['k'] in DRV|{'pedestrian','footway'} and r['k'] not in('motorway','motorway_link','trunk') and not r.get('b')]
RL=STRtree([LineString(r['p']) for r in RT]);bo=[];groups={}
for b in B:
    c=np.array(b['p'].exterior.coords[:-1]);h=hs(H,c[:,0],c[:,1]);b['y']=float(np.median(h)*.5+h.max()*.5);b['lo']=float(h.min())
    groups.setdefault(b['g'],[]).append(b)
gid={g:i for i,g in enumerate(groups)}
for g,v in groups.items():
    y=max(x['y'] for x in v if x['p'].area>=.3*max(q['p'].area for q in v))
    for x in v:x['y']=y if abs(x['y']-y)<4 else x['y']
def door(poly,street=None):
    if street:l=min((LineString(r['p']) for r in RT if street in r['n']),key=poly.distance)
    else:l=RL.geometries[RL.nearest(poly)];d=poly.distance(l)
    ring=list(poly.exterior.coords);best=None
    for a,q in zip(ring,ring[1:]):
        ln=math.dist(a,q)
        if ln<1.6:continue
        mx,mz=(a[0]+q[0])/2,(a[1]+q[1])/2;nx,nz=(q[1]-a[1])/ln,-(q[0]-a[0])/ln
        if poly.contains(Point(mx+nx*.2,mz+nz*.2)):nx,nz=-nx,-nz
        dd=l.distance(Point(mx+nx,mz+nz));ob=Point(mx+nx*1.6,mz+nz*1.6)
        blk=any(BT.geometries[k].contains(ob) for k in BT.query(ob))
        sc=dd-min(ln,8)*.35+(60 if blk else 0)
        if best is None or sc<best[0]:best=(sc,mx,mz,nx,nz,dd,blk,ln)
    return best
dm={};PS={}
for p in json.load(open(HERE+'/../../src/places/places.json')):
    if p.get('street'):PS[B[BT.nearest(Point(xy(p['lat'],p['lon'])))]['g']]=p['street']
# las puertas y los lugares ya publicados no se mueven: hay fachadas hechas a mano que dependen de ellos (--nuevo los recalcula)
viejo=None if '--nuevo' in sys.argv or not os.path.exists(OUT+'map.dat') else json.loads(gzip.open(OUT+'map.dat').read())
fijas={d[0]:d for d in viejo['doors']} if viejo and len(viejo['buildings'])==len(B) else {}
for g,v in groups.items():
    w=[x for x in v if x['p'].area>35] or v
    d=(0,*fijas[gid[g]][1:],0,0,3) if gid[g] in fijas else min((door(x['p'],PS.get(g)) for x in w),key=lambda q:q[0] if q else 1e9);dm[g]=d
    if d:
        y=float(hs(H,[d[1]+d[3]*1.2],[d[2]+d[4]*1.2])[0])+.12
        for x in v:x['y']=y if x['lo']-1.5<y<x['lo']+7 else x['y']
bo=[[gid[b['g']],b['f'],round(b['y'],2),round(b['lo']-.6,2)]+[round(v,1) for p in b['p'].exterior.coords[:-1] for v in p] for b in B]
doors=[]
for g,v in groups.items():
    if not any(x['p'].area>35 for x in v):continue
    d=dm[g]
    if d and not d[6] and d[5]<30:doors.append([gid[g]]+[round(float(q),2) for q in d[1:5]])
pl=[]
for p in json.load(open(HERE+'/../../src/places/places.json')):
    x,z=xy(p['lat'],p['lon']);o=dict(id=p['id'],x=round(x,2),z=round(z,2),g=-1)
    if not p.get('open') and p['kind']!='pool':
        i=BT.nearest(Point(x,z));q=BT.geometries[i];o['off']=round(q.distance(Point(x,z)),1)
        grp=[y['p'] for y in groups[B[i]['g']] if y['p'].distance(Point(x,z))<25 and y['p'].area>20] or [q]
        d=min((door(y,p.get('street')) for y in grp),key=lambda q:q[0] if q else 1e9)
        o.update(g=gid[B[i]['g']],x=round(d[1],2),z=round(d[2],2),nx=round(d[3],3),nz=round(d[4],3),road=round(d[5],1),len=round(d[7],1),area=round(sum(y.area for y in grp)))
    pl.append(o);print(o)
if fijas:pl=viejo['places']
# --- Montserrat y horizonte
fs=200;fn=90;fx,fz=np.meshgrid((np.arange(fn+1)-fn/2)*fs-1500,(np.arange(fn+1)-fn/2)*fs+800)
F=dem(fx,fz,12)
def save(n,a):open(OUT+n,'wb').write(gzip.compress(a.tobytes(),9,mtime=0));print(n,os.path.getsize(OUT+n))
q=np.clip(np.round((H-50)*50),0,65535).astype(np.uint16);dl=q.copy();dl[:,1:]=q[:,1:]-q[:,:-1];save('height.dat',dl.astype('<u2'))
save('class.dat',K);save('far.dat',np.clip(np.round(F),0,65535).astype('<u2'))
nodes=[[round(a,1),round(b,1)] for a,b in GN]
M=dict(x0=X0,z0=Z0,nx=NX,nz=NZ,s=S,far=dict(n=fn,s=fs,x=float(fx[0,0]),z=float(fz[0,0])),
 roads=[[r['k'],r['w'],r['n'],r.get('b',0),r['g'] or '',[round(float(v),2) for (a,b),h in zip(r['p'],r['h']) for v in(a,h,b)]] for r in roads],
 buildings=bo,doors=doors,pools=PO,water=dict(cells=cells,line=[round(float(v),1) for p in pts for v in p],lev=wl),nodes=nodes,edges=GE,places=pl)
open(OUT+'map.dat','wb').write(gzip.compress(json.dumps(M,separators=(',',':'),ensure_ascii=False).encode(),9,mtime=0))
print('map.dat',os.path.getsize(OUT+'map.dat'),'roads',len(roads),'doors',len(doors),'groups',len(groups),'nodes',len(nodes))
if '--png' in sys.argv:
    import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
    f,a=plt.subplots(figsize=(13,19));a.imshow(H,extent=(X0,X1,Z1,Z0),cmap='terrain');a.contourf(gx,gz,inside,levels=[.5,1.5],colors=['#36c'])
    for r in roads:a.plot(*np.array(r['p']).T,color='r' if r.get('b') else 'k' if r['k']=='rail' else 'w',lw=1.6 if r['w']>4 else .5)
    for b in B:a.fill(*b['p'].exterior.xy,color='#a33')
    for p in pl:a.plot(p['x'],p['z'],'y*');a.text(p['x'],p['z'],p['id'],fontsize=7)
    f.savefig(sys.argv[-1],dpi=70,bbox_inches='tight')
