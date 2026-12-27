function cockpit(p,reflection){
 const fix=group(p),rnd=rng(18112),ink=mat(0x0d1011,.72),rub=mat(0x191819,.83),chrome=mat(0xbfb9aa,.26,.73),steel=mat(0x595858,.38,.68),rim=mat(0x2f3131,.41,.24),paint=mat(0xe8a016,.36,.16),char=mat(0x292829,.52),wine=mat(0x793528,.55),sand=mat(0xf4cb80,.49);
 function pipe(f,m,pts,r){return mesh(f,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new V(...q))),pts.length*4,r,9,false),m)}
 function screw(f,x,y,z,r=.005){
   cyl(f,steel,x,y,z,r,.004,12).rotation.x=Math.PI/2;
   box(f,ink,x,y,z+.002,r*1.45,r*.28,.0008).rotation.z=rnd()*3.14
 }
 const grain=tex(256,256,c=>{let d=c.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.round(rnd()*85+170);d.data[i+3]=255}c.putImageData(d,0,0)});
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(4,2);
 const vinyl=mat(0x262527,.69,.04,{map:grain,bumpMap:grain,bumpScale:.0007});
 round(fix,vinyl,0,.339,-.5,1.36,.225,.34,.047);
 round(fix,paint,0,.248,-.512,1.235,.095,.095,.03);
 round(fix,ink,0,.206,-.511,1.14,.027,.052,.012);
 round(fix,char,0,.228,-.443,1.3,.019,.022,.009);
 rod(fix,steel,[-.57,.235,-.422],[.57,.235,-.422],.005);
 for(let s of [-1,1]){
   const vec=(x,y,z)=>[x*s,y,z];
   const rail=(m,x,z,r)=>rod(fix,m,vec(x,.27,z),vec(x+.02,-.345,z-.178),r,16);
   rail(paint,.528,-.502,.043);
   rail(ink,.487,-.491,.016);
   rail(chrome,.498,-.481,.0065);
   rail(ink,.563,-.491,.014);
   rail(rim,.589,-.465,.012);
   for(let i of [.14,.76,.83]){
     let sl=round(fix,paint,...vec(.529+i*.02,.27-i*.615,-.459-i*.178),.041,.022,.01,.004);sl.rotation.x=.282;
     screw(fix,sl.position.x,sl.position.y,sl.position.z+.006,.006)
   }
   pipe(fix,ink,[vec(.481,.038,-.534),vec(.483,.151,-.5),vec(.457,.186,-.499),vec(.351,.198,-.511)],.013);
   pipe(fix,ink,[vec(.498,-.137,-.611),vec(.467,-.237,-.634),vec(.422,-.258,-.65),vec(.32,-.263,-.65)],.014);
   pipe(fix,ink,[vec(.484,-.264,-.643),vec(.543,-.331,-.551),vec(.571,-.328,-.283),vec(.566,-.333,.08)],.026);
   round(fix,vinyl,...vec(.57,-.48,-.287),.039,.292,.78,.018);
   rod(fix,paint,vec(.57,-.34,-.64),vec(.565,-.34,.093),.012);
 }
 round(fix,vinyl,0,-.513,-.57,1.22,.489,.222,.038);
 round(fix,rub,0,-.262,-.662,1.11,.032,.052,.013);
 round(fix,paint,0,-.294,-.61,1.16,.063,.144,.028);
 round(fix,ink,0,-.3,-.534,1.13,.012,.015,.004);
 round(fix,steel,0,-.309,-.529,1.135,.006,.008,.003);
 for(let i=-3;i<=3;i++)screw(fix,i*.157,-.283,-.54);
 // Driver's sprung wiper arm with lower pivot
 rod(fix,ink,[-.16,-.268,-.657],[-.33,-.182,-.645],.006);
 rod(fix,steel,[-.22,-.234,-.649],[-.338,-.174,-.639],.0025);
 rod(fix,ink,[-.471,-.143,-.623],[-.197,-.207,-.647],.004);
 rod(fix,char,[-.43,-.156,-.625],[-.24,-.199,-.639],.003);
 screw(fix,-.16,-.254,-.639,.011);
 // Riveted operator plate
 const badge=group(fix,-.337,-.34,-.454);badge.rotation.z=.012;
 round(badge,steel,0,0,0,.165,.053,.006,.002);
 const placard=tex(512,150,c=>{
  c.fillStyle='#e1c68d';c.fillRect(0,0,512,150);c.strokeStyle='#351e16';c.lineWidth=5;c.strokeRect(7,7,498,136);
  c.fillStyle='#392623';c.font='bold 31px Arial';c.textAlign='center';c.fillText('MUMBAI   •   PERMIT',256,47);
  c.font='bold 65px Arial';c.fillText('MH 02 FN 7621',256,117,390);
  for(let k=0;k<2600;k++){c.fillStyle=rnd()<.5?'#32160644':'#fffbe52f';c.fillRect(rnd()*512,rnd()*150,rnd()*4,rnd()*6)}
 });
 plane(badge,mat(0xffffff,.68,.1,{map:placard}),0,0,.0031,.16,.05);
 for(let side of [-1,1])screw(badge,side*.071,0,.003,.003);
 // An interior mirror with a rounded, bevelled inner lip
 const mir=group(fix,.195,.133,-.445);
 mir.rotation.y=-.34;mir.rotation.x=.236;
 rod(fix,rim,[.19,.14,-.465],[.191,.238,-.495],.008);
 round(mir,rub,0,0,0,.231,.102,.026,.012);
 round(mir,steel,0,0,.012,.219,.091,.007,.003);
 round(mir,ink,0,0,.015,.216,.089,.005,.002);
 const gm=new T.PlaneGeometry(.208,.082,18,10),at=gm.attributes.position;
 for(let i=0;i<at.count;i++){
   let x=at.getX(i),y=at.getY(i),u=Math.max(0,Math.abs(x)-.091),v=Math.max(0,Math.abs(y)-.028);
   if(Math.hypot(u,v)>.013){let k=.013/Math.hypot(u,v);at.setXY(i,Math.sign(x)*(.091+u*k),Math.sign(y)*(.028+v*k))}
 }
 mesh(mir,gm,new T.MeshBasicMaterial({map:reflection,color:0xd5e3e1}),0,0,.018);
 // Strings of flowers looped from the left A-pillar
 const a=group(fix,-.46,.212,-.47);
 for(let i=0;i<16;i++){
   let t=i/15,x=.262*t,y=-.105*Math.sin(t*PI),z=.006*Math.sin(t*PI),r=.012+rnd()*.004;
   let honey=i%7==0||i%7==1?[0xa12c16,0xd43e15]:i%3?[0xe47008,0xffad09]:[0xe69508,0xffcd1c];
   const flower=new T.IcosahedronGeometry(r,2);
   for(let j=0;j<flower.attributes.position.count;j++){let pos=flower.attributes.position,v=new V().fromBufferAttribute(pos,j);v.multiplyScalar(1+.18*Math.sin(v.x*1180+v.y*730+v.z*1050));pos.setXYZ(j,...v)}
   flower.computeVertexNormals();mesh(a,flower,honey[1],x,y,z);
   for(let j=0;j<7;j++){
     let q=2*PI*j/7;mesh(a,new T.IcosahedronGeometry(r*.39,1),honey[j%2],x+Math.sin(q)*r*.8,y+Math.cos(q)*r*.8,z+r*.45)
   }
 }
 for(let j=0;j<3;j++)ball(a,0x334621,.13+.017*j,-.118,.004,.008,.024,.004).rotation.z=.45*j-.37;
 // Mechanical meter, backlit digits and trip keys
 const fare=group(fix,.359,-.204,-.532);fare.rotation.y=-.45;fare.rotation.x=-.346;
 round(fare,ink,0,-.077,-.022,.164,.065,.048,.013);
 round(fare,char,0,0,0,.219,.139,.074,.014);
 round(fare,rub,0,0,.037,.212,.13,.012,.005);
 round(fare,steel,0,.009,.043,.188,.082,.006,.002);
 const display=tex(512,208,c=>{
  c.fillStyle='#131b1d';c.fillRect(0,0,512,208);
  c.fillStyle='#e9e3bd';c.font='bold 25px Arial';c.fillText('FARE   ₹',25,42);c.fillText('HIRED',399,42);
  c.shadowColor='#ff6012';c.shadowBlur=9;c.fillStyle='#ff7847';c.font='bold 122px monospace';c.fillText('26.00',110,165)
 });
 plane(fare,new T.MeshBasicMaterial({map:display}),0,.009,.0465,.184,.077);
 for(let j of [-1,1]){
   screw(fare,j*.097,.052,.044,.0035);screw(fare,j*.097,-.052,.044,.0035);
   pipe(fare,ink,[[j*.064,-.066,-.023],[j*.068,-.088,.015],[j*.058,-.148,.022]],.005)
 }
 for(let j=0;j<4;j++)round(fare,[0xab3025,0x4d5958,0x69826e,0xd7a02a][j],.069-j*.046,-.045,.044,.026,.011,.008,.003);
 const bars=group(p,0,-.322,-.458),body=group(bars);
 const clock=group(body,0,.018,.006);clock.rotation.x=-.67;
 round(body,rim,0,-.019,0,.23,.164,.134,.045).rotation.x=-.7;
 round(body,rub,0,-.038,.016,.239,.15,.127,.039).rotation.x=-.7;
 cyl(clock,rub,0,0,0,.082,.132,48).rotation.x=PI/2;
 cyl(clock,chrome,0,0,.066,.078,.009,48).rotation.x=PI/2;
 cyl(clock,ink,0,0,.069,.073,.009,48).rotation.x=PI/2;
 torus(clock,steel,0,0,.077,.072,.0028);
 const card=tex(512,512,c=>{
  c.fillStyle='#152020';c.fillRect(0,0,512,512);
  c.translate(256,256);c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<=40;i++){
    c.save();let angle=(i-20)*.112;c.rotate(angle);
    c.fillStyle=i>30?'#fa6738':'#f6ecd1';c.fillRect(i%5?-2:-4,-238,i%5?4:8,i%5?16:29);
    if(!(i%5)){c.translate(0,-177);c.rotate(-angle);c.font='bold 40px Arial';c.fillText(i*2,0,0)}
    c.restore()
  }
  c.fillStyle='#eee7bf';c.font='bold 24px Arial';c.fillText('km/h',0,-76);
  c.fillStyle='#020906';c.fillRect(-95,79,190,45);
  c.font='bold 34px monospace';c.fillStyle='#f9f0d5';c.fillText('0 8 5 4 3',0,104,168)
 });
 mesh(clock,new T.CircleGeometry(.07,54),new T.MeshBasicMaterial({map:card,color:0xe2d8c4}),0,0,.074);
 for(let side of [-1,1]){
   rod(body,chrome,[side*.073,0,0],[side*.159,0,.006],.0115,18);
   rod(body,chrome,[side*.159,0,.006],[side*.366,0,.082],.0115,18);
   pipe(body,ink,[[side*.253,-.005,.042],[side*.194,.016,-.026],[side*.137,-.003,-.069],[side*.064,-.102,-.07]],.004);
   const clutch=group(body,side*.224,.002,.03);clutch.rotation.y=-side*.292;
   round(clutch,rub,0,0,0,.058,.058,.064,.012);
   round(clutch,rim,0,.008,.012,.059,.044,.047,.009);
   round(clutch,side>0?0xa13425:0xafa58c,0,.027,.031,.031,.013,.014,.004).rotation.x=.35;
   screw(clutch,0,0,.036,.004);
   rod(clutch,ink,[side*.026,0,0],[side*.189,0,0],.019,16);
   for(let j=0;j<22;j++){
     let ring=cyl(clutch,rub,side*(.033+j*.007),0,0,j?.0205:.025,.003,16);ring.rotation.z=PI/2;
   }
   pipe(clutch,chrome,[[side*.009,.008,-.014],[side*.03,.006,-.059],[side*.098,.004,-.072],[side*.174,.003,-.069]],.004);
   ball(clutch,chrome,side*.174,.003,-.069,.008,.008,.008)
 }
 const handGeo=auto.driver.clone(),verts=handGeo.attributes.position,idx=handGeo.index.array,handIds=[];
 for(let q=0;q<idx.length;q+=3){
  let i=idx[q];if(Math.abs(verts.getX(i))>.18&&verts.getZ(i)<-.33&&verts.getY(i)>.855)handIds.push(idx[q],idx[q+1],idx[q+2])
 }
 for(let i=0;i<verts.count;i++){
 let x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i);
 verts.setXYZ(i,x*1.12,y-1.026,z+.595)
 }
 handGeo.setIndex(handIds);let hm=mat(0x935131,.77,.01,{vertexColors:true});
 let skinCol=[];
 for(let i=0;i<verts.count;i++){
 let x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i),t=.8+.14*Math.sin(168*x+17*z)+.07*Math.cos(y*120);
 skinCol.push(t,t*.92,t*.86)
 }
 handGeo.setAttribute('color',new T.Float32BufferAttribute(skinCol,3));handGeo.computeVertexNormals();mesh(body,handGeo,hm);
 const needle=group(bars,0,.018,.006);needle.rotation.x=-.67;
 const pivot=group(needle,0,0,.076);
 rod(pivot,new T.MeshBasicMaterial({color:0xfc4920}),[0,-.015,0],[0,.058,0],.0019);
 cyl(pivot,rim,0,0,.001,.009,.006,16).rotation.x=PI/2;
 bake(body);bake(fix);
 p.traverse(o=>{if(o.isMesh)o.castShadow=false});
 return (speed,turn,time)=>{
   bars.rotation.y=-turn*.15;
   pivot.rotation.z=2.24-.056*Math.min(Math.abs(speed),80);
 }
}
