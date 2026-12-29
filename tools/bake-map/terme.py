"""Recorrido de las vallas: el límite municipal de Castellbell i el Vilar y, donde cae fuera del mapa, su borde.
Fuente: ICGC, Divisions administratives 1:5.000 (CC BY 4.0). Escribe public/map/terme.dat."""
import gzip,json,math,os,sys,urllib.request
from shapely.geometry import Point,box,shape
from shapely.ops import transform
HERE=os.path.dirname(os.path.abspath(__file__))
LAT0,LON0=41.6290,1.8620;KY=111132.0;KX=111320*math.cos(math.radians(LAT0))
M=16 # la valla se separa esto del borde del mapa calculado
AREA=box(-1404+M,-1764+M,-1404+576*4-M,-1764+832*4-M) # el rectángulo de bake.py
URL=('https://geoserveis.icgc.cat/servei/catalunya/divisions-administratives/wfs?service=WFS&version=2.0.0&request=GetFeature'
 '&typeNames=divisions_administratives_wfs:divisions_administratives_municipis_5000&outputFormat=GEOJSON&srsName=EPSG:4326'
 '&bbox=41.60,1.83,41.66,1.90,urn:ogc:def:crs:EPSG::4326')
F=json.loads(urllib.request.urlopen(URL,timeout=60).read())['features']
g=shape(next(f for f in F if f['properties']['NOMMUNI']=='Castellbell i el Vilar')['geometry'])
g=transform(lambda x,y,z=None:((x-LON0)*KX,-(y-LAT0)*KY),g).buffer(0)
# sin lenguas estrechas, por las que no se podría pasar con la valla a los dos lados
g=g.intersection(AREA).buffer(-14).buffer(14,join_style='mitre').intersection(AREA)
g=max(getattr(g,'geoms',[g]),key=lambda q:q.contains(Point(0,0))).simplify(3)
r=[round(v,1) for p in list(g.exterior.coords)[:-1] for v in p]
print(len(r)//2,'puntos',round(g.length),'m',round(100*g.area/AREA.area),'% del mapa, huecos',len(g.interiors))
open(HERE+'/../../public/map/terme.dat','wb').write(gzip.compress(json.dumps(r,separators=(',',':')).encode(),9,mtime=0))
