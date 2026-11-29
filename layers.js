'use strict';
(()=>{
  const names={face:'字面材质',rim:'外描边',glow:'外发光',shadow:'投影',fire:'上沿火焰',smoke:'烟雾',frost:'冰晶',fiber:'绒丝',ornament:'系列装饰'};
  const glyphCache=new Map();
  function profile(ch,font){
    const key=font+'|'+ch;if(glyphCache.has(key))return glyphCache.get(key);
    const c=document.createElement('canvas');c.width=180;c.height=160;
    const g=c.getContext('2d',{willReadFrequently:true});g.font=font;g.fillText(ch,20,120);
    const pixels=g.getImageData(0,0,180,160).data,points=[];
    for(let x=1;x<178;x+=3){for(let y=1;y<159;y++){
      if(pixels[(y*180+x)*4+3]>120){points.push([x-20,y-120]);break;}
    }}
    glyphCache.set(key,points);if(glyphCache.size>512)glyphCache.delete(glyphCache.keys().next().value);return points;
  }
  function layer(role,source,amount=1){
    const {layers,...flat}=source;
    return {role,amount,reach:1,lean:.22,source:{...flat}};
  }
  function validate(list,doc){
    if(!Array.isArray(list)||list.length>10)throw Error('每个模板最多 10 个效果层。');
    for(const l of list){
      if(!l||!Object.hasOwn(names,l.role)||!Number.isFinite(l.amount)||l.amount<0||l.amount>1||!Number.isFinite(l.reach)||l.reach<.1||l.reach>2||!Number.isFinite(l.lean)||Math.abs(l.lean)>1||!l.source||'layers' in l.source)throw Error('效果层参数无效。');
      Atelier.check({...doc,style:l.source});
    }
  }
  function edges(g,row,l){
    const s=l.source;
    for(const [index,glyph] of row.glyphs.entries()){
      let seed=(s.seed+glyph.ch.codePointAt(0)*37+index*991)>>>0;
      const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
      const pts=profile(glyph.ch,g.font);
      for(let i=0;i<pts.length;i++){
        const [u,v]=pts[i],x=glyph.x+u,y=glyph.y+v,h=(6+rand()*32)*l.reach;
        const dx=h*l.lean+(rand()-.5)*h*.43;
        if(l.role==='fire'){
          const w=3+rand()*6,grad=g.createLinearGradient(x,y+3,x+dx,y-h);
          grad.addColorStop(0,'#fff6a8');grad.addColorStop(.27,'#ffb62f');grad.addColorStop(.68,s.accent);grad.addColorStop(1,s.accent+'12');
          g.fillStyle=grad;g.beginPath();g.moveTo(x-w,y+4);g.bezierCurveTo(x-w*1.6,y-h*.42,x+dx+w,y-h*.62,x+dx,y-h);
          g.bezierCurveTo(x+dx+w*1.4,y-h*.67,x+w*1.8,y-h*.29,x+w,y+4);g.fill();
        }else if(l.role==='smoke'){
          const r=h*.45+2,cx=x+dx,cy=y-h*.63;const grad=g.createRadialGradient(cx,cy,0,cx,cy,r);
          grad.addColorStop(0,s.accent+'40');grad.addColorStop(1,s.accent+'00');g.fillStyle=grad;g.fillRect(cx-r,cy-r,r*2,r*2);
        }else{
          g.strokeStyle=i%3?s.accent:s.light;g.lineWidth=l.role==='fiber'?.65:1.3;
          g.beginPath();g.moveTo(x,y+2);g.lineTo(x+dx*.5,y-h*.48);
          if(l.role==='frost'){g.moveTo(x+dx*.3-3,y-h*.34);g.lineTo(x+dx*.24,y-h*.22);g.lineTo(x+dx*.3+4,y-h*.36);}g.stroke();
        }
      }
    }
  }
  function under(g,row,l,paint,z,asc,desc){
    if(l.role==='face'||!l.amount)return;
    g.save();g.globalAlpha*=l.amount;const s=l.source;
    switch(l.role){
      case 'rim':paint(s.edge,Math.max(2,s.outline*2+3)*l.reach);break;
      case 'glow':g.shadowColor=s.accent;g.shadowBlur=16*l.reach*z;paint(s.accent,4*l.reach);break;
      case 'shadow':paint(s.shade,2,8*l.reach,9*l.reach);break;
      case 'ornament':if(Atelier.directions[s.kind])Atelier.ornament(g,s,row,asc,desc);break;
      default:edges(g,row,l);
    }g.restore();
  }
  Object.assign(Atelier,{layerNames:names,layer,validateLayers:validate,drawUnder:under});
})();
