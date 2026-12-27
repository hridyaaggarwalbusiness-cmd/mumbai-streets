// Blackwall tyres with painted rims. Both axles share the local X axis.
function traffic(p,type,i){
 const bus=type==='bus',lorry=type==='truck',big=bus||lorry,scoot=type!=='bike';
 const m=mat, steel=m(0xa6a9a8,.36,.68),alu=m(0xc5c3ae,.46,.48),dark=m(0x222426,.6),rub=m(0x18181a,.92),iron=m(0x44474a,.41,.53),saff=m(0xf6ae33,.38),lamp=m(0xffedc9,.24,.16,{emissive:0x775326}),amber=m(0xf59125,.31),tail=m(0xaa1d12,.26,0,{emissive:0x3b0601}),ivory=m(0xeee4c8,.51),
 paint=m(bus?0xad211e:lorry?0x167b82:[0x823b29,0x397390,0x20222a,0xa5232a,0x253f54,0xb9bcb1,0x864339][i%7],.35,.23);
 const b=(...a)=>box(p,...a),q=(...a)=>round(p,...a),e=(...a)=>ball(p,...a),r=(...a)=>rod(p,...a),
 axis=(a,x,y,z,d,w,N=18)=>{cyl(p,a,x,y,z,d,w,N).rotation.z=Math.PI/2},
 rim=(a,x,y,z,R,t)=>{mesh(p,new T.TorusGeometry(R,t,6,24),a,x,y,z).rotation.y=Math.PI/2},
 sign=(a,x,y,z,w,h)=>{plane(p,a,x,y,z,w,h).rotation.y=z<0?Math.PI:0};
 const plate=txt('MH 01  '+(4217+i*663),big?'#efb93c':'#eeeae1','#201c19',384,84,'bold 60px Arial');
 if(!big){
 const R=scoot?.245:.316, ax=scoot?.612:.656;
 for(let d of [-1,1]){
 let z=ax*d;
 rim(rub,0,R,z,R-.06,.06);
 rim(iron,0,R,z,R-.118,.02);
 axis(steel,0,R,z,.073,.146);
 for(let j=0;j<6;j++){let a=j*1.0472;
 r(iron,[0,R,z],[0,R+(R-.11)*Math.sin(a),z+(R-.11)*Math.cos(a)],.018,5)}
 for(let s of [-1,1])r(d===-1?steel:iron,[.078*s,R,z],[.078*s,d===-1?.87:.39,d===-1?-.354:.086],.023);
 }
 q(rub,0,.768,.265,.344,.128,.769,.061).rotation.x=-.083;
 q(paint,0,.643,.38,.392,.205,.664,.093).rotation.x=-.132;
 e(paint,0,R*1.83,-ax,.119,.09,.258);
 r(iron,[0,.817,-.338],[0,.989,-.482],.047);
 r(iron,[0,.396,.21],[0,.751,-.342],.063);
 q(iron,0,.37,.241,.253,.269,.346,.079);
 for(let a=0;a<6;a++)b(steel,0,.416+a*.024,.115,.265,.008,.15);
 r(steel,[.117,.346,.168],[.163,.384,.812],.056);
 r(dark,[.163,.384,.812],[.164,.386,.824],.041);
 if(scoot){
 e(paint,0,.526,.384,.208,.225,.354);
 q(paint,0,.643,-.41,.421,.574,.139,.069).rotation.x=.18;
 q(dark,0,.303,-.122,.392,.078,.573,.036);
 q(paint,0,.97,-.486,.399,.179,.217,.076);
 }else{
 e(paint,0,.773,-.201,.177,.167,.286);
 q(iron,0,.592,-.188,.191,.137,.303,.048);
 e(dark,0,.9,-.534,.157,.152,.148)
 }
 e(lamp,0,scoot?.97:.899,-.61,.117,.085,.053);
 b(dark,0,.988,-.445,.738,.035,.037);
 q(tail,0,.713,.715,.25,.079,.053,.023);
 b(rub,0,.59,.698,.21,.22,.042);
 sign(plate,0,.572,.721,.213,.069);
 for(let s of [-1,1]){
 r(steel,[s*.233,.992,-.445],[s*.35,1.15,-.488],.009);
 e(iron,s*.37,1.166,-.493,.074,.047,.032);
 b(amber,.15*s,.928,-.564,.067,.055,.057);
 b(amber,.151*s,.68,.709,.055,.046,.062);
 }
 if(type==='parked'){r(iron,[0,.32,-.06],[-.28,0,.038],.014);return}
 const shirt=m([0xc59766,0x596977,0xbdbfb0,0x583632,0x667760,0x617497][i%6],.87),pants=m(0x222c36),skin=m(0x914f34);
 e(shirt,0,1.087,.032,.182,.338,.14).rotation.x=-.24;
 q(shirt,0,1.25,-.016,.399,.223,.232,.099).rotation.x=-.19;
 e(pants,0,.877,.079,.178,.105,.152);
 for(let s of [-1,1]){
 let leg=[s*.194,.715,-.203],ankle=[s*.178,.395,scoot?-.139:0],elbow=[s*.248,1.071,-.172],palm=[s*.303,1,-.443];
 r(pants,[s*.08,.879,.089],leg,.083);e(pants,...leg,.075,.078,.077);r(pants,leg,ankle,.061);
 q(dark,s*.18,.361,ankle[2]-.047,.106,.112,.217,.041);
 r(shirt,[s*.151,1.276,-.011],elbow,.063);
 r(skin,elbow,palm,.039);e(skin,...palm,.047,.041,.05)
 }
 e(skin,0,1.378,-.052,.078,.11,.074);
 e(skin,0,1.482,-.121,.084,.113,.095);
 e(i%3?dark:ivory,0,1.527,-.099,.121,.139,.127);
 e(m(0x34424a,.2,.41),0,1.511,-.18,.11,.083,.069);
 if(i%2)q(m(0x342c28),0,1.125,.191,.305,.411,.157,.058).rotation.x=-.23;
 return
 }
 const L=bus?5.05:3.66,front=-L;
 for(let z of (bus?[-3.03,2.82]:[-2.44,2.28]))for(let s of [-1,1]){
 const x=1.021*s;
 axis(rub,x,.477,z,.477,.292,28);rim(rub,x+.106*s,.477,z,.405,.063);
 axis(alu,x+.148*s,.477,z,.294,.036,24);axis(iron,x+.169*s,.477,z,.225,.043);
 axis(steel,x+.193*s,.477,z,.109,.072);
 for(let a=0;a<6;a++)axis(alu,x+.196*s,.477+.148*Math.sin(a*1.0472),z+.148*Math.cos(a*1.0472),.018,.025,6)
 b(rub,x,.345,z+.525,.309,.4,.045)
 }
 b(dark,0,.67,0,1.726,.699,L*2-.32);
 const rngT=rng(i+508),glass=m(0xffffff,.24,.24,{map:tex(512,320,c=>{
 let grad=c.createLinearGradient(0,0,0,320);
 for(let [n,a] of [[0,'#212b2d'],[.17,'#4f646a'],[.54,'#2e454b'],[1,'#111c21']])grad.addColorStop(n,a);
 c.fillStyle=grad;c.fillRect(0,0,512,320);
 for(let j=0;j<6;j++){
 let x=rngT()*512;
 c.fillStyle='#1c2425a1';c.beginPath();c.ellipse(x,192,23,31,0,0,7);c.fill();c.beginPath();c.ellipse(x-3,282,55,63,0,0,7);c.fill();
 c.fillStyle='#b9cbca14';c.fillRect(rngT()*512,0,37+rngT()*55,320)
 }
 for(let j=0;j<3500;j++){c.fillStyle='#fff3df26';c.fillRect(rngT()*512,rngT()*320,2,1)}
 })});
 if(bus){
 q(paint,0,1.94,0,2.329,1.931,2*L,.141);
 q(ivory,0,2.944,0,2.337,.34,2*L,.161);
 q(paint,0,2.825,0,2.351,.226,2*L+.012,.108);
 b(saff,0,1.565,0,2.358,.063,2*L+.007);
 b(ivory,0,1.656,0,2.353,.033,2*L+.011);
 for(let s of [-1,1]){
 for(let [z,w] of [[-4.35,1.23],[-.105,4.72],[4.191,1.574]])b(paint,s*1.036,.735,z,.24,.545,w);
 for(let j=0;j<9;j++){
 let z=j*1.038-4.159,door=s<0&&(j===0||j===7);
 b(dark,s*1.164,door?1.563:2.188,z,.028,door?2.21:1.023,1.005);
 b(glass,s*1.181,2.188,z,.019,.919,.943);
 b(iron,s*1.196,2.293,z,.014,.039,.986);
 b(iron,s*1.195,door?1.569:2.182,z,.023,door?2.161:1,.034);
 b(alu,s*1.194,1.902,z,.013,.019,.991)
 }
 }
 q(paint,0,.794,-4.65,2.324,.673,.798,.118);
 q(paint,0,.794,4.65,2.324,.673,.798,.118);
 q(dark,0,2.087,front,2.21,1.277,.112,.054);
 q(glass,0,2.087,front-.032,2.142,1.215,.081,.038);
 b(dark,0,2.074,front-.08,.05,1.222,.023);
 sign(txt('214    GULMOHAR   MARKET','#1b1711','#ffbd51'),0,2.854,front-.024,1.89,.213);
 b(glass,0,2.201,L,2.038,.941,.022);
 sign(txt('214','#281c18','#ffbd51'),-.845,2.801,L+.013,.39,.216)
 }else{
 q(paint,0,1.881,-2.494,2.299,1.867,2.337,.132);
 q(paint,0,.861,-3.35,2.237,.79,.631,.112);
 q(saff,0,2.832,-2.533,2.35,.208,2.466,.092);
 b(glass,0,2.123,front,2.082,.891,.058);
 b(ivory,0,2.123,front-.035,.065,.95,.028);
 q(0x9d4825,0,1.729,1.23,2.284,1.48,4.84,.052);
 q(0x495742,0,2.778,1.23,2.254,.912,4.794,.302);
 for(let s of [-1,1]){
 b(glass,s*1.151,2.11,-2.484,.024,.871,1.874);
 b(saff,s*1.161,1.551,-2.484,.019,.083,2.133);
 for(let j=0;j<9;j++){
 let z=-1.139+j*.579;
 b(0x874123,1.159*s,1.742,z,.057,1.46,.062);
 r(0x302b25,[1.178*s,1.282,z],[1.099*s,3.087,z+.146],.017)
 }
 for(let y of [1.049,2.367])b(saff,1.168*s,y,1.236,.043,.06,4.748)
 }
 sign(txt('KAVERI  •  GOODS','#1c4b56','#ffdf9e'),0,2.838,front-.117,2.19,.248);
 sign(txt('HORN   OK   PLEASE','#87251d','#ffe6a1'),0,1.721,L,2.046,.468);
 for(let j=0;j<13;j++)e(j%3?amber:tail,(j-6)*.163,2.637-.15*Math.cos((j-6)*.669),front-.094,.074,.073,.036)
 }
 q(iron,0,.471,front,2.366,.197,.171,.057);
 b(dark,0,1.032,front,.98,.467,.057);
 for(let j=0;j<6;j++)b(steel,0,.85+j*.074,front-.047,.993,.023,.037);
 for(let s of [-1,1]){
 r(dark,[s*1.092,2.436,front+.194],[s*1.408,2.239,front-.224],.024);
 q(dark,s*1.393,2.14,front-.219,.169,.31,.081,.039);
 q(dark,s*.82,.904,front,.524,.312,.109,.047);
 for(let j=0;j<2;j++)e(lamp,s*(.695+j*.214),.907,front-.049,.093,.088,.042);
 b(amber,s*1.038,1.196,front-.01,.113,.079,.033);
 b(tail,s*.958,1.061,L,.221,.102,.048);
 r(dark,[s*.831,bus?1.539:1.741,front-.091],[s*.205,bus?1.767:1.975,front-.106],.013)
 }
 sign(plate,0,.487,front-.089,.487,.125);sign(plate,0,1.094,L+.008,.49,.14)
}
