"""Fixed public API -> allowlisted catalogue and approved lightweight JPEGs.

No database, storage keys, private repository checkout or credentials required.
On any incomplete catalogue response the previous Pages deployment stays online.
"""
import argparse,concurrent.futures,hashlib,json,re,shutil,subprocess,tempfile,time
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlsplit

API='https://nearby-hyt1.onrender.com'
COMMON='id title description price categories category address latitude longitude source_url source_name source_license_url source_attribution website opening_hours catalog_visibility map_default catalog_reason name_verified_at name_source_url visitor_access visitor_access_source_url visitor_access_verified_at aliases source_title description_source_url description_source_date address_source_url address_source_date identity_sources metro'.split()
EVENT='provider status published_at starts_at ends_at venue registration_required next_starts_at next_ends_at entry_conditions price_text is_ongoing upcoming_sessions verified_at coordinates_source_url coordinates_verified_at age_limit ticket_url period schedule_completeness source_review_required source_review_reasons period_catalog_eligible temporal_status source_check_warning route_point'.split()
OSM='osm_key coordinate_quality category_names possible_duplicates source_date operating_status status_note enrichment_checked_at enrichment_sources'.split()
IMAGE='id url source_url rights_details license author credit license_url attribution original_url caption display_caption label captured_at width height usage display_fit historical_event'.split()

def curl(url,timeout=80):
    if not url.startswith(API+'/') or urlsplit(url).username:raise ValueError('Fixed public application origin only')
    with tempfile.TemporaryDirectory(prefix='nearby-public-export-') as tmp:
        body=Path(tmp)/'body';head=Path(tmp)/'headers'
        cfg='url = '+json.dumps(url)+'\nsilent\nshow-error\nproto = "=https"\nconnect-timeout = 15\nmax-time = '+str(timeout)+'\nmax-filesize = 5242880\noutput = '+json.dumps(body.as_posix())+'\ndump-header = '+json.dumps(head.as_posix())+'\nwrite-out = "%{http_code}"\n'
        result=subprocess.run([shutil.which('curl.exe')or shutil.which('curl'),'--config','-'],input=cfg.encode(),capture_output=True,timeout=timeout+1)
        if result.returncode:raise RuntimeError('Public export transport failed: '+str(result.returncode))
        code=int(result.stdout);headers={}
        for line in head.read_text(encoding='iso8859-1').splitlines():
            if ':'in line:
                k,v=line.split(':',1);headers[k.casefold()]=v.strip()
        if code!=200:raise RuntimeError('Public export HTTP '+str(code))
        return body.read_bytes(),headers

def take(value,keys):return {k:value[k] for k in keys if k in value}

def public_card(row):
    if not isinstance(row,dict) or not isinstance(row.get('id'),int) or not isinstance(row.get('title'),str) or row.get('catalog_visibility')=='hidden':raise ValueError('Not a published card')
    result=take(row,COMMON+EVENT+OSM)
    # Explicit public UI schema, not arbitrary source/editorial/collector metadata.
    card=row.get('card')or{};planning=card.get('planning')or{}
    result['card']={'price':take(card.get('price')or{},['kind','amount','text']),
        'schedule':take(card.get('schedule')or{},['text']),
        'identity_keys':[s for s in card.get('identity_keys',[]) if isinstance(s,str)and re.fullmatch(r'(?:place|osm|event):[1-9]\d*',s)],
        'planning':{**take(planning,['environment','environment_note']),'suitability':{k:take(v,['value','note','basis','source_url','checked_at']) for k,v in (planning.get('suitability')or{}).items() if k in ('solo','couple','friends') and isinstance(v,dict)}},
        'provenance':{k:take(v,['verified','source_url','checked_at']) for k,v in (card.get('provenance')or{}).items() if k in ('address','schedule') and isinstance(v,dict)}}
    images=[]
    # Reviewed public access facts only; never collector/source metadata.
    transit=card.get('transit_access')
    if isinstance(transit,dict):
        result['card']['transit_access']={'destination':take(transit.get('destination')or{},['latitude','longitude','label','precision','source_url','checked_at']),
            'limitations':transit.get('limitations')or[],
            'stations':[take(s,['name','network','line','color','exit','latitude','longitude','origin_precision','walking_metres','walking_minutes','method','source_url','checked_at','coordinate_source_url','coordinate_checked_at','note'])for s in transit.get('stations',[])[:3]if isinstance(s,dict)]}
    for image in row.get('images')or[]:
        if not isinstance(image,dict):raise ValueError('Invalid public image')
        iid=image.get('id');url=image.get('url')
        if not isinstance(iid,str) or not re.fullmatch('[a-f0-9]{32}',iid) or url not in ('/media/'+iid,API+'/media/'+iid):raise ValueError('Only approved application media can be exported')
        if not all(isinstance(image.get(k),str)and image[k].strip() for k in ('license','rights_details','source_url')):raise ValueError('Photo attribution missing')
        images.append(take(image,IMAGE))
    result['images']=images
    return result

