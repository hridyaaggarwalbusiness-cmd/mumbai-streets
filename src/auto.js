function auto(p,root){
 const PI=Math.PI, vinyl=mat(0x202128,.64), seam=mat(0x373639,.65), paint=mat(0x1b2023,.29,.31), yellow=mat(0xed9715,.42,.19),rubber=mat(0x151618,.89),black=mat(0x0c0e12,.66),chrome=mat(0xced0ca,.29,.74),gun=mat(0x656568,.34,.56), ivory=mat(0xeee3c1,.36),red=mat(0xb2110b,.23,.14,{emissive:0x380400}),orange=mat(0xf37813,.25,.1),glass=mat(0x728e96,.12,.43,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide})
 // Shell from bent sheet profiles, rolled corners and soft crowns.
 function skin(g,m,rows,mode='full'){
 let v=[],idx=[],uv=[],n;
 rows.forEach(([y,w,z,a,r],i)=>{
 let row=[];
 if(mode!='middle'){
 row.push([-w,a]);for(let j=0;j<=10;j++){let b=j*PI/20;row.push([-w+r*(1-Math.cos(b)),z-r*(1-Math.sin(b))])}}
 else row.push([-w+r,z]);
 let split=row.length;
 if(mode!='middle'){for(let j=10;j>=0;j--){let b=j*PI/20;row.push([w-r*(1-Math.cos(b)),z-r*(1-Math.sin(b))])}row.push([w,a])}
 else row.push([w-r,z]);
 n=row.length;
 row.forEach(([x,s],j)=>{v.push(x,y,s);uv.push((x+(s-z)*Math.sign(-x))*.8+.5,y*1.1);let q=i*n+j;
 if(i&&j&&!(mode=='sides'&&j==split))idx.push(q-n-1,q-n,q,q-n-1,q,q-1)})
 })
 let G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(v,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(idx);G.computeVertexNormals();mesh(g,G,m)}
 function pipe(g,m,r,...pts){let path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));mesh(g,new T.TubeGeometry(path,Math.max(10,pts.length*4),r,7,false),m)}
 let double=m=>{let n=m.clone();n.side=T.DoubleSide;return n}
 let tar=double(vinyl),dy=double(yellow),dp=double(paint);
 let folds=tex(512,512,c=>{
 let r=rng(2587),data=c.createImageData(512,512)
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 let X=i*2*PI/512,Y=j*2*PI/512,k=(i+j*512)*4
 let v=207+11*Math.sin(X*6+Math.sin(Y*4)+Y*3)*Math.sin(Y*2-X*2)+9*(r()-.5)+7*Math.sin(X*3+Math.sin(Y*2+X*2)-Y*4)+4*Math.sin(X*12+Y*3+Math.cos(X*8-Y*2))
 data.data[k]=data.data[k+1]=data.data[k+2]=v;data.data[k+3]=255
 }
 c.putImageData(data,0,0)
 })
 folds.wrapS=folds.wrapT=T.RepeatWrapping
 tar.bumpMap=folds;tar.bumpScale=.016;tar.map=folds;tar.color.setHex(0x292a2e);tar.roughness=.57
 
 box(p,black,0,.254,.08,1.07,.142,1.86)
 round(p,paint,0,.335,.086,1.196,.127,1.938,.044)
 skin(p,dp,[[.315,.584,1.263,.21,.151],[.355,.631,1.301,.18,.162],[.52,.644,1.32,.16,.174],[.796,.645,1.322,.16,.175],[.855,.635,1.30,.16,.17]])
 skin(p,dy,[[.775,.647,1.324,.157,.175],[.844,.641,1.31,.157,.17],[.884,.62,1.286,.16,.17]])
 skin(p,dp,[[.845,.643,1.311,.154,.17],[.859,.64,1.307,.154,.17]])
 round(p,vinyl,0,.578,.79,1.20,.369,.839,.08)
 round(p,black,0,.776,.737,1.191,.142,.59,.067)
 round(p,vinyl,0,1.004,1.06,1.139,.455,.135,.064).rotation.x=.19
 for(let x of [-.28,.28])round(p,seam,x,.84,.708,.504,.015,.451,.008)
 skin(p,tar,[[.866,.625,1.288,.17,.17],[.98,.636,1.304,.17,.175],[1.213,.634,1.3,.17,.174],[1.264,.633,1.297,.17,.173]])
 skin(p,tar,[[1.264,.633,1.297,.17,.173],[1.579,.613,1.25,.18,.153]],'sides')
 skin(p,tar,[[1.579,.613,1.25,.18,.153],[1.695,.593,1.216,.2,.162],[1.75,.57,1.18,.22,.171]])
 // Rubber gasket with rounded rectangular translucent rear window
 let win=group(p,0,1.4215,1.2737);win.rotation.x=-.148
 function outline(w,h,r,reverse=false){
 let s=new T.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s}
 function frame(m,w,h,r,z){let s=z>0?outline(.74,.278,.081):outline(.93,.326,.001);s.holes.push(outline(w,h,r));mesh(win,new T.ShapeGeometry(s,7),m,0,0,z)}
 frame(tar,.706,.259,.065,0);frame(double(seam),.708,.259,.066,.002);frame(double(black),.678,.23,.054,-.001)
 mesh(win,new T.ShapeGeometry(outline(.682,.234,.054),7),glass,0,0,-.003)
 // Soft top
 skin(p,tar,[[1.643,.638,1.22,-.902,.212],[1.671,.664,1.24,-.919,.224],[1.714,.664,1.238,-.912,.222],[1.771,.62,1.195,-.888,.218],[1.82,.528,1.109,-.828,.19],[1.845,.401,1.025,-.759,.14],[1.855,.19,.94,-.681,.09]])
 round(p,vinyl,0,1.759,.137,1.167,.162,1.925,.08)
 box(p,vinyl,0,1.848,.127,.38,.014,1.626)
 let nose=group(p);nose.rotation.y=PI;
 skin(nose,dp,[[1.598,.592,.94,.55,.149],[1.64,.648,.969,.55,.184],[1.687,.653,.954,.55,.19],[1.737,.639,.929,.55,.183],[1.78,.59,.899,.55,.163],[1.82,.526,.835,.55,.126],[1.847,.402,.771,.55,.116],[1.854,.19,.684,.55,.064]])
 skin(nose,dy,[[1.59,.592,.94,.683,.149],[1.625,.642,.972,.682,.184],[1.674,.652,.961,.681,.19]])
 skin(nose,dp,[[.337,.522,1.036,.53,.232],[.427,.567,1.104,.52,.253],[.618,.603,1.16,.55,.283],[.775,.612,1.188,.6,.278],[.883,.606,1.194,.635,.245]])
 skin(nose,dy,[[.833,.614,1.196,.622,.251],[.883,.619,1.212,.622,.25],[.989,.612,1.207,.638,.233],[1.028,.598,1.183,.661,.213]])
 skin(nose,double(black),[[1.023,.602,1.19,.658,.216],[1.049,.597,1.178,.67,.21]])
 skin(nose,glass,[[1.046,.595,1.174,.743,.21],[1.152,.594,1.15,.737,.204],[1.447,.583,1.025,.715,.187],[1.61,.574,.924,.7,.166]])
 skin(nose,double(black),[[1.57,.577,.958,.707,.173],[1.609,.586,.93,.697,.169]])
 round(p,black,0,.912,-.893,1.079,.236,.41,.094)
 rod(nose,black,[.09,1.049,1.189],[-.137,1.274,1.115],.009)
 rod(nose,black,[-.316,1.19,1.148],[.034,1.357,1.078],.011)
 round(nose,chrome,0,.715,1.187,.266,.22,.065,.032)
 ball(nose,ivory,0,.716,1.215,.117,.093,.041)
 round(nose,black,0,.605,1.023,.223,.12,.513,.054)
 round(nose,paint,0,.51,1.047,.203,.158,.568,.076)
 round(nose,black,0,.933,1.218,.376,.096,.021,.009)
 plane(nose,txt('MH 02 FN 7621','#ffb71a','#141315',512,128,'bold 77px Arial'),0,.933,1.23,.362,.084)
 for(let s of [-1,1]){
 let a=(x,y,z)=>[x*s,y,z]
 pipe(p,yellow,.029,a(.605,.997,-.672),a(.589,1.13,-.674),a(.567,1.58,-.693),a(.559,1.678,-.71))
 pipe(p,chrome,.016,a(.59,.38,.16),a(.627,.88,.158),a(.63,1.54,.166),a(.604,1.671,.188))
 pipe(p,seam,.009,a(.639,1.642,-.653),a(.65,1.648,.133),a(.644,1.658,.978),a(.579,1.66,1.165),a(.423,1.66,1.239),a(0,1.66,1.24))
 pipe(p,black,.012,a(.643,.87,.177),a(.65,.87,1.073),a(.606,.87,1.232),a(.455,.87,1.299),a(0,.87,1.299))
 rod(p,chrome,a(.59,.949,-.749),a(.751,1.24,-.842),.012)
 let mir=group(p,...a(.754,1.30,-.842));mir.rotation.y=-s*.35
 round(mir,black,0,0,0,.165,.21,.055,.027);round(mir,gun,0,0,.024,.146,.192,.02,.009)
 round(nose,chrome,...a(.456,.772,1.148),.122,.075,.065,.027).rotation.y=s*.57
 ball(nose,orange,...a(.47,.772,1.173),.056,.033,.031)
 box(p,chrome,...a(.554,.229,-.128),.214,.045,.619)
 box(p,rubber,...a(.577,.253,-.128),.174,.014,.61)
 rod(p,chrome,a(.612,.333,.21),a(.613,.333,-.563),.012)
 }
 // Rounded tyre cross-sections with rolled rim, hub nuts, cooling holes and tread
 function wheel(x,z){
 let p=group(root,x,.23,z);wheels.push(p);let parts=group(p,-x,-.23,-z);
 let geo=new T.LatheGeometry([[.119,-.043],[.154,-.059],[.201,-.058],[.222,-.048],[.23,-.026],[.23,.026],[.222,.048],[.201,.058],[.154,.059],[.119,.043]].map(x=>new T.Vector2(...x)),40)
 mesh(parts,geo,rubber,x,.23,z).rotation.z=PI/2
 let sign=x>=0?1:-1
 function axle(m,r,l,dx,y=.23,zz=z,n=32){cyl(parts,m,x+dx*sign,y,zz,r,l,n).rotation.z=PI/2}
 axle(gun,.13,.102,0);axle(black,.109,.017,.051);axle(chrome,.091,.018,.062)
 axle(gun,.043,.026,.077);axle(paint,.03,.026,.089)
 for(let i=0;i<8;i++){
 let th=i*PI/4
 axle(black,.013,.005,.072,.23+.074*Math.sin(th),z+.074*Math.cos(th),8)
 if(i%2)axle(chrome,.009,.019,.078,.23+.052*Math.sin(th),z+.052*Math.cos(th),6)}
 for(let j=0;j<2;j++){let r=j?.166:.124
 mesh(parts,new T.TorusGeometry(r,j?.0025:.007,5,36),j?black:chrome,x+sign*(j?.059:.052),.23,z).rotation.y=PI/2}
 for(let j=-1;j<=1;j++)mesh(parts,new T.TorusGeometry(.229,.0026,4,40),black,x+j*.022,.23,z).rotation.y=PI/2
 bake(parts)
 }
 wheel(0,-1.029)
 for(let s of [-1,1]){
 wheel(.606*s,.929)
 let a=(x,y,z)=>[x*s,y,z]
 rod(p,chrome,a(.097,.232,-1.025),a(.095,.515,-.947),.023)
 rod(p,gun,a(.097,.322,-1.005),a(.1,.545,-.937),.029)
 // Arch shrouds and broad rear mudflaps
 let arch=new T.CylinderGeometry(.273,.273,.151,32,1,true,-3.07,3.0)
 mesh(p,arch,dp,...a(.618,.232,.929)).rotation.z=-PI/2
 let pts=[];for(let i=0;i<=16;i++){let b=i*PI/16;pts.push(a(.687,.229+.268*Math.sin(b),.929+.268*Math.cos(b)))}
 pipe(p,paint,.024,...pts)
 pipe(p,chrome,.006,...pts.map(([x,y,z])=>[x+.024*s,y,z]))
 box(p,rubber,...a(.597,.188,1.196),.164,.241,.026)
 box(p,gun,...a(.597,.103,1.212),.147,.014,.008)
 let lamp=group(p,...a(.492,.606,1.32));lamp.rotation.y=s*.17
 round(lamp,black,0,0,0,.131,.28,.076,.03)
 round(lamp,chrome,0,0,.028,.119,.264,.036,.014)
 for(let [j,c] of [[1,orange],[0,red],[-1,ivory]]){
 let h=j==0?.112:j==1?.066:.044,y=j==0?-.011:j==1?.084:-.094
 round(lamp,c,0,y,.045,.104,h,.048,.021)
 for(let i=1;i<=4;i++)box(lamp,c,0,y+h*(i/5-.5),.069,.069,.005,.002)
 }
 box(p,red,...a(.328,.739,1.325),.144,.022,.006)
 box(p,chrome,...a(.336,.427,1.324),.052,.025,.018)
 pipe(p,chrome,.019,a(.615,.326,1.138),a(.56,.326,1.309),a(.42,.326,1.358),a(0,.326,1.358))
 box(p,black,...a(.334,.333,1.357),.056,.086,.049)
 for(let i=0;i<6;i++){
 let y=.716-.038*i
 box(p,black,...a(.246,y,1.323),.177,.024,.012)
 box(p,seam,...a(.246,y+.008,1.33),.177,.006,.017).rotation.x=.3
 }
 pipe(p,black,.009,a(.634,.894,.191),a(.639,1.205,.191),a(.616,1.563,.196),a(.579,1.709,.209))
 pipe(p,black,.007,a(.635,.937,1.003),a(.641,1.198,1.002),a(.621,1.527,1.005),a(.593,1.67,.999))
 rod(p,chrome,a(.592,.439,.17),a(.592,.768,.17),.022)
 pipe(p,chrome,.014,a(.594,.765,.17),a(.601,.784,.136),a(.604,.782,-.045),a(.602,.735,-.109),a(.597,.573,-.105))
 box(p,paint,...a(.597,.519,.022),.034,.286,.246)
 box(p,yellow,...a(.615,.654,.023),.006,.016,.231)
 rod(p,chrome,a(.55,.263,.015),a(.463,.336,.015),.017)
 rod(p,chrome,a(.55,.263,-.363),a(.463,.336,-.363),.017)
 for(let z of [.232,.43,.628,.826,1.024]){
 box(p,black,...a(.644,.908,z),.014,.093,.024)
 cyl(p,chrome,...a(.655,.889,z),.008,.009,8).rotation.z=PI/2
 }
 }
 // Cab interior chrome grab rail
 pipe(p,chrome,.012,[-.578,.773,.152],[-.58,1.073,.152],[-.521,1.105,.152],[.521,1.105,.152],[.58,1.073,.152],[.578,.773,.152])
 for(let j=0;j<4;j++)box(p,vinyl,(j-1.5)*.09,.946,.15,.046,.221,.018)
 // Painted panels, double line pinstriping and Indian floral ornaments
 let label=tex(1024,256,c=>{
 c.fillStyle='#1d1e22';c.fillRect(0,0,1024,256)
 c.lineWidth=4
 for(let i=0;i<2;i++){c.strokeStyle=i?'#f0b740':'#de4e26';c.strokeRect(11+i*10,11+i*10,1002-i*20,234-i*20)}
 for(let x of [113,911]){
 c.save();c.translate(x,128)
 for(let i=0;i<12;i++){
 c.rotate(PI/6);c.fillStyle=i%2?'#fbab30':'#ee5026'
 c.beginPath();c.ellipse(0,42,11,26,0,0,2*PI);c.fill()
 }
 c.fillStyle='#ffe592';c.beginPath();c.arc(0,0,16,0,2*PI);c.fill();c.restore()
 }
 c.fillStyle='#ffda79';c.textAlign='center';c.font='bold 112px "Noto Sans Devanagari",Arial';c.fillText('फिर मिलेंगे',512,161,595)
 c.fillStyle='#fa7330';c.font='bold 23px Arial';c.fillText('M  U  M  B  A  I    •    0  2',512,212)
 let rand=rng(708);for(let i=0;i<4500;i++){c.fillStyle='rgba(12,8,4,0.13)';c.fillRect(rand()*1024,rand()*256,rand()*4,rand()*3)}
 })
 plane(p,new T.MeshStandardMaterial({map:label,roughness:.71}),0,1.089,1.307,.856,.214)
 round(p,black,0,.561,1.333,.285,.206,.031,.013)
 let reg=tex(512,320,c=>{c.fillStyle='#ffb724';c.fillRect(0,0,512,320);c.fillStyle=c.strokeStyle='#141315';c.lineWidth=7;c.strokeRect(9,9,494,302);c.textAlign='center';c.font='bold 126px Arial';c.fillText('MH 02',256,135);c.fillText('FN 7621',256,276,458)})
 plane(p,new T.MeshStandardMaterial({map:reg,roughness:.45}),0,.561,1.35,.262,.175)
 box(p,chrome,0,.679,1.348,.109,.032,.049)
 for(let s of [-1,1]){
 for(let i=0;i<2;i++)box(p,i?orange:yellow,s*.646,.753-i*.021,.634,.005,.008,.944)
 plane(p,new T.MeshStandardMaterial({map:reg,roughness:.45}),s*.648,.611,.364,.241,.149).rotation.y=s*PI/2
 }
 // Seat and manual controls
 box(p,paint,0,.488,-.109,.67,.22,.382)
 round(p,vinyl,0,.624,-.135,.659,.121,.455,.06)
 round(p,black,0,.878,.10,.629,.469,.109,.048).rotation.x=.101
 rod(p,gun,[0,.428,-.845],[0,.99,-.72],.038)
 rod(p,chrome,[-.339,1.014,-.61],[0,.99,-.72],.015)
 rod(p,chrome,[.339,1.014,-.61],[0,.99,-.72],.015)
 round(p,paint,0,.99,-.728,.243,.136,.156,.059)
 for(let k of [-1,1])rod(p,rubber,[k*.22,1.017,-.628],[k*.349,1.017,-.58],.02);
 if(!rocketModels)loadRocketModels();
 const buf=new DataView(BIN.seated.buffer),cnt=buf.getUint16(0,true),ids=buf.getUint16(2,true),geo=new T.BufferGeometry(),ps=[],uv=[],nm=[],ix=[];
 for(let i=0;i<cnt;i++){
  let j=i*13+4;
  ps.push(-buf.getInt16(j,true)*.000092,buf.getInt16(j+2,true)*.000092-.075,-buf.getInt16(j+4,true)*.000092-.143);
  uv.push(buf.getUint16(j+6,true)/65536,1-buf.getUint16(j+8,true)/65536);
  nm.push(-buf.getInt8(j+10)/127,buf.getInt8(j+11)/127,-buf.getInt8(j+12)/127)
 }
 for(let i=0;i<ids;i++)ix.push(buf.getUint16(4+13*cnt+i*2,true));
 geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
 auto.driver=geo;let shirt=rocketSkin.clone();shirt.color.setHex(0xb1a6a1);mesh(p,geo,shirt)
}
