// Twelve-metre residential bays. All the painted trim and grime is baked once per bay.
function building(p,i) {
 const R=rng(2817+Math.imul(i,533993)),pick=a=>a[Math.floor(R()*a.length)];
 const N=2+Math.floor(R()*2.45),F=2.93+R()*.38,H=N*F+.61,Y=3.65,
 style=i%5,B=style===4?5:4,W=12/B,depth=.84+.48*R(),dark=0x393631;
 const C=pick(['#c5d6cc','#eec88c','#dac7a2','#e6a187','#abcccb','#f9e0bf','#b4c6db','#f5c485','#e7c7b3']);
 const frame=pick(['#43534c','#684430','#534340','#24716d','#42443d','#594b43','#457580']);
 const rim=pick([0xd9bd94,0xc9c2af,0xb8a18a,0xa38972,0x907b63]),iron=pick([0x435051,0x553d2f,0x325052,0x2e302f]);
 const b=(m,x,y,z,w,h,d)=>box(p,m,x,y,z,w,h,d);
 const S=768;
 const plaster=img('plaster').image;
 const wall=tex(S,S,c=>{
 c.fillStyle=C;c.fillRect(0,0,S,S);
 c.globalCompositeOperation='multiply';
 c.drawImage(plaster,0,0,S,S);
 c.globalCompositeOperation='source-over';
 c.scale(S/12,S/H);
 let r=rng(519+i*6752);
 function fill(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function shadow(x,y,w,h,d,opacity){let g=c.createLinearGradient(x,y,x+d,y+h);
 g.addColorStop(0,'rgba(27,18,20,'+opacity+')');g.addColorStop(1,'rgba(29,25,21,0)');fill(g,x,y,w,h)}
 for(let f=0;f<N;f++){
 let y=H-F*(f+1);
 shadow(0,y,12,.66,0,.52);
 for(let a=0;a<110;a++){let l=.03+r()**3*1.1;shadow(r()*12,y,.014+r()*.08,l,0,.08+r()*.16)}
 for(let k=0;k<B;k++){
 let x=(k+.5)*W-.74, bottom=y+F-.22;
 let t=y+.59,h=bottom-t;
 if (style===2||style===4){h-=.64}
 for(let s of [-1,1]){
 let q=x+.74+s*.82;
 for(let l=0;l<4;l++)shadow(q+r()*.12,t+h-.15,.05,.29+r()*.49,0,.36);
 }
 fill('#342b287d',x-.12,t-.085,1.68,h+.25);
 fill(frame,x-.055,t-.03,1.59,h+.1);
 for(let j=0;j<3;j++){
 let xx=x+.495*j;
 fill('#1b1c1b',xx,t+.03,.47,h-.02);
 let lit=r()<.13;
 let pane=lit?'#cc8a47':pick(['#28363b','#272b30','#3d4747','#463b35','#383d37']);
 fill(pane,xx+.024,t+.05,.42,h-.1);
 fill('#ffffff29',xx+.024,t+.05,.42,h*.21);
 if(r()<.32){
 let cc=pick(['#f3d5a7a3','#7da2a87a','#b2745761','#e4dfd590']);
 for(let j=0;j<7;j++)fill(cc,xx+.03+.058*j,t+.08,.024+r()*.04,h-.17)
 }
 if(r()<.34){
 fill(frame,xx+.012,t+.01,.44,h-.02);
 for(let n=.06;n<h-.04;n+=.09){fill('#1614139c',xx+.036,t+n,.397,.04);fill('#fff7d42f',xx+.036,t+n+.04,.397,.019)}
 }
 for(let n=1;n<4;n++)fill(frame,xx,t+h*n/4,.48,.038);
 }
 shadow(x-.09,t,1.68,.32,0,.43);
 if(style===4||style===2){
 fill('#191919a6',x-.05,t+h-.67,1.56,.04);
 for(let j=0;j<16;j++)fill('#171919b7',x+j*.096,t+.04,.022,h-.016);
 }
 }
 }
 for(let j=0;j<900;j++){let x=r()*12,y=r()*H;fill('#32251d20',x,y,.01+r()*.073,.02+r()*.04)}
 });
 const plasterMat=mat(0xffffff,.89,0,{map:wall});
 b(plasterMat,0,Y+H*.5,-4.55,11.997,H,9.1);
 const rail=building.rail??=mat(0xffffff,.71,.1,{map:tex(512,256,c=>{
 c.fillStyle='#403e36';c.fillRect(0,6,512,11);c.fillRect(0,68,512,8);c.fillRect(0,238,512,12);
 for(let j=0;j<12;j++){c.fillRect(j*512/12,12,6,233);
 c.strokeStyle='#49463f';c.lineWidth=5;c.beginPath();c.ellipse(j*512/12+24,153,17,54,0,0,TAU);c.stroke()}
 }),alphaTest:.39,side:T.DoubleSide});
 const ac=building.ac??=mat(0xffffff,.7,0,{map:tex(256,144,c=>{
 c.fillStyle='#d5c9b2';c.fillRect(0,0,256,144);c.fillStyle='#454442';c.beginPath();c.arc(79,72,61,0,TAU);c.fill();
 c.strokeStyle='#adaba1';c.lineWidth=2;
 for(let r=11;r<61;r+=5){c.beginPath();c.arc(79,72,r,0,TAU);c.stroke()}
 for(let i=0;i<17;i++)c.fillRect(170,i*6+28,65,2)
 })});
 const potLeaves=building.potLeaves??=mat(0x566a37,.86,0,{side:T.DoubleSide});
 function potted(x,y,z){
 let g=new T.CylinderGeometry(.159,.102,.23,8,1,true);
 mesh(p,g,0xae6240,x,y+.115,z);
 cyl(p,0x693c2b,x,y+.224,z,.164,.033,8);
 for(let l=0;l<7;l++){
 let a=l*2.4,h=.15+R()*.33;
 let leaf=plane(p,potLeaves,x+.085*Math.sin(a),y+.22+h*.5,z+.085*Math.cos(a),.067,h);
 leaf.rotation.order='YXZ';leaf.rotation.set(.2+R()*.93,a,0);
 }
 }
 const linen=[0xcd5542,0xf1d8b1,0x156b79,0x3c4e7b,0x944365,0xcc7b26,0x446456,0xf8ede1];
 function towel(x,y,z,w,h){
 let m=pick(linen),g=new T.PlaneGeometry(w,h,8,3),a=g.attributes.position;
 for(let k=0;k<a.count;k++){let u=k%9,v=Math.floor(k/9);a.setZ(k,.024*Math.cos(u*2.4)+v*.018);a.setY(k,a.getY(k)+.025*Math.sin(u*.72))}
 g.computeVertexNormals();mesh(p,g,m,x,y-h*.5,z);
 b(0xe7c893,x,y-h+.066,z+.083,w,.026,.012);
 }
 for(let f=0;f<N;f++){
 let y=Y+f*F;
 const balcony=(style<2||style===3||(style===4&&f===0))&&(i%3!==1||f%2===1);
 if(!balcony&&f===0){
 for(let j=0;j<B;j++){
 let x=(j+.5)*W-6;
 b(rim,x,y+F-.13,.35,1.89,.115,.88);
 for(let h of [-1,1]) b(iron,x+h*.699,y+F-.32,.29,.036,.49,.04)
 }}
 b(rim,0,y+.033,.1,11.99,.164,.31);
 if(balcony){
 let length=style===3?W*2:11.8, half=length*.5;
 b(rim,0,y+.085,depth*.5,length,.17,depth);
 b(iron,0,y+1.13,depth-.05,length,.062,.063);
 for(let j=0;j<Math.round(length/1.97);j++){
 let w=length/Math.round(length/1.97);
 plane(p,rail,-half+(j+.5)*w,y+.655,depth-.055,w,.96);
 }
 for(let s of [-1,1]){
 plane(p,rail,s*(half-.05),y+.655,depth*.5,depth-.04,.96).rotation.y=s*PI/2;
 b(iron,s*(half-.05),y+1.13,depth*.5,.062,.066,depth)
 }
 for(let j=0;j<=(style===3?2:B);j++){
 let x=-half+.056+j*(length-.112)/(style===3?2:B);
 b(iron,x,y+.66,depth-.05,.064,.98,.064);
 if(style!==3){b(style===1?rim:iron,x,y+F*.5,depth-.09,.118,F,.118);b(rim,x,y+F-.22,depth-.09,.24,.23,.25)}
 }
 if(f<2&&R()<.8){
 let px=(R()-.5)*(length-1.2);
 potted(px,y+.17,depth-.27);
 if(R()<.6)potted(px+.36,y+.17,depth-.27)
 }
 if(R()<.8){
 let x=(R()-.5)*(length-4);
 b(iron,x,y+2.1,depth-.17,3.44,.015,.015);
 for(let j=-1;j<=1;j++)towel(x+j*.89,y+2.1,depth-.15,.52+.32*R(),.6+.53*R())
 }
 if(R()<.66)towel((R()-.5)*(length-1),y+1.17,depth+.01,.83,.79)
 }
 for(let k=0;k<B;k++){
 let x=(k+.5)*W-6;
 b(rim,x,y+F-.55,.15,1.89,.098,.42);
 b(rim,x,y+(style===2||style===4?.82:.19),.075,1.69,.104,.25);
 for(let s of [-1,1])b(iron,x+s*.773,y+F*.5,.04,.065,F-1.04,.09);
 if(style===3&&(k===0||k===B-1)){
 b(iron,x,y+1.12,.23,1.71,.047,.051);
 plane(p,rail,x,y+.65,.216,1.68,.93);
 for(let side of [-1,1])b(iron,x+side*.829,y+.65,.203,.043,.94,.052);
 }
 if((style===2||style===4)&&R()<.66){
 for(let side of [-1,1]){
 let panel=group(p,x+side*.817,y+F*.5+.13,.064);
 panel.rotation.y=-side*(R()*.66+.14);
 box(panel,iron,side*.28,0,0,.56,F-1.44,.067);
 for(let m of [-.6,-.45,.45,.6])box(panel,0x6c7668,side*.28,m,.04,.53,.055,.042)
 }
 }
 if(k===1&&R()<.61||k===B-1&&R()<.28){
 let xx=x-.94,yy=y+F-.84;
 b(0xc8bba8,xx,yy,.226,.81,.53,.423);plane(p,ac,xx,yy,.443,.804,.522);
 b(iron,xx,yy-.302,.218,.86,.061,.43)
 }
 }
 }
 let top=Y+F*N;
 b(rim,0,top,.17,11.99,.19,depth*1.69);
 b(rim,0,Y+H,.05,11.99,.13,.34);
 for(let x of [-5.68,5.74]){
 cyl(p,0x80796c,x,Y+H*.49,.19,.069,H*.98,7);
 for(let f=0;f<N;f++)b(iron,x,Y+f*F+.59,.179,.18,.065,.19)
 }
 if(R()<.78){
 let x=R()*7-3.5;
 b(rim,x,top+.38,-2.3,2.04,.76,2.08);
 cyl(p,0x2c3032,x,top+1.53,-2.3,.78,1.57,14);
 for(let h of [.88,1.5,2.17])cyl(p,0x202124,x,top+h,-2.3,.812,.094,14);
 cyl(p,0x171b1c,x,top+2.36,-2.3,.41,.12,12);
 }
 if(R()<.68){
 let x=R()*7-3.5;
 b(iron,x,top+2,-.82,.041,4,.043);
 for(let j=0;j<5;j++)b(iron,x,top+3.6+j*.09,-.82,.92-j*.109,.025,.023)
 }
}