def read_catalogue(fetch=None,*,clock=time.monotonic,sleep=time.sleep):
    # One shared budget covers the Free service waking and all catalogue pages.
    # Immediate platform 503s must not exhaust the export after only 11 seconds.
    deadline=clock()+105
    def page(path):
        for attempt in range(6):
            remaining=deadline-clock()
            if remaining<=0:raise RuntimeError('Public catalogue request budget exhausted; retain old deployment')
            try:
                raw,headers=fetch(API+path)if fetch is not None else curl(API+path,min(80,remaining))
                return json.loads(raw),headers
            except RuntimeError as error:
                if attempt>=5 or not re.search(r'HTTP (?:502|503|504)|transport failed: (?:28|52|56)',str(error)):raise
                delay=(2,6,12,20,20)[attempt]
                if delay>=deadline-clock():raise
                sleep(delay)
    places,_=page('/places?cards=true&include_unknown_price=true')
    if not isinstance(places,list)or not places:raise ValueError('Incomplete place catalogue')
    events=[];offset=0;total=None
    while True:
        rows,headers=page('/events?cards=true&include_unknown_price=true&limit=100&offset='+str(offset))
        count=int(headers['x-total-count'])
        if not isinstance(rows,list) or total is not None and count!=total:raise ValueError('Catalogue changed during pagination; retain old deployment')
        total=count;events.extend(rows);offset+=len(rows)
        if offset==total:break
        if not rows or offset>total or offset>1000:raise ValueError('Incomplete event pages')
    osm=[];offset=0;total=None
    while True:
        data,_=page('/osm-places?cards=true&include_unknown_price=true&limit=100&offset='+str(offset))
        if not isinstance(data,dict)or not isinstance(data.get('items'),list):raise ValueError('Incomplete OSM page')
        if total is not None and total!=data['total']:raise ValueError('OSM catalogue changed during export')
        total=data['total'];osm.extend(data['items']);offset+=len(data['items'])
        if offset==total:break
        if not data['items'] or offset>total or offset>1000:raise ValueError('Incomplete OSM pages')
    for rows in (places,events,osm):
        if len({r['id'] for r in rows})!=len(rows):raise ValueError('Duplicate public IDs')
    return {'version':1,'api':API,'generated_at':datetime.now(timezone.utc).isoformat(),'events':list(map(public_card,events)),'places':list(map(public_card,places)),'osm':list(map(public_card,osm)),'media':{}}

def export(web,out):
    started=time.monotonic();catalogue=read_catalogue()
    if out.exists():raise ValueError('Use a new empty export directory')
    shutil.copytree(web,out);media=out/'catalogue-media';media.mkdir()
    ids=sorted({i['id'] for k in ('places','osm','events') for r in catalogue[k] for i in r['images']})
    if len(ids)>300:raise ValueError('Free static media cap exceeded')
    errors=[];size=0;deadline=time.monotonic()+240
    def download(pair):
        iid,pixels=pair
        if time.monotonic()+1>=deadline:raise ValueError('Export deadline; keep live media fallback')
        raw,h=curl(API+'/media/'+iid+'?size='+pixels,min(25,max(1,deadline-time.monotonic())))
        if 'public'not in h.get('cache-control',''):raise ValueError('Private cache policy: not mirrored to the static host')
        if h.get('content-type','').split(';')[0]!='image/jpeg' or not raw.startswith(b'\xff\xd8') or len(raw)>250000:raise ValueError('Invalid or oversized thumbnail')
        return iid,pixels,raw
    with concurrent.futures.ThreadPoolExecutor(max_workers=3)as pool:
        futures={pool.submit(download,(iid,pixels)):(iid,pixels) for iid in ids for pixels in ('320','640')}
        for future in concurrent.futures.as_completed(futures):
            iid,pixels=futures[future]
            try:
                iid,pixels,raw=future.result();size+=len(raw)
                if size>12*1024*1024:raise ValueError('Free thumbnail export exceeds 12 MiB')
                (media/(iid+'-'+pixels+'.jpg')).write_bytes(raw);catalogue['media'].setdefault(iid,[]).append(pixels)
            except Exception as error:errors.append({'image_id':iid,'size':pixels,'error_type':type(error).__name__,'reason':str(error)[:150]})
    if ids and not catalogue['media']:raise ValueError('No approved thumbnails exported; retain previous deployment')
    catalogue['generated_at']=datetime.now(timezone.utc).isoformat()
    raw=json.dumps(catalogue,ensure_ascii=False,separators=(',',':')).encode()
    if len(raw)>2*1024*1024:raise ValueError('Free public export exceeds 2 MiB')
    (out/'catalogue.json').write_bytes(raw)
    (out/'404.html').write_bytes((out/'index.html').read_bytes())
    (out/'.nojekyll').write_text('')
    report={'at':catalogue['generated_at'],'cards':{k:len(catalogue[k]) for k in ('events','places','osm')},'catalogue_bytes':len(raw),'thumbnail_files':sum(map(len,catalogue['media'].values())),'thumbnail_bytes':size,'thumbnail_errors':errors,'seconds':round(time.monotonic()-started,3)}
    (out/'catalogue-status.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print(json.dumps(report));return report

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--web',type=Path,required=True);parser.add_argument('--out',type=Path,required=True);a=parser.parse_args();export(a.web,a.out)
