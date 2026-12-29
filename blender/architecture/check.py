"""Validate all exported models via the project's exact browser GLTFLoader."""
import json,threading,shutil
from functools import partial
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[2]
meta=json.loads((base/'blender/architecture/manifest.json').read_text())
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=base)) as srv:
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as runner:
        browser=runner.chromium.launch(executable_path=shutil.which('chromium'),
                                      args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        page=browser.new_page()
        page.goto(f'http://127.0.0.1:{srv.server_port}/blender/architecture/')
        page.set_content('<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>')
        result=page.evaluate("""async meta=>{
          const T=await import("three");
          const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
          const loader=new GLTFLoader();
          let count=0, tris=0, calls=0;
          for(const [id,info] of Object.entries(meta)){
            const {scene}=await loader.loadAsync('/public/models/architecture/'+id+'.glb');
            const dim=new T.Box3().setFromObject(scene).getSize(new T.Vector3());
            const [w,d,h]=info.dimensions;
            if(dim.distanceTo(new T.Vector3(w,h,d))>.009)throw Error(id+' incorrect dimensions '+dim.toArray());
            let faces=0,maps=0,primitives=0;
            scene.traverse(o=>{
              if(!o.isMesh)return;
              primitives++;
              faces+=o.geometry.index.count/3;
              if(!o.material.vertexColors||!o.geometry.attributes.normal||!o.geometry.attributes.uv)throw Error(id+' missing attribute');
              if(o.material.map){maps++;o.material.map.image.close?.();o.material.map.dispose()}
              o.geometry.dispose();o.material.dispose()
            });
            if(faces!==info.tris||!maps||primitives!==info.draws)throw Error(id+' invalid GLB ');
            calls+=primitives; tris+=faces; count++;
          }
          return {three:T.REVISION,count,tris,calls}
        }""",meta)
        print(result)
        browser.close()
    srv.shutdown()
