'use strict';
(() => {
  function path(g,points,fill=false,close=false){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();fill?g.fill():g.stroke();
  }
  function oval(g,x,y,a,b,fill=false,angle=0){g.beginPath();g.ellipse(x,y,a,b,angle,0,Math.PI*2);fill?g.fill():g.stroke();}
  function star(g,x,y,r){path(g,[[x,y-r],[x+r*.23,y-r*.22],[x+r,y],[x+r*.23,y+r*.22],[x,y+r],[x-r*.23,y+r*.22],[x-r,y],[x-r*.23,y-r*.22]],true,true);}
  Atelier.ornament=(g,s,row,asc,desc)=>{
    if(!row.glyphs.some(v=>v.ch.trim()))return;
    const k=Atelier.directions[s.kind].frame,x=row.min-8,w=row.w+16,t=-asc-7,b=desc+7,h=b-t,c=x+w/2;
    g.save();g.lineWidth=1.7;g.strokeStyle=s.accent;g.fillStyle=s.accent;
    const line=(...pts)=>path(g,pts), rect=(dx,dy,dw,dh)=>g.strokeRect(dx,dy,dw,dh);
    if(k==='seals'){for(const a of row.glyphs){if(!a.ch.trim())continue;g.lineWidth=2.8;g.strokeRect(a.x-1,t+a.y,96,h);g.lineWidth=1;g.strokeRect(a.x+3,t+a.y+4,88,h-8);}}
    if(k==='banner'){g.fillStyle=s.shade;path(g,[[x-12,t+12],[x+w+12,t+12],[x+w+5,(t+b)/2],[x+w+12,b+7],[x-12,b+7],[x-5,(t+b)/2]],true,true);g.strokeStyle=s.light;line([x,t+17],[x+w,t+17]);line([x,b+2],[x+w,b+2]);}
    if(k==='film'||k==='ticket'){g.fillStyle=s.kind==='film'?s.edge:s.light;g.fillRect(x-8,t-5,w+16,h+12);g.fillStyle=s.bg;g.strokeStyle=s.accent;
      for(const y of [t+1,b-3]){if(k==='film'){g.fillStyle=s.light;for(let j=x;j<x+w-4;j+=13)g.fillRect(j,y,7,4);}else{g.setLineDash([3,3]);line([x,y],[x+w,y]);}}}
    if(k==='sprig'){for(const sign of [-1,1]){g.save();g.translate(c+sign*(w/2+3),b);g.scale(sign,1);line([0,0],[7,-12],[10,-28],[9,-43]);for(let i=0;i<4;i++)oval(g,6+(i%2)*5,-8-i*9,2.1,5.6,true,i%2?.6:-.6);g.restore();}}
    if(k==='fan'){for(const y of [t,b]){const d=y===t?-1:1;line([x,y],[c-15,y]);line([c+15,y],[x+w,y]);for(let i=-3;i<=3;i++)line([c,y+9*d],[c+i*4,y]);}}
    if(k==='bracket'||k==='corners'||k==='survey'){for(const [u,a] of [[x,1],[x+w,-1]])for(const [v,d] of [[t,1],[b,-1]]){line([u+12*a,v],[u,v],[u,v+12*d]);if(k==='survey'){line([u-4,v],[u+4,v]);line([u,v-4],[u,v+4]);}if(k==='corners')oval(g,u+5*a,v+5*d,1.6,1.6,true);}}
    if(k==='rules'||k==='chalk'){for(const [y,l] of [[t,1],[b,2.7],[b+5,.9]]){g.lineWidth=l;line([x,y],[x+w,y+(k==='chalk'?2:0)]);}}
    if(k==='shield'){path(g,[[x,t+7],[c,t-6],[x+w,t+7],[x+w,b-1],[c,b+13],[x,b-1]],false,true);g.lineWidth=3;line([x+4,b-5],[c,b+6],[x+w-4,b-5]);}
    if(k==='wave'||k==='swash'){for(let n=0;n<(k==='wave'?3:2);n++){g.beginPath();g.moveTo(x,b+n*3);g.bezierCurveTo(c-w*.22,b-13+n*3,c+w*.17,b+12+n*3,x+w,b-4+n*3);g.lineWidth=k==='swash'?3-n:1;g.stroke();}}
    if(k==='lace'){for(const y of [t,b]){line([x,y],[x+w,y]);for(let j=x+4;j<x+w;j+=9){g.beginPath();g.arc(j,y,3,0,Math.PI,y===t);g.stroke();}}}
    if(k==='burst'){for(const [u,sign] of [[x,-1],[x+w,1]])for(let i=-2;i<=2;i++){line([u+sign*3,(t+b)/2+i*16],[u+sign*(10+Math.abs(i)*1.4),(t+b)/2+i*19]);}}
    if(k==='orbit'){g.save();g.translate(c,(t+b)/2);g.scale(w/2+10,h*.58);g.lineWidth=.012;oval(g,0,0,1,1,false,-.1);g.restore();star(g,x+w*.82,t+2,5);star(g,x+w*.15,b-4,3);}
    if(k==='crystal'||k==='spark'){[[x,t+8,7],[x+w,b-7,9],[x+w-10,t,4]].forEach(([u,v,r])=>star(g,u,v,r));}
    if(k==='lantern'){for(const u of [x,x+w]){oval(g,u,t+3,5,7);line([u,t+10],[u,t+21]);for(let j=-1;j<=1;j++)line([u,t+17],[u+j*2,t+26]);}line([x,t-5],[x+w,t-5]);}
    if(k==='meter'){for(let j=0;j<w;j+=5){const bar=3+Math.abs(Math.sin(j*.075)*Math.cos(j*.17))*10;g.fillRect(x+j,b,3,bar);}}
    if(k==='bubble'){for(const [u,v,r] of [[x,t+5,5],[x-3,b-6,2],[x+w,b,7],[x+w-10,t+1,3]])oval(g,u,v,r,r);}
    g.restore();
  };
  Atelier.inkTile=(g,s,v)=>{
    const k=s.kind,n=v*2;g.save();g.lineWidth=1.4;g.strokeStyle=s.edge+'a6';g.fillStyle=s.light+'ad';
    const line=(...pts)=>path(g,pts);
    switch(k){
      case 'seal':case 'brush':case 'chalk': {let seed=s.seed;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<35;i++){const x=rand()*n,y=rand()*n;g.fillRect(x,y,k==='brush'?2+rand()*14:1+rand()*2,1+rand());}break;}
      case 'porcelain':case 'lace':for(let i=0;i<6;i++){let a=i*Math.PI/3;oval(g,v+Math.cos(a)*v*.34,v+Math.sin(a)*v*.34,v*.36,v*.14,false,a);}break;
      case 'tidal':case 'sashiko':for(let j=-1;j<=2;j++)for(let r=3;r<=v;r+=4){g.beginPath();g.arc(j*v,v,r,Math.PI,2*Math.PI);g.stroke();}break;
      case 'deco':for(let i=-2;i<=2;i++)line([v,n],[v+i*v*.5,0]);break;
      case 'circuit':line([0,v],[v*.5,v],[v,v*.5],[v,0]);oval(g,v,v*.5,2.4,2.4,true);line([v,n],[v,v*1.5],[n,v*1.5]);break;
      case 'news':case 'comic':for(let y=2;y<n;y+=5)for(let x=2;x<n;x+=5)oval(g,x+(y%2),y,k==='comic'?1.5:.7,k==='comic'?1.5:.7,true);break;
      case 'film':case 'varsity':case 'ribbon':g.fillRect(0,v*.8,n,2);g.fillRect(0,v*1.1,n,k==='varsity'?4:1);break;
      case 'botanic':line([0,n],[n,0]);for(let i=1;i<5;i++){const x=n*i/5;oval(g,x,n-x-2,4,1.8,true,-.65);}break;
      case 'confetti':case 'balloon':for(let i=0;i<6;i++){g.save();g.translate((i*17)%n,(i*13)%n);g.rotate(i);g.fillRect(0,0,3,6);g.restore();}break;
      case 'marble':case 'terrain':case 'wood':{const bands=k==='terrain'?5:3;for(let i=0;i<bands;i++){g.beginPath();g.moveTo(-2,i*n/bands);g.bezierCurveTo(v,-v*.4+i*n/bands,v,v*.6+i*n/bands,n+2,i*n/bands);g.stroke();}break;}
      case 'orbit':case 'frost':star(g,v,v,k==='orbit'?4:7);oval(g,2,3,1.2,1.2,true);break;
      case 'blueprint':case 'disco':for(let i=0;i<n;i+=v*.5){line([i,0],[i,n]);line([0,i],[n,i]);}if(k==='disco')g.fillRect(0,v,v*.5,v*.5);break;
      case 'ticket':for(let i=1;i<n;i+=4)g.fillRect(i,v,1+i%3,v*.6);break;
      case 'weave':for(let i=0;i<n;i+=5){line([i,0],[i,v]);line([0,v+i*.5],[v,v+i*.5]);line([v,i],[n,i]);}break;
      case 'lantern':oval(g,v,v,v*.65,v*.8);oval(g,v,v,v*.25,v*.8);break;
      case 'sound':for(let i=1;i<n;i+=4){const h=(.2+.8*Math.abs(Math.sin(i)))*v;g.fillRect(i,v-h,2,h*2);}break;
    }g.restore();
  };
})();
