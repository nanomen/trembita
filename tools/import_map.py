"""Build the route and its local map from OSM XML extracts, using only Python's standard library."""
import argparse
import heapq
import json
import math
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

ORIGIN = (55.6462, 37.7284)
# Public footpaths through Golovanova, along the ponds, across Bataysky and into the park.
STOPS = [
    [(55.64362, 37.73574), (55.64476, 37.73494), (55.64530, 37.73389), (55.64630, 37.7327), (55.64623, 37.73104), (55.64590, 37.72992), (55.64644, 37.72934)],
    [(55.64644, 37.72934), (55.64369, 37.72884)],
    [(55.64369, 37.72884), (55.64218, 37.73195)],
    [(55.64320, 37.73742), (55.64349, 37.73602), (55.64345, 37.73523), (55.64476, 37.73494)]
]
def xy(lat, lon):
    return [round((lon-ORIGIN[1])*111320*math.cos(math.radians(ORIGIN[0])),1),
            round((ORIGIN[0]-lat)*111320,1)]

def import_map(files):
    nodes, ways = {}, {}
    for file in files:
        root = ET.parse(file)
        nodes.update({n.get('id'):xy(float(n.get('lat')),float(n.get('lon'))) for n in root.findall('node')})
        for way in root.findall('way'):
            ways[way.get('id')] = ([n.get('ref') for n in way.findall('nd')],
                                   {n.get('k'):n.get('v') for n in way.findall('tag')})
    graph = defaultdict(dict)
    for refs,tags in ways.values():
        if tags.get('highway') not in ('footway','path','pedestrian','steps','living_street','service','residential') or tags.get('access') in ('private','no') or tags.get('foot')=='no':
            continue
        for a,b in zip(refs,refs[1:]):
            weight = math.dist(nodes[a],nodes[b])*(1.4 if tags['highway'] in ('service','residential') else 1)
            graph[a][b] = graph[b][a] = weight
    def nearest(point):
        return min(graph,key=lambda k:math.dist(nodes[k],xy(*point)))
    def walk(start,end):
        q,dist,previous = [(0,start)],{start:0},{}
        while q:
            cost,a = heapq.heappop(q)
            if a==end:
                path=[a]
                while path[-1]!=start: path.append(previous[path[-1]])
                return list(reversed(path))
            if cost>dist[a]: continue
            for b,w in graph[a].items():
                if cost+w<dist.get(b,math.inf):
                    dist[b]=cost+w; previous[b]=a; heapq.heappush(q,(cost+w,b))
        raise ValueError('Disconnected footpaths near '+str((nodes[start],nodes[end])))
    stages=[]
    for stops in STOPS:
        line=[nearest(stops[0])]
        for stop in stops[1:]:
            line.extend(walk(line[-1],nearest(stop))[1:])
        points=[nodes[i] for i in line]
        length=sum(math.dist(a,b) for a,b in zip(points,points[1:]))
        stages.append({'path':points,'meters':round(length)})
    map_features=[]
    for wid,(refs,tags) in ways.items():
        category = ('building' if tags.get('building') and tags['building']!='no' else
                    'water' if tags.get('natural')=='water' else
                    'park' if tags.get('leisure') in ('park','garden') or tags.get('landuse') in ('grass','forest') else
                    'road' if tags.get('highway') in ('service','residential','tertiary','secondary','primary','living_street') else None)
        if not category: continue
        p=[nodes[n] for n in refs if n in nodes]
        if len(p)<2 or not any(-410<x<630 and -650<y<650 for x,y in p): continue
        feat={'id':wid,'kind':category,'points':p}
        if category=='building':
            feat['floors']=int(tags['building:levels']) if tags.get('building:levels','').isdigit() else None
            feat['number']=tags.get('addr:housenumber','')
            feat['street']=tags.get('addr:street','')
        map_features.append(feat)
    # Assemble outer rings before clipping. Park and river boundaries span many OSM ways.
    done=set()
    for file in files:
        for rel in ET.parse(file).findall('relation'):
            rid=rel.get('id')
            tags={n.get('k'):n.get('v') for n in rel.findall('tag')}
            kind='water' if tags.get('natural')=='water' else 'park' if rid=='2819499' else None
            if not kind or rid in done:continue
            done.add(rid)
            members=[m.get('ref') for m in rel.findall('member') if m.get('role')=='outer' and m.get('ref') in ways]
            pending=[list(ways[k][0]) for k in members]
            while pending:
                ring=pending.pop()
                while ring[0]!=ring[-1]:
                    match=next((i for i,q in enumerate(pending) if ring[-1] in (q[0],q[-1])),None)
                    if match is None:break
                    part=pending.pop(match)
                    ring.extend(part[1:] if ring[-1]==part[0] else list(reversed(part))[1:])
                if ring[0]!=ring[-1]:continue
                points=[nodes[n] for n in ring[:-1]]
                for axis,boundary,direction in [(0,-410,1),(0,630,-1),(1,-650,1),(1,700,-1)]:
                    if not points:break
                    result=[];a=points[-1]
                    for b in points:
                        a_in=(a[axis]-boundary)*direction>=0
                        b_in=(b[axis]-boundary)*direction>=0
                        if a_in!=b_in:
                            t=(boundary-a[axis])/(b[axis]-a[axis])
                            result.append([round(a[i]+t*(b[i]-a[i]),1) for i in (0,1)])
                        if b_in:result.append(b)
                        a=b
                    points=result
                if len(points)>=3:
                    map_features.append({'id':'r'+rid+'-'+ring[0],'kind':kind,'points':points+[points[0]]})
    priority={'park':0,'water':1,'building':2,'road':3}
    map_features.sort(key=lambda f:priority[f['kind']])
    labels = [('34321753','Школа № 2087, корпус 4','Батайский проезд, 45'),
              ('34321751','Новочеркасский бульвар, 36','Новочеркасский бульвар, 36'),
              ('157167703','Маршала Голованова, 13','улица Маршала Голованова, 13')]
    landmarks = []
    for wid,name,address in labels:
        feature = next(f for f in map_features if f['id']==wid)
        points=feature['points'][:-1]
        center=[round(sum(axis)/len(points),1) for axis in zip(*points)]
        path=stages[0]['path']; best=(math.inf,0); along=0
        for a,b in zip(path,path[1:]):
            dx,dy=b[0]-a[0],b[1]-a[1]
            length=math.hypot(dx,dy)
            if not length:continue
            t=max(0,min(1,((center[0]-a[0])*dx+(center[1]-a[1])*dy)/(length*length)))
            dist=math.hypot(center[0]-a[0]-t*dx,center[1]-a[1]-t*dy)
            best=min(best,(dist,along+t*length))
            along+=length
        landmarks.append({'id':wid,'name':name,'address':address,'floors':feature['floors'],'point':center,
                          'level':0,'position':round(best[1]/along,4)})
    places = []
    for wid, key, name, level in [('656569653', 'football', 'Футбольная площадка', 0),
                                   ('1071665206', 'fountain', 'Фонтан в парке', 2)]:
        points = [nodes[n] for n in ways[wid][0][:-1]]
        center = [round(sum(axis) / len(points), 1) for axis in zip(*points)]
        places.append({'id': wid, 'key': key, 'name': name, 'level': level, 'point': center, 'points': points})
    return {'landmarks':landmarks, 'places':places,'originLatLon':ORIGIN,'projection':'local metres east/south','stages':stages,'features':map_features,
            'attribution':'© OpenStreetMap contributors','license':'https://opendatacommons.org/licenses/odbl/1-0/'}

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('osm',nargs='+')
    args.add_argument('-o',default='data/route.json')
    options=args.parse_args()
    data=import_map(options.osm)
    Path(options.o).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    print('Stage distances (metres):', [s['meters'] for s in data['stages']])
    print('Map features:',len(data['features']))
