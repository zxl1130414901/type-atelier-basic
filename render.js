'use strict';
(() => {
  const cache = new Map(), tiles = new Map();
  let bytes = 0;
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function remember(key,c){
    const cost=c.width*c.height*4;
    if(cost>32*1024*1024)return;
    cache.set(key,c);bytes+=cost;
    while(bytes>32*1024*1024 || cache.size>120){
      const k=cache.keys().next().value, old=cache.get(k);
      bytes-=old.width*old.height*4;cache.delete(k);
    }
  }
  const ranges={slant:[-18,18],spacing:[-8,22],wave:[0,14],depth:[0,18],outline:[0,10],density:[1,5],weight:[100,900],seed:[1,10000]};
  function check(obj){
    if(!obj || obj.version!==1 || typeof obj.text!=='string'||obj.text.length>200||obj.text.split('\n').length>8)throw Error('文字上限为 200 个 UTF-16 单元、8 行。');
    if(obj.style?.layers!==undefined)Atelier.validateLayers(obj.style.layers,obj);
    const s=obj.style, base=Atelier.library.find(x=>x.id===s?.id);
    if(!base || !Atelier.library.some(x=>x.form===s.form)||!Atelier.library.some(x=>x.kind===s.kind))throw Error('未知的材质或造型。');
    if(s.stretch!==undefined&&(!Number.isFinite(s.stretch)||s.stretch<.6||s.stretch>1.4))throw Error('字面宽度超出范围');
    for(const [key,[lo,hi]] of Object.entries(ranges))if(!Number.isFinite(s[key])||s[key]<lo||s[key]>hi)throw Error('参数超出范围 '+key);
    for(const key of ['light','accent','edge','shade','bg'])if(!/^#[a-f\d]{6}$/i.test(s[key]))throw Error('颜色格式错误。');
    if(!['system','local','file'].includes(obj.font?.type)||typeof obj.font.name!=='string'||!obj.font.name.trim()||obj.font.name.length>180||!Number.isFinite(obj.size)||obj.size<48||obj.size>240)throw Error('字体或字号无效。');
    return obj;
  }
  function surface(ctx,s,scale){
    const n=Math.max(1,Math.ceil(scale)), step= Math.max(5,Math.round(20/(0.75+s.density*.32)));
    const key=[s.kind,s.form,s.light,s.edge,s.seed,step,n].join('/');
    let tile=tiles.get(key);
    if(!tile){
      const side=step*2;tile=canvas(side*n,side*n);const t=tile.getContext('2d');t.scale(n,n);
      let seed=s.seed;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
      const line=(x,y,u,v,color,width=1)=>{t.beginPath();t.moveTo(x,y);t.lineTo(u,v);t.strokeStyle=color;t.lineWidth=width;t.stroke();};
      const dot=(x,y,r,color)=>{t.fillStyle=color;t.beginPath();t.arc(x,y,r,0,Math.PI*2);t.fill();};
      const a=s.light+'a8', b=s.edge+'80';
      if(['print','candy'].includes(s.kind)){dot(step*.5,step*.5,step*(s.kind==='print'?.18:.12),a);dot(step*1.5,step*1.5,step*.16,a);}
      if(['ink','foil','paper'].includes(s.kind)){for(let j=0;j<35;j++){let x=rand()*side,y=rand()*side;line(x,y,x+rand()*(s.kind==='ink'?12:3),y-1,b,.85);}}
      if(s.kind==='tile'){for(let j=0;j<2;j++){let x=j*step;t.fillStyle=j?a:b;t.beginPath();t.moveTo(x,0);t.lineTo(x+step,step);t.lineTo(x,step*2);t.fill();}line(0,step,side,step,a,1);}
      if(s.kind==='pixel'){line(0,step,side,step,b,2);t.fillStyle=a;t.fillRect(2,1,step*.6,2);}
      if(s.kind==='stitch'){for(let j=-side;j<side*2;j+=4){line(j,0,j-side,side,b,.8);line(j,0,j+side,side,a,.8);}}
      if(s.kind==='dash'){line(0,step,side,step,b,2);line(0,step+3,step,step+3,a,1);}
      if(s.kind==='glass'||s.form==='hatch'){for(let j=-side;j<side*2;j+=step){line(j,0,j-side,side,s.light+'55',s.kind==='glass'?3:1.5);}}
      if(Atelier.directions[s.kind])Atelier.inkTile(t,s,step);
      tiles.set(key,tile);if(tiles.size>48)tiles.delete(tiles.keys().next().value);
    }
    const p=ctx.createPattern(tile,'repeat');p.setTransform(new DOMMatrix().scale(1/n));return p;
  }
  function render(obj, options={}){
    check(obj);
    let {width=1000,height=380,exportScale=0,useCache=true,fontFamily=obj.font.name}=options;
    const key=JSON.stringify([obj,width,height,exportScale,fontFamily]);
    if(useCache&&cache.has(key)){const c=cache.get(key);cache.delete(key);cache.set(key,c);return c;}
    const s=obj.style, meas=canvas(1,1).getContext('2d');
    fontFamily=fontFamily==='随样式'?(Atelier.directions[s.kind]?.face||'Microsoft YaHei'):fontFamily;
    const stretch=s.stretch||1, artistic=!!Atelier.directions[s.kind];
    const font=s.weight+' 100px '+JSON.stringify(fontFamily)+', "Microsoft YaHei", sans-serif';meas.font=font;
    const shear=Math.tan(s.slant*Math.PI/180);
    const rows=obj.text.split('\n').map(line=>{
      const chars=Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(line),a=>a.segment);
      let x=0,min=0,max=0,asc=0,desc=0;
      const glyphs=chars.map((ch,i)=>{const m=meas.measureText(ch), at=x;
        min=Math.min(min,x-m.actualBoundingBoxLeft);max=Math.max(max,x+m.actualBoundingBoxRight);
        asc=Math.max(asc,m.actualBoundingBoxAscent);desc=Math.max(desc,m.actualBoundingBoxDescent);
        x+=m.width+s.spacing;return {ch,x:at,y:s.form==='step'?(i%3-1)*s.wave:Math.sin(i*1.8)*s.wave};});
      return {glyphs,min,w:Math.max(1,max-min),asc,desc};
    });
    const ascend=Math.max(86,...rows.map(r=>r.asc)), descend=Math.max(15,...rows.map(r=>r.desc));
    const layers=s.layers||[];
    const addedPad=layers.length?Math.ceil(12+Math.max(...layers.map(l=>48*l.reach*Math.max(1,stretch)))):0;
    const pad= addedPad+Math.ceil((artistic?47:16)+s.wave+s.depth+s.outline+Math.abs(shear)*(ascend+descend)+(s.kind==='neon'?16:0));
    const lineH=addedPad+ascend+descend+2*s.wave+(artistic?52:22);
    const logicalW=Math.max(...rows.map(r=>r.w*stretch))+pad*2,logicalH=lineH*(rows.length-1)+ascend+descend+pad*2;
    const z=exportScale?obj.size/100*exportScale:Math.min(width/logicalW,height/logicalH,obj.size/100*width/850);
    const w=exportScale?Math.ceil(logicalW*z):width,h=exportScale?Math.ceil(logicalH*z):height;
    if(w>16384||h>16384||w*h>32e6)throw Error('输出超过 16384 像素边长或 3200 万像素，请降低倍率或分行。');
    const c=canvas(w,h),g=c.getContext('2d');g.translate(w/2,(h-logicalH*z)/2+pad*z);g.scale(z,z);
    rows.forEach((row,ri)=>{
      g.save();g.translate((-row.w/2-row.min)*stretch,ascend+ri*lineH);g.scale(stretch,1);g.transform(1,0,shear,1,0,0);
      g.font=font;g.lineJoin='round';g.lineCap='round';
      function paint(fill,strokeWidth=0,dx=0,dy=0){
        if(strokeWidth){g.strokeStyle=fill;g.lineWidth=strokeWidth;}else g.fillStyle=fill;
        for(const a of row.glyphs)g[strokeWidth?'strokeText':'fillText'](a.ch,a.x+dx,a.y+dy);
      }
      if(artistic)Atelier.ornament(g,s,row,ascend,descend);
      for(const l of layers)Atelier.drawUnder(g,row,l,paint,z,ascend,descend);
      function gradient(s){
      const stops={
        chrome:[[0,s.edge],[.18,s.accent],[.39,s.light],[.47,s.shade],[.49,s.edge],[.57,s.accent],[.82,s.light],[1,s.shade]],
        foil:[[0,s.shade],[.22,s.light],[.39,s.accent],[.52,s.shade],[.72,s.accent],[.87,s.light],[1,s.shade]],
        glass:[[0,s.light],[.33,s.accent+'de'],[.49,s.light+'dd'],[.51,s.shade+'bb'],[.82,s.accent+'b0'],[1,s.light]],
        candy:[[0,s.light],[.18,s.accent],[.43,s.light],[.49,s.accent],[.85,s.accent],[1,s.shade]],
        neon:[[0,s.light],[.5,s.accent],[1,s.light]]
      };
      const grad=g.createLinearGradient(0,-ascend,s.kind==='foil'?40:0,descend);
      (stops[s.kind]||[[0,s.light],[.12,s.accent],[.86,s.accent],[1,s.shade]]).forEach(([v,k])=>grad.addColorStop(v,k));
      return grad;
      }
      if(s.kind==='neon'){g.shadowColor=s.accent;g.shadowBlur=10*z;paint(s.accent,3+s.outline);g.shadowBlur=0;}
      for(let d=Math.ceil(s.depth);d>0;d--){let col=s.edge;
        if(s.kind==='paper'||s.form==='echo')col=d%5<2?s.shade:s.edge;
        if(s.kind==='print')col=d>s.depth*.48?s.accent:s.shade;
        paint(col,Math.max(.6,s.outline*2),d*.8,d);
      }
      if(s.outline)paint(s.edge,s.outline*2);
      if(s.outline&&['inline','plaque'].includes(s.form))paint(s.light,s.outline*1.15);
      if(['glass','foil','chrome','neon','candy'].includes(s.kind))paint(s.light,1.35,0,-.8);
      function finish(s){
      if(s.finish==='flat'){paint(s.accent);return;}
      if(s.finish==='gradient'){const blend=g.createLinearGradient(0,-ascend,0,descend);blend.addColorStop(0,s.light);blend.addColorStop(1,s.accent);paint(blend);return;}
      if(s.form==='hollow'){paint(s.bg);paint(s.accent,Math.max(.8,s.outline));}else paint(gradient(s));
      if(s.kind==='neon'){paint(s.bg);paint(s.light,1);}
      if(['print','glass','ink','paper','pixel','candy','stitch','foil','dash','tile'].includes(s.kind)||s.form==='hatch'||(artistic&&s.form!=='hollow'))paint(surface(g,s,Math.min(6,z)));
      if(s.kind==='stitch'){g.setLineDash([2,3]);paint(s.light,1.5);g.setLineDash([]);}
      if(s.form==='split'||s.kind==='dash'){
        g.save();g.beginPath();g.rect(row.min-15,-ascend*.48,row.w+30,5);g.clip();paint(s.edge,0,0,0);paint(s.light,0,3,0);g.restore();
      }
      }
      finish(s);
      for(const l of layers){if(l.role==='face'&&l.amount){g.save();g.globalAlpha=l.amount;finish(l.source);g.restore();}}
      g.restore();
    });
    if(useCache)remember(key,c);return c;
  }
  Object.assign(Atelier,{render,check,ranges,clearCache(){cache.clear();bytes=0;}});
})();
