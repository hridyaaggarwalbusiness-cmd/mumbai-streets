"""Run against a production build served locally. Arguments: port, JSON path, [resident limit]."""
import json, statistics, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser

with sync_playwright() as engine:
    b=browser(engine)
    p=b.new_page(viewport={'width':480,'height':270})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    p.goto('http://127.0.0.1:'+sys.argv[1]+'/?residents='+(sys.argv[3] if len(sys.argv)>3 else '100')+'#still')
    p.wait_for_function('window.G||window.failed',timeout=120000)
    report={'browser':b.version,'errors':errors,'views':{}}
    report['renderer']=p.evaluate("""async()=>{
      G.setQuality(0);G.enterSite(1120,690);await G.ready()
      const gl=G.renderer.getContext(), pixel=new Uint8Array(4)
      window.measure=()=>{
        const start=performance.now()
        for(let i=0;i<4;i++)G.update(1/45)
        G.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        if(gl.isContextLost()||gl.getError())throw Error('GPU error')
        let {calls,triangles,heap,textures,geometries}=G.stats
        return {ms:performance.now()-start,calls,triangles,heap,textures,geometries}
      }
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }""")
    for name,pose in [('court',[1010,705,1.57]),('shop',[332,1510,1.57])]:
        p.evaluate("""async a=>{G.walkAt(...a);G.update(1/45);G.draw();await G.ready();await G.loadLife?.();G.update(1/45);await G.life?.ready()}""",pose)
        p.wait_for_timeout(900)
        for _ in range(4): p.evaluate('measure()')
        rows=[p.evaluate('measure()') for _ in range(18)]
        mean=statistics.mean(r['ms'] for r in rows)
        report['views'][name]=dict(rows=rows,mean=mean,fps=1000/mean)
        print(name,mean,report['renderer'],errors,flush=True)
        Path(sys.argv[2]).write_text(json.dumps(report,indent=2))
    b.close()
    assert not errors,errors
