"""Inspect the actual exported shops in Three.js under headless Chromium."""
from pathlib import Path
import threading, sys, json, base64, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT.parent/'evidence/shops'
OUT.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
NAMES='chai tailor medical mechanic restaurant vegetable florist sweets bookshop bakery jeweller sarees barber bicycle hardware electronics spices footwear fish toys pottery optician music gifts juice luggage laundry clock furniture lighting'.split()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':900,'height':520})
 p.on('pageerror',lambda e:print(e,flush=True))
 p.route('**/shop-check',lambda route:route.fulfill(content_type='text/html',body="""<body style="margin:0"><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type=module>
 import * as T from "three";
 import {GLTFLoader} from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
 const r=new T.WebGLRenderer({antialias:true}), c=new T.PerspectiveCamera(42,900/520,.06,100);
 r.setSize(900,520); r.shadowMap.enabled=true; r.outputColorSpace=T.SRGBColorSpace;
 document.body.append(r.domElement);
 const l=new GLTFLoader();
 const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1536;
 const ctx=atlas.getContext('2d');
 window.exportAtlas=()=>atlas.toDataURL('image/jpeg',.89);
 window.load=async ([id,index])=>{
 let g=await l.loadAsync('/public/models/shops/'+id+'.glb'), s=new T.Scene(), mats=[];
 s.background=new T.Color(0xbbc5c8);
 s.add(g.scene);
 const sun=new T.DirectionalLight(0xffeed2,1.6);
 sun.position.set(4,5,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 s.add(sun,new T.HemisphereLight(0xfffbf7,0xdeba8b,1.55));
 let bulb=new T.PointLight(0xffd394,1.7,4);bulb.position.set(0,2.43,-1.23);s.add(bulb);
 const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:0xa59683}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;s.add(floor);
 g.scene.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;
 const m=o.material; mats.push([m.name,m.roughness,m.metalness,m.map?.image?.width,!!o.geometry.attributes.color,!!o.geometry.attributes.uv,m.emissiveIntensity]);});
 const size=new T.Box3().setFromObject(g.scene).getSize(new T.Vector3()).toArray();
 let images=[];
 for(let i of [1,-1]){
 c.position.set(2.7*i,1.87,i===1?5.1:4.25);c.lookAt(0,1.41,-.44);r.render(s,c);images.push(r.domElement.toDataURL('image/jpeg',.95));}
 const render={...r.info.render};
 const front=new T.OrthographicCamera(-2.79,2.79,1.575,-1.575,.015,30);
 front.position.set(0,1.575,6);front.lookAt(0,1.575,0);
 r.render(s,front);
 const x=Math.round(index%5*2048/5),w=Math.round((index%5+1)*2048/5)-x;
 ctx.drawImage(r.domElement,x,Math.floor(index/5)*256,w,256);
 
 s.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});sun.shadow.dispose();
 return {mats,size,render,images};
 }
 </script>"""))
 p.goto(f'http://127.0.0.1:{server.server_port}/shop-check')
 p.wait_for_function('!!window.load')
 for name in sys.argv[1:] or NAMES:
  result=p.evaluate('id=>window.load(id)',[name,NAMES.index(name)])
  for j,data in enumerate(result.pop('images')):(OUT/f'{name}-web-{j}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
  print(name,result,flush=True)
  assert 5.59<=result['size'][0]<=5.65 and abs(result['size'][1]-3.15)<.03
  assert all(m[4] and m[5] for m in result['mats']) and any(m[3] for m in result['mats'])
  (OUT/f'{name}.json').write_text(json.dumps(result,indent=2))
 if len(sys.argv)==1:
  (ROOT/'public/models/shops/fronts.jpg').write_bytes(base64.b64decode(p.evaluate('exportAtlas()').split(',')[1]))
 b.close()
server.shutdown()
