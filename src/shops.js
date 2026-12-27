// Hand-painted fascia atlas, solid market fixtures, curved striped canvas.
let fascia,goodsPaint;
const marketPalette=[0xaa3021,0x205753,0xdf8c34,0x254774,0xecc861,0x8b2345,0x267b65,0x5a3226,0xe9ca96,0x698240,0xc45337];
function marketTile(p,m,i,x,y,z,w,h,cols,rows){
 let g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
 for(let k=0;k<4;k++)uv.setXY(k%4,(i%cols+.002+.996*uv.getX(k))/cols,1-((i/cols|0)+.006+.988*(1-uv.getY(k)))/rows)
 return mesh(p,g,m,x,y,z)
}
function goodsTexture(){
 if(goodsPaint)return goodsPaint;
 let r=rng(22748),map=tex(2048,2048,c=>{
 let pick=()=>'#'+marketPalette[Math.floor(r()*marketPalette.length)].toString(16);
 for(let i=0;i<16;i++){
 c.save();c.translate((i%4)*512,(i>>2)*512);c.beginPath();c.rect(0,0,512,512);c.clip();c.fillStyle='#1d120e';c.fillRect(0,0,512,512)
 let n=[5,4,5,6,6,4,5,4][i%8];
 for(let j=0;j<n;j++){
 let y=(j+1)*512/n-9;
 for(let x=0;x<504;){
 let w=15+r()*34,h=(.39+r()*.5)*512/n,kind=i%8;
 c.save();c.translate(x,y);c.rotate((r()-.5)*.1)
 let tone=pick();
 if(kind===0||kind===3){
 for(let a=0;a<18;a++){
 c.fillStyle=kind?['#f5bb53','#c36f30','#ffe1a9'][j%3]:['#ff8425','#f9c34f','#d2412b','#818e2e'][j%4];
 c.beginPath();c.arc(r()*w,-r()*h*.61,5+r()*4,0,6.29);c.fill();c.strokeStyle='#290d0624';c.stroke()}
 }else if(kind===2||kind===6){
 w=68+r()*24;for(let a=0;a<6;a++){
 c.fillStyle=pick();c.fillRect(r()*8,-(a+1)*14,w-9,13);
 c.fillStyle='#f9ca79';c.fillRect(14,-(a+1)*14,3,12);c.fillRect(19,-(a+1)*14,1,12)}
 }else if(kind===7){
 w=52+r()*33;
 for(let k=0;k<4;k++){let grad=c.createLinearGradient(0,0,w,0);['#362e27','#bfad92','#efe7cf','#463c34','#b09d89'].forEach((v,a)=>grad.addColorStop(a*.25,v));c.fillStyle=grad;c.fillRect(0,-13*k-22,w-4,21);c.fillStyle='#e6d7c3';c.fillRect(0,-13*k-22,w-3,2)}
 }else{
 c.fillStyle=tone;c.fillRect(0,-h,w-2,h)
 c.fillStyle='#ebc586';c.fillRect(2,-h*.7,w-5,h*.33)
 c.fillStyle=pick();c.fillRect(w*.23,-h*.62,w*.54,4)
 c.fillStyle='#ffe3bf8a';c.fillRect(2,-h+2,2,h-4);
 c.fillStyle='#160e0847';c.fillRect(w*.7,-h,w*.27,h)}
 c.restore();x+=w}
 c.fillStyle='#7b513b';c.fillRect(0,y,512,8);c.fillStyle='#d59b65';c.fillRect(0,y,512,2)
 let grad=c.createLinearGradient(0,y-512/n+10,0,y);grad.addColorStop(0,'#120d0ac0');grad.addColorStop(.6,'#22170b10');grad.addColorStop(1,'#22170b40');c.fillStyle=grad;c.fillRect(0,y-512/n+10,512,512/n-10)
 }
 c.restore()
 }});
 return goodsPaint=mat(0xfff1dd,.74,0,{map,emissiveMap:map,emissive:0x69472a});
}
function marketShade(p,i,w,y,z,length,drop){
 let base=marketPalette[(i*13)%10],alt=i%3?0xe9cf9b:base,n=w>3?22:12;
 for(let j=0;j<n;j++){
 let x=w*(j/n-.5),m=j%2?base:alt,sag=drop+.075*Math.sin(j*Math.PI/n),top=y-sag;
 let g=new T.PlaneGeometry(w/n,1,3,5),a=g.attributes.position;
 for(let k=0;k<a.count;k++){
 let u=.5-a.getY(k),d=Math.sin((k%4)*Math.PI/3),b=(.012+.024*u)*d;
 a.setXYZ(k,x+w/n/2+a.getX(k),y-sag*u-.057*Math.sin(u*Math.PI)-b,z+u*length)}
 g.computeVertexNormals();mesh(p,g,mat(m,.94,0,{side:T.DoubleSide}));
 let drape=.128+.027*Math.sin(j*5);
 box(p,m,x+w/(2*n),top-.018-drape/2,z+length,w/n+.001,drape,.013);
 }
 rod(p,0x544433,[-w/2,y-drop-.055,z+length-.025],[w/2,y-drop-.055,z+length-.025],.021);
}
function shop(p,i){
 i=(i%24+24)%24;
 if(!fascia)fascia=mat(0xffffff,.77,0,{map:img('boards')})
 let r=rng(i*11383+712),type=i%8,wall=[0xd3b694,0xbaa483,0x7b8b80,0xb98868,0xb99573][i%5],wood=[0x64402d,0x663522,0x54402b,0x325557][i%4],iron=0x3b3631,chrome=mat(0xb3a897,.43,.53),pick=()=>marketPalette[Math.floor(r()*11)];
 box(p,wall,0,.207,-1.36,6,.13,3.42);
 box(p,0x785443,0,3.50,-1.4,6,.3,3.2)
 box(p,0x413024,0,1.61,-2.73,5.96,2.8,.35);
 for(let side of [-1,1]){
 box(p,wall,side*2.88,1.84,-1.38,.23,3.5,3.12);
 box(p,wood,side*2.855,.63,.2,.262,.96,.14);
 box(p,iron,side*2.715,1.55,.155,.058,2.71,.096);
 if(type===0)continue;let t=marketTile(p,goodsTexture(),type+(side===1?8:0),side*2.67,1.46,-1.27,2.44,2.34,4,4);
 t.rotation.y=-side*Math.PI/2;
 }
 for(let j=0;j<3&&type!==0;j++){
 marketTile(p,goodsTexture(),type+(j%2?0:8),j*1.78-1.78,1.45,-2.53,1.78,2.38,4,4);
 box(p,wood,j*1.78-.9,1.46,-2.46,.048,2.4,.18)}
 let offset=(i%4)*.042;box(p,wood,0,3.145-offset,.15,5.94,1.01,.34);
 marketTile(p,fascia,i,0,3.145-offset,.325,5.83,.965,3,8);
 let bulb=mat(0xffdfad,.45,0,{emissive:0xffc687,emissiveIntensity:1.6});
 box(p,bulb,-.59,2.542,-.81,2.35,.048,.061);
 let a=i%2?1:-1;
 if(i%7===6){
 for(let j=0;j<20;j++)box(p,j%2?0x6f7775:0x5d605b,-a*1.15,2.59-j*.109,.102,3.05,.11,.132+j%2*.012);
 }
 let x= i%7===6?a*1.73:-a*.49,w=i%7===6?1.29:3.44+r()*.81;
 box(p,wood,x,.69,-.177,w,.84,.721);
 box(p,type===7?chrome:0xa98159,x,1.125,-.177,w+.084,.064,.804);
 marketTile(p,goodsTexture(),type,x,.71,.192,w-.13,.686,4,4)
 if(type===0){
 for(let j=0;j<3;j++){
  for(let k=0;k<4;k++){
 let tone=[0xfdaf21,0xcd3920,0x9e395a,0xf1dfad,0xae6915][(k+j*2)%5];
 for(let n=0;n<5;n++){
 let u=j*1.8-2.52+n*.35,vy=.82+k*.52;
 cyl(p,0x564334,u,vy,-2.34,.142,.196,8);
 for(let r1=0;r1<5;r1++)mesh(p,geom('petal',()=>new T.IcosahedronGeometry(.093,0)),r1? tone:0x3e6216,u+.117*Math.cos(r1*2.4),vy+.144+r()*.133,-2.34+.104*Math.sin(r1*2.4))
 }}
  box(p,wood,j*1.8-.92,1.5,-2.39,.068,2.44,.19);
 }
 for(let k=0;k<4;k++)box(p,0x523126,0,.71+k*.51,-2.33,5.43,.07,.32)
 const flo=geom('bud',()=>new T.IcosahedronGeometry(1,0));
 const flowers=[0xf27518,0xffc20e,0xbf1d26,0xf9eacb,0xcd4770];
 box(p,0x3b2b25,x,.715,.21,w,.73,.055);
 for(let j=0;j<11;j++){
 let xx=x+(j-5)*.326;
 let col=[0x6a613a,0x9e4d29,0x6d8274,0xb6955e][(j+i)%4],size=.108+r()*.05;
 cyl(p,col,xx,1.283,-.1,size,.28,13);
 cyl(p,0x4a4130,xx,1.41,-.1,size+.008,.027,13);
 for(let b=0;b<14;b++){
 let a=b*2.4,rad=.044*Math.sqrt(b),y=1.63-.17*Math.pow(b/14,2)+r()*.055;
 let dx=xx+Math.cos(a)*rad,dz=-.1+Math.sin(a)*rad;
 if(b%3===0)rod(p,0x3d6527,[xx,1.39,-.1],[dx,y,dz],.021,4);
 mesh(p,flo,flowers[j%5],dx,y+.046*r(),dz).scale.setScalar(.044+r()*.025);mesh(p,flo,flowers[j%5],dx+.036,y+.032*r(),dz+.025).scale.setScalar(.042);mesh(p,flo,0x355124,dx,1.493,dz).scale.set(.047,.135,.048)
 }}
 for(let l=0;l<6;l++){
 let u=-2.38+l*.89;
 for(let k=0;k<21;k++){
 let t=k/20;mesh(p,flo,flowers[k%7===0?2:l%2],u+t*.80,2.57-(.3+.25*(l%2))*Math.sin(PI*t),.18).scale.set(.061,.069,.058)
 }}
 }else if(type===2||type===6){
 for(let j=0;j<11;j++){
 let h=.96+.52*r(),z=.1+r()*.12,xx=x-w*.465+w*.093*j;
 box(p,pick(),xx,2.53-h/2,z,w*.096,h,.053);
 box(p,0xdeae55,xx,2.58-h,z+.029,w*.095,.043,.012)}
 }else if(type===1||type===7){
 for(let j=0;j<w/.39;j++){
 let xx=x-w*.44+j*.37,h=.22+r()*.34;
 cyl(p,chrome,xx,1.15+h/2,-.09,.144,h);
 cyl(p,iron,xx,1.16+h,-.09,.15,.02)
 cyl(p,wood,xx,1.19+h,-.09,.026,.046)}
 }else {
 for(let j=0;j<w/.25;j++){
 let xx=x-w*.46+j*.24,h=.21+r()*.29;
 box(p,pick(),xx,1.15+h/2,-.093,.21,h,.197);
 box(p,0xdeb678,xx,1.15+h*.59,.008,.174,h*.27,.006)}
 }
 if(i%5!==4){
 let len=.75+1.39*r();
 marketShade(p,i,5.69,2.72,.34,len,.37);
 for(let s of [-1,1])rod(p,iron,[s*2.66,2.02,.29],[s*2.66,2.306,len+.34],.016)
 }else{
 box(p,chrome,0,2.659,.42,5.93,.054,.66);
 for(let j=0;j<14;j++)box(p,pick(),j*.378-2.36,2.527,.62,.146,.21,.04).rotation.z=.16*Math.sin(j)
 }
}
let itemShape;
function stall(p,i){
 i=Math.abs(i|0);
 let r=rng(337*i+6612),iron=0x48392e,tyre=0x211e1c,wood=[0x6d4029,0x754938,0x5d3926,0x85613a][i%4],rim=[0x286861,0x763b24,0x9d341d,0x274458,0x8a582d][i%5],v=i%6;
 let h=.793+.061*r();
 for(let s of [-1,1]){
 let x=.651*s;
 rod(p,iron,[x,.301,-.492],[x,.301,.492],.026)
 box(p,wood,x,(h+.31)/2,0,.086,h-.32,.139)
 for(let j of [-1,1]){
 let z=.421*j
 let wheel=mesh(p,geom('cartTyre',()=>new T.TorusGeometry(.286,.016,5,22)),tyre,x,.303,z);
 mesh(p,geom('cartRim',()=>new T.TorusGeometry(.267,.008,4,18)),0x908678,x,.303,z);
 rod(p,iron,[x,.303,z-.052],[x,.303,z+.052],.038)
 for(let k=0;k<7;k++){
 let a=(k+.131*i)*Math.PI/7,dx=Math.cos(a)*.266,dy=Math.sin(a)*.266;
 rod(p,0x867f73,[x-dx,.303-dy,z],[x+dx,.303+dy,z],.0033,3)}
 }}
 box(p,wood,0,h-.123,0,1.825,.15,.624)
 box(p,rim,0,h-.04,0,2.14,.08,1.07)
 for(let j=0;j<8;j++)box(p,j%3===0?0xb17e4e:0xad7245,0,h+.014,(j-3.5)*.126,2.11,.029,.12);
 if(!itemShape){itemShape=new T.IcosahedronGeometry(1,0);itemShape.setAttribute("normal",itemShape.attributes.position.clone())}
 let pal=[[0xc93215,0xe54a20,0xce3917,0x8e2a16],[0xe1981e,0xf3b733,0xcb6f0b,0xffc34b],[0x638633,0x7b9f32,0x95a446,0xb0b448],[0xb0744a,0xdeab73,0xb68044,0xc18e52],[0x743854,0x942134,0x821529,0xc44a51],[0x6d822a,0x30491d,0x325522,0x537920]]
 for(let j=0;j<3;j++){
 let x=(j-1)*.674,t=(j+v)%6;
 let tray=group(p,x,h+.034,0);tray.rotation.y=(r()-.5)*.069;
 for(let s of [-1,1]){
 box(tray,wood,s*.31,.068,0,.022,.135,.922);
 for(let k=0;k<2;k++)box(tray,k?0xaf7842:wood,0,k*.064+.03,s*.46,.647,.05,.021)}
 if(v===5){
 let tone=[0xffce33,0xe34825,0xefe5ad][j]
 for(let q=0;q<4;q++){
 let xx=(q%2-.5)*.303,zz=((q>>1)-.5)*.412;
 cyl(tray,0x53664b,xx,.117,zz,.108,.232,7);
 for(let k=0;k<6;k++){
 let a=6.283*k/6,dx=Math.cos(a)*.106,dz=Math.sin(a)*.106,y=.391+r()*.205;
 rod(tray,0x507135,[xx,.144,zz],[xx+dx,y,zz+dz],.009,3);
 mesh(tray,itemShape,tone,xx+dx,y,zz+dz).scale.set(.068,.068,.068)}
 }
 }else{
 let n=t===5?3:5;
 for(let q=0;q<(n===3?15:43);q++){
 let pile=q>=n*(n+2),cols=n-(pile?2:0),l=pile?q-n*(n+2):q;
 let xx=(l%cols-(cols-1)*.5)*.59/n,zz=(Math.floor(l/cols)-(cols+1)*.5)*.88/(n+2)
 let size=(.292+r()*.063)/n,y=(pile?.173:.089)+.051*r()+(n===3?.027:0)
 let fruit=mesh(tray,itemShape,pal[t][Math.floor(r()*4)],xx+(r()-.5)*.021,y,zz+(r()-.5)*.028);
 fruit.scale.set(size,size*(t===2?1.4:1),size*(t===5?1.3:1));fruit.rotation.set(r(),r(),r())
 }}
 }
 if(i%4===0||v===5){
 for(let j of [-1,1]){rod(p,wood,[j*.991,h,-.447],[j*.991,2.261,-.447],.021);rod(p,iron,[j*.991,1.65,-.45],[j*.991,2.037,.487],.011)}
 marketShade(p,i+2,2.16,2.24,-.568,1.146,.178)
 }else if(i%4===1){
 rod(p,iron,[.398,h,-.51],[.398,2.365,-.51],.017)
 for(let k=0;k<10;k++){
 let g=new T.ConeGeometry(1.041,.39,3,1,true,k*Math.PI/5,Math.PI/5)
 let m=mat(k%2===0?rim:0xe6ba82,.9,0,{side:T.DoubleSide});mesh(p,g,m,.398,2.184,-.51)}
 }
}
