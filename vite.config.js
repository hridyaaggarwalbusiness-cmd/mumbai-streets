import {readFileSync,readdirSync} from 'node:fs';
import {defineConfig} from 'vite';
// Preserve the original simulator's shared closure across the legacy systems.
// City modules use ordinary ESM imports and are independently testable.
const systems='core auto cockpit traffic people lighting world rain umbrellas weather hailers riders routes fare mood ledger shiftUI shift game'.split(' ');
const view='virtual:driver';
export default defineConfig({
  base:'./',
  plugins:[{
    name:'driver-closure',
    generateBundle(){this.emitFile({type:'asset',fileName:'CREDITS.txt',source:readFileSync('CREDITS.txt')})},
    resolveId(id){if(id===view)return '\0'+view},
    load(id){
      if(id!=='\0'+view)return;
      const sources=systems.map(name=>{
        const path='src/'+name+'.js';this.addWatchFile(process.cwd()+'/'+path);return readFileSync(path,'utf8');
      });
      const models=['architecture','shops'].flatMap(dir=>readdirSync('public/models/'+dir).filter(s=>s.endsWith('.glb')).map(s=>dir+'/'+s.slice(0,-4)));
      return 'export async function launch(THREE,RoundedBoxGeometry,IMG,BIN,el,fail,api){\nconst catalog='+JSON.stringify(models)+';\n'+sources.join('\n')+'\n}';
    }
  }],
  build:{chunkSizeWarningLimit:1100}
});
