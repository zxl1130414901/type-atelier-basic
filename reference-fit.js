'use strict';
(()=>{
  function canvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
  function sample(image,width=256,height=144){
    const z=Math.min(width/image.width,height/image.height,1),c=canvas(image.width*z,image.height*z);
    c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c;
  }
  function crop(image,box){
    const [x,y,w,h]=box,c=canvas(image.width*w,image.height*h);
    c.getContext('2d').drawImage(image,x*image.width,y*image.height,w*image.width,h*image.height,0,0,c.width,c.height);return c;
  }
  function signature(image,transparent=false){
    const c=sample(image,200,120),w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data;
    const colors=[[],[],[]];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(x>1&&y>1&&x<w-2&&y<h-2)continue;for(let k=0;k<3;k++)colors[k].push(p[(y*w+x)*4+k]);}
    const bg=colors.map(v=>v.sort((a,b)=>a-b)[v.length>>1]),hist=new Map();
    let x0=w,y0=h,x1=0,y1=0,count=0;
    const mask=new Uint8Array(w*h);
    for(let i=0;i<w*h;i++){const j=i*4;
      if(transparent?p[j+3]<32:p[j+3]<32||Math.hypot(p[j]-bg[0],p[j+1]-bg[1],p[j+2]-bg[2])<60)continue;
      mask[i]=1;count++;const x=i%w,y=Math.floor(i/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
      const key=(p[j]>>4)*256+(p[j+1]>>4)*16+(p[j+2]>>4);hist.set(key,(hist.get(key)||0)+1);
    }
    if(!count){x0=y0=0;x1=w-1;y1=h-1;}
    const sw=x1-x0+1,sh=y1-y0+1,grid=new Float32Array(48*32*4);
    for(let v=0;v<32;v++)for(let u=0;u<48;u++){
      const index=(y0+Math.floor((v+.5)*sh/32))*w+x0+Math.floor((u+.5)*sw/48),j=(v*48+u)*4;
      if(mask[index]){grid[j]=1;for(let k=1;k<4;k++)grid[j+k]=p[index*4+k-1]/255;}
    }
    const palette=[...hist].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n])=>'#'+[n>>8,n>>4&15,n&15].map(v=>(v*16+8).toString(16).padStart(2,'0')).join(''));
    function inkAt(lo,hi){
      const samples=[];for(let y=Math.floor(y0+lo*(sh-1));y<=y0+hi*(sh-1);y++)for(let x=x0;x<=x1;x++){
        const i=y*w+x;if(mask[i])samples.push([p[i*4],p[i*4+1],p[i*4+2]]);
      }
      samples.sort((a,b)=>(a[0]+2*a[1]+a[2])-(b[0]+2*b[1]+b[2]));
      const rgb=samples[Math.floor(samples.length*.60)];return rgb?'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''):palette[0];
    }
    return {upper:inkAt(.22,.48),lower:inkAt(.69,.98),grid,aspect:sw/sh,palette,box:[x0/w,y0/h,sw/w,sh/h],bg:'#'+bg.map(v=>v.toString(16).padStart(2,'0')).join('')};
  }
  function difference(a,b){let sum=0,union=0;for(let j=0;j<a.grid.length;j+=4){
    if(!(a.grid[j]||b.grid[j]))continue;union++;sum+=Math.abs(a.grid[j]-b.grid[j])*.65;
    for(let k=1;k<4;k++)sum+=Math.abs(a.grid[j+k]-b.grid[j+k])*.35/3;
  }return sum/Math.max(1,union)+Math.min(1,Math.abs(Math.log(a.aspect/b.aspect)))*.15;}
  function evaluate(doc,text,target,fontFamily){
    const img=Atelier.render({...doc,text,size:220},{width:480,height:200,useCache:false,fontFamily});
    return {doc,img,loss:difference(target,signature(img,true))};
  }
  function bestOf(best,candidate){return !best||candidate.loss<best.loss?candidate:best;}
  function localFit(base,text,ref,hint){
    const sig=signature(ref),[accent='#ffe09b',edge='#482b36',light='#fff2da']=sig.palette;let best=null;
    const metal=Atelier.library.find(s=>s.kind==='chrome'),plain={...metal,form:'relief',accent,edge,shade:edge,light,bg:sig.bg,spacing:0,depth:0,outline:0,finish:'flat'};
    const fire=Atelier.layer('fire',{...metal,accent:'#fa5418'});
    const shaded={...plain,finish:'gradient',accent:sig.lower||accent,light:sig.upper||light,edge:sig.lower||edge};
    const variants=[shaded,{...shaded,outline:1,layers:[fire]},plain,{...plain,finish:'gradient'},{...plain,outline:3,depth:3},{...metal,accent,bg:sig.bg},{...plain,layers:[fire]}];
    for(const font of [base.font,{type:'system',name:'SimHei'},{type:'system',name:'KaiTi'},{type:'system',name:'SimSun'}]){
      for(const style of variants){if(/火|燃烧/.test(hint)&&!style.layers)continue;
        const d={...base,font,style:{...style,name:'样稿初拟'}};best=bestOf(best,evaluate(d,text,sig,font===base.font?Atelier.activeFont?.():undefined));}
    }
    const start=best.doc;
    for(const spacing of [-5,4,12])for(const outline of [0,2,5]){
      best=bestOf(best,evaluate({...start,style:{...start.style,spacing,outline}},text,sig,start.font===base.font?Atelier.activeFont?.():undefined));
    }
    return best;
  }
  function alignedTrial(ref,img){
    const a=signature(ref),b=signature(img,true),out=canvas(ref.width,ref.height),g=out.getContext('2d');
    const [ax,ay,aw,ah]=a.box,[bx,by,bw,bh]=b.box;
    const z=Math.min(aw*ref.width/(bw*img.width),ah*ref.height/(bh*img.height));
    g.fillStyle=a.bg;g.fillRect(0,0,out.width,out.height);
    g.drawImage(img,(ax+aw/2)*ref.width-(bx+bw/2)*img.width*z,(ay+ah/2)*ref.height-(by+bh/2)*img.height*z,img.width*z,img.height*z);return out;
  }
  Object.assign(Atelier,{alignedTrial,referenceCanvas:canvas,sampleImage:sample,cropImage:crop,signature,evaluate,bestOf,localFit});
})();
