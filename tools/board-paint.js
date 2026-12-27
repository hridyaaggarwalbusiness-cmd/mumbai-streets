async () => {
const names=['गुलबहार फूल घर','सुनहरी चाय भंडार','लहरिया वस्त्रालय','मोतीचूर मिठाई','सागर किराना स्टोर','आँगन मसाले','मोरनी साड़ी सेंटर','सुरमई बर्तन घर','फुलवारी माला','आनंद चायवाला','खुशबू दुपट्टा','गुलमोहर स्वीट्स','नवजीवन जनरल स्टोर','केसर मसाला घर','माणिक सिलाई केंद्र','झंकार स्टील','जूही पुष्प भंडार','मधुरिमा नाश्ता घर','चंद्रिका परिधान','शुभम मिष्ठान','चंपक बाज़ार','नीलकमल मसाले','मेघदूत कपड़ा घर','नटराज बर्तनवाले'];
const extra=['ताज़े फूल • हार और सजावट','अदरक चाय • बन मस्का • पोहा','सूती और रेशमी कपड़े','शुद्ध घी से बनी ताज़ी मिठाइयाँ','थोक एवं खुदरा विक्रेता','हर स्वाद का ख़ज़ाना','चुनरी • साड़ी • ब्लाउज़','ताँबा पीतल और स्टील के बर्तन'];
const pal=[['#0f5956','#fff4ce','#fdc053'],['#9b2222','#ffc82b','#fff4db'],['#fab454','#932016','#3d2625'],['#124268','#fff9e0','#ff9936'],['#ede1bc','#244b50','#912e17'],['#8d2449','#fff3cc','#ffb432'],['#28472c','#ffe1a9','#ffb445']];
let canvas=document.createElement('canvas');canvas.width=3072;canvas.height=1536;
let c=canvas.getContext('2d');let seed=7842,r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
for(let i=0;i<24;i++){
c.save();c.translate(i%3*1024,Math.floor(i/3)*192);c.beginPath();c.rect(0,0,1024,192);c.clip();
let [bg,fg,rim]=pal[(i*3+Math.floor(i/7))%7]; c.fillStyle=bg;c.fillRect(0,0,1024,192);
c.strokeStyle=rim;c.lineWidth=3;c.strokeRect(8,8,1008,176);
c.strokeStyle=fg;c.lineWidth=1;c.strokeRect(14,14,996,164);
for(let x of [72,952]){
c.fillStyle=rim;for(let j=0;j<8;j++){let a=j*Math.PI/4;c.beginPath();c.ellipse(x+24*Math.cos(a),97+24*Math.sin(a),17,6,a,0,Math.PI*2);c.fill()}
c.fillStyle=fg;c.beginPath();c.arc(x,97,9,0,Math.PI*2);c.fill()
}
c.textAlign='center';c.font='bold 110px '+['"Noto Serif Devanagari"','"Noto Sans Devanagari"','Eczar'][i%3];c.fillStyle='#190f0bd4';c.fillText(names[i],517,127,766);
c.fillStyle=fg;c.fillText(names[i],512,122,766);
c.fillStyle=rim;c.font='bold 26px "Noto Sans Devanagari"';c.fillText(extra[i%8],512,164,740)
for(let j=0;j<3900;j++){c.fillStyle=r()<.65?'#31160733':'#eedfcc33';c.fillRect(r()*1024,r()*192,r()*6,.2+r()*2.1)}
for(let j=0;j<190;j++){c.fillStyle='#24171615';c.fillRect(r()*1024,0,r()*7,r()*141)}
c.restore()}
return canvas.toDataURL('image/jpeg',.80)
}
