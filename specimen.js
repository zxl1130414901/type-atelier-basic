'use strict';
// Independent opaque poster artwork for the in-app walkthrough and held-out transfer test.
Atelier.posterExample=function(text='烈焰'){
  const c=document.createElement('canvas');c.width=900;c.height=440;const g=c.getContext('2d');
  const bg=g.createLinearGradient(0,0,900,440);bg.addColorStop(0,'#190e1d');bg.addColorStop(.6,'#43201b');bg.addColorStop(1,'#170f1b');g.fillStyle=bg;g.fillRect(0,0,900,440);
  let seed=3729;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  for(let i=0;i<1600;i++){g.fillStyle=i%7?'#e4915d0a':'#ffcb7624';g.fillRect(rand()*900,rand()*440,1+rand()*2,1);}
  g.fillStyle='#c7aa9c';g.font='15px Consolas';g.fillText('NIGHT PROGRAM    /    LIVE',46,52);
  g.textAlign='right';g.fillText('SPECIAL EDITION',851,52);g.textAlign='left';
  const mask=document.createElement('canvas');mask.width=900;mask.height=440;const m=mask.getContext('2d');const font='900 145px "Microsoft YaHei", sans-serif';m.font=font;m.textAlign='center';m.fillText(text,450,291);
  const p=m.getImageData(0,0,900,440).data;
  for(let x=90;x<810;x+=3){let y=90;while(y<300&&p[(y*900+x)*4+3]<190)y++;
    if(y===300)continue;const h=9+rand()*28+(1+Math.sin(x*.065))*10,d=4+rand()*15,w=4+rand()*6;
    const fire=g.createLinearGradient(x,y+4,x+d,y-h);fire.addColorStop(0,'#ffe373');fire.addColorStop(.5,'#ff8e18');fire.addColorStop(1,'#ee381321');g.fillStyle=fire;
    g.beginPath();g.moveTo(x-w,y+2);g.bezierCurveTo(x-w,y-h*.3,x+d+2,y-h*.7,x+d,y-h);g.quadraticCurveTo(x+d+5,y-h*.35,x+w,y+3);g.fill();
  }
  const hot=g.createLinearGradient(0,154,0,291);hot.addColorStop(0,'#ffe998');hot.addColorStop(.34,'#ffb73f');hot.addColorStop(.7,'#e36b25');hot.addColorStop(1,'#a63b26');
  g.font=font;g.textAlign='center';g.strokeStyle='#8c4025';g.lineWidth=4;g.strokeText(text,450,291);g.fillStyle=hot;g.fillText(text,450,291);
  g.strokeStyle='#a96944';g.beginPath();g.moveTo(48,353);g.lineTo(852,353);g.stroke();g.fillStyle='#d9c0ad';g.font='17px "Microsoft YaHei"';g.textAlign='left';g.fillText('夜间特别演出',48,390);g.textAlign='right';g.font='16px Consolas';g.fillText('GATE 02   /   20.00',852,390);
  return c;
};
