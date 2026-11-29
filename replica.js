'use strict';
(()=>{
  const $=id=>document.getElementById(id),lib=Atelier.library;
  const labels=Atelier.layerNames, roles=Object.keys(labels);
  const roleWords={fire:/火苗|火焰|燃烧|火舌|(?:把|的|加|减|去掉|移除)火|火减半|火弱/,face:/字面|金属|玻璃|材质/,glow:/外光|辉光|白光|霓虹|发光/,shadow:/投影|阴影/,rim:/外边|描边|轮廓/,smoke:/烟雾|烟气/,frost:/冰霜|冰晶/,fiber:/绒毛|毛绒|纤维/,ornament:/装饰|边饰/};
  function source(value){return lib.find(s=>s.id===value)||lib.find(s=>s.name===value)||lib.find(s=>s.family===value);}
  function roleSource(role,base){const defaults={fire:['foil','#fc5318'],glow:['neon','#d47bff'],smoke:['glass','#b6b6c4'],frost:['frost','#afdeff'],fiber:['stitch','#f7d5ad'],face:['chrome','#bacfe0'],rim:['print','#ed8055'],shadow:['ink','#433335'],ornament:['deco','#d8ad61']};
    const [kind,accent]=defaults[role];return {...(base||lib.find(s=>s.kind===kind)),...(base?{}:{accent})};}
  function validBox(x){return Array.isArray(x)&&x.length===4&&x.every(Number.isFinite)&&x[0]>=0&&x[1]>=0&&x[2]>.005&&x[3]>.005&&x[0]+x[2]<=1.001&&x[1]+x[3]<=1.001;}
  function stylePlan(plan,base){
    if(typeof plan!=='object'||!plan)throw Error('模型未返回制作配方。');
    const selected=source(plan.base)||lib.find(s=>s.kind===plan.base);
    const style={...(selected||base.style)};if(['flat','gradient'].includes(plan.finish))style.finish=plan.finish;else if(plan.finish==='preset')delete style.finish;
    if(plan.layers!==undefined){
      if(!Array.isArray(plan.layers)||plan.layers.length>10)throw Error('模型返回的图层无效。');
      style.layers=plan.layers.map(l=>{
        if(!Object.hasOwn(labels,l.role))throw Error('未支持的效果 '+l.role);
        const src=roleSource(l.role,source(l.source)||lib.find(s=>s.kind===l.source));if(/^#[a-f0-9]{6}$/i.test(l.color))src.accent=l.color;
        const layer=Atelier.layer(l.role,src,l.amount??1);layer.reach=l.reach??1;layer.lean=l.lean??.22;return layer;
      });
    }
    let doc=Atelier.patch({...base,style},plan.edits||{});
    if(['SimHei','SimSun','KaiTi','Microsoft YaHei','随样式'].includes(plan.font))doc.font={type:'system',name:plan.font};
    return Atelier.check(doc);
  }
  const schema='返回 JSON 对象 {base:系列英文 ID,finish:"flat|gradient|preset",font:"SimHei|SimSun|KaiTi|Microsoft YaHei",edits:{accent:"#rrggbb",light:"#rrggbb",edge:"#rrggbb",outline:0..10,depth:0..18,slant:-18..18,spacing:-8..22,weight:100..900},layers:[{role:"'+roles.join('|')+'",source:系列英文ID,color:"#rrggbb",amount:0..1,reach:0.1..2,lean:-1..1}],explanation:"用中文说明可做的部分与剩余差异"}。可用系列 '+[...new Set(lib.map(s=>s.kind))].join(',')+'。缺项保留。只输出 JSON。';
  async function vision(instruction,images){
    const model=$('model').value.trim();if(!model)throw Error('请在模型接口设置中填写可读图的模型 ID。');
    const content=[{type:'text',text:instruction},...images.map(c=>({type:'image_url',image_url:{url:Atelier.sampleImage(c,960,720).toDataURL('image/jpeg',.84)}}))];
    return Atelier.requestChat(Atelier.chatEndpoint($('endpoint').value),{model,messages:[{role:'user',content}]},$('apiKey').value.trim());
  }
  Atelier.attachReplica=function({read,fontFamily}){
    Atelier.activeFont=fontFamily;
    let image=null,box=null,manual=false,dirty=false,version=0,down=null,original='',savedCrop=null,stamp=0,ambiguities=[];
    const status=t=>{$('refStatus').textContent=t;};
    const samples=$('refSamples');
    function previewArea(){
      if(!image)return;const c=$('refImage');c.width=image.width;c.height=image.height;const g=c.getContext('2d');g.drawImage(image,0,0);
      if(box){const [x,y,w,h]=box;g.strokeStyle='#adff48';g.lineWidth=Math.max(2,c.width/240);g.strokeRect(x*c.width,y*c.height,w*c.width,h*c.height);}
    }
    function setImage(c){
      image=Atelier.sampleImage(c,1400,1100);box=null;manual=false;dirty=true;version++;original='';savedCrop=null;ambiguities=[];
      $('refOriginal').value='';$('refNew').value='';$('refRegions').replaceChildren();$('refBody').hidden=false;samples.hidden=true;previewArea();
      status('已载入。可直接在聊天里描述目标；离线试做请填原字，必要时在图上拖框。');
    }
    $('refDemo').onclick=()=>{stamp++;setImage(Atelier.posterExample());$('refOriginal').value='烈焰';$('refNew').value='年度盛典';
      box=[.31,.19,.38,.52];manual=true;previewArea();status('示例已选中标题。可说“复刻火焰，换成年度盛典”。');};
    $('refFile').onchange=async()=>{
      const f=$('refFile').files[0];$('refFile').value='';if(!f)return;const token=++stamp;
      try{const b=await createImageBitmap(f);if(token===stamp)setImage(b);b.close();}catch{status('图片无法解码，请使用 PNG、JPEG 或 WebP。');}
    };
    $('refClear').onclick=()=>{stamp++;version++;image=null;savedCrop=null;dirty=false;$('refBody').hidden=true;status('');};
    function point(e){const r=$('refImage').getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))];}
    $('refImage').onpointerdown=e=>{down=point(e);e.target.setPointerCapture(e.pointerId);};
    $('refImage').onpointerup=e=>{if(!down)return;const [x,y]=point(e),b=[Math.min(x,down[0]),Math.min(y,down[1]),Math.abs(x-down[0]),Math.abs(y-down[1])];down=null;if(validBox(b)){box=b;manual=true;dirty=true;version++;previewArea();status('已限定目标区域。');}};
    $('refNew').oninput=()=>{dirty=true;version++;};
    $('refOriginal').oninput=()=>{dirty=true;version++;};
    function drawCompare(id,c,bg){const out=$(id),g=out.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,out.width,out.height);const z=Math.min(out.width/c.width,out.height/c.height);g.drawImage(c,(out.width-z*c.width)/2,(out.height-z*c.height)/2,c.width*z,c.height*z);}
    function sync(){
      const doc=read(),list=doc.style.layers||[];$('stack').textContent=list.length?list.map(l=>labels[l.role]+' '+Math.round(l.amount*100)+'%').join('  ·  '):'基础样式';
      if(!savedCrop||!original)return;
      drawCompare('refTrial',Atelier.alignedTrial(savedCrop,Atelier.render({...doc,text:original},{width:420,height:160,fontFamily:fontFamily()})),doc.style.bg);
    }
    async function fit(q){
      const token=version,initial=JSON.stringify(read()),online=$('mode').value==='online';
      const current=()=>{if(version!==token||initial!==JSON.stringify(read()))throw Error('图片或作品已更改，请重新试做。');};
      let word=q.match(/(?:原文|原字|样稿文字)(?:是|为)?[「“‘"']([^」”’"']+)[」”’"']/)?.[1]||$('refOriginal').value.trim(),region=box,explanation='',checks=0;
      const replacement=q.match(/(?:换成|换为|改成|替换成)[“「‘"']([^”」’"']+)[”」’"']/)?.[1]||q.match(/(?:换成|换为|替换成)([^，。；、\n]{1,80})/)?.[1]?.trim()||$('refNew').value.trim();
      if(online&&!manual){
        status('正在定位图片中的文字…');
        const result=await vision('根据用户指令定位要复刻的标题。用户说：'+q+'。已指定原文：'+word+'。返回 {"targets":[{"text":"原文","box":[左,上,宽,高]}]}，坐标均为0到1。目标明确仅给一个，确实歧义给最多三个，框含字效。',[image]);current();
        const targets=(Array.isArray(result.targets)?result.targets:[]).filter(t=>validBox(t?.box)&&typeof t?.text==='string'&&t.text.trim()).slice(0,3);
        if(!targets.length)throw Error('没有定位到文字。可拖框并填写原字后重试。');
        if(targets.length>1){ambiguities=targets;if(replacement)$('refNew').value=replacement;$('refRegions').replaceChildren();targets.forEach((t,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+t.text;b.onclick=()=>chooseRegion(i);$('refRegions').append(b);});return {message:'图中有多处候选：'+targets.map((t,i)=>(i+1)+'「'+t.text+'」').join('，')+'。请说“复刻第一个”或点击目标。'};}
        region=targets[0].box;word=word||targets[0].text;
      }
      if(online&&!word){const r=await vision('识别图中目标文字。返回 {"text":"原文"}。',[Atelier.cropImage(image,region||[0,0,1,1])]);current();word=typeof r.text==='string'?r.text.trim():'';}
      if(!word)throw Error('离线试做需要原字。请在样稿下填写，或启用支持图片的模型自动识别。');
      Atelier.check({...read(),text:word});region=region||Atelier.signature(image).box;
      const ref=Atelier.cropImage(image,region),sig=Atelier.signature(ref);
      status('正在用原文试排并比较字形与颜色…');await new Promise(r=>setTimeout(r,20));current();
      let best=Atelier.localFit(read(),word,ref,q),note='离线拟合比较了字形、配色、描边与字距。';
      if(online){
        status('正在分析选区并生成制作配方…');
        let plan=await vision('分析样稿中「'+word+'」的配方。用户需求：'+q+'。'+schema,[ref]);current();
        let candidate=Atelier.evaluate(stylePlan(plan,best.doc),word,sig);best=Atelier.bestOf(best,candidate);
        if(best===candidate)explanation=String(plan.explanation||'');
        for(let i=0;i<2;i++){
          status('正在对照样稿与原字试做，第 '+(i+1)+' 轮…');
          const trial=Atelier.alignedTrial(ref,best.img);
          try{plan=await vision('图一是目标，图二是本轮试做。仅调整有差异部分，可返回 {"done":true}。当前配方 '+JSON.stringify(best.doc.style)+'。要求 '+q+'。'+schema,[ref,trial]);current();checks++;if(plan.done)break;
            candidate=Atelier.evaluate(stylePlan(plan,best.doc),word,sig);if(candidate.loss>=best.loss)break;best=candidate;explanation=String(plan.explanation||'');
          }catch(e){current();explanation+=' 后续对照中止：'+e.message;break;}
        }note='视觉模型对照 '+checks+' 轮，保留字形、长宽比与前景色综合误差最低的试做。';
      }
      current();const next=structuredClone(best.doc);next.text=replacement||read().text;next.style.name='样稿 · '+word.slice(0,20);Atelier.check(next);
      original=word;box=region;savedCrop=ref;dirty=false;$('refOriginal').value=word;previewArea();drawCompare('refTarget',ref,sig.bg);samples.hidden=false;
      status(note+' 原图背景复杂时，误差仅供选款。');return {doc:next,message:note+' 原字「'+word+'」，换字「'+next.text+'」。'+explanation};
    }
    function chooseRegion(i){const t=ambiguities[i];if(!t)throw Error('没有这一处候选。');box=t.box;manual=true;$('refOriginal').value=t.text;ambiguities=[];$('refRegions').replaceChildren();dirty=true;version++;previewArea();Atelier.sendStudio('试做样稿');}
    const stored=new Map();
    function remember(doc){const snap=structuredClone(doc.style);stored.set(snap.name,snap);refreshSources();}
    function refreshSources(){const options=$('layerList');options.replaceChildren();for(const s of [...stored.values(),...lib]){const o=document.createElement('option');o.value=stored.has(s.name)?s.name:s.id;o.label=s.family+' · '+s.name;options.append(o);}}
    refreshSources();for(const [k,n] of Object.entries(labels))$('layerRole').add(new Option(n,k));
    function resolve(value){return stored.get(value)||source(value);}
    function add(doc,role,src,amount=1){
      const next=structuredClone(doc),own=src?.layers?.filter(l=>l.role===role);
      const additions=own?.length?structuredClone(own):[Atelier.layer(role,roleSource(role,src),amount)];
      if(role==='ornament'&&!Atelier.directions[additions[0].source.kind])throw Error('这个系列没有独立装饰，可提取字面或外光。');
      next.style.layers=[...(next.style.layers||[]),...additions];return Atelier.check(next);
    }
    function editLayer(doc,role,q){
      const next=structuredClone(doc),list=next.style.layers||[];let idx=list.findLastIndex(l=>l.role===role);if(idx<0)return null;
      const l=list[idx];
      if(/撤掉|去掉|移除|删除|不要/.test(q))list.splice(idx,1);
      else if(/向右|向左/.test(q))l.lean=/向左/.test(q)?-.65:.65;
      else if(/矮|短|高一点|长一点/.test(q))l.reach=Math.max(.1,Math.min(2,l.reach+(/矮|短/.test(q)?-.25:.25)));
      else l.amount=Math.max(0,Math.min(1,/半/.test(q)?l.amount*.5:/强|亮|增加|加强/.test(q)?l.amount+.2:l.amount-.2));
      return next;
    }
    async function command(q,choices=[]){
      const pick=q.match(/复刻第([一二三123])/);if(pick&&ambiguities.length){const i='一二三'.includes(pick[1])?'一二三'.indexOf(pick[1]):Number(pick[1])-1;const t=ambiguities[i];if(!t)throw Error('没有这一处候选。');box=t.box;manual=true;$('refOriginal').value=t.text;ambiguities=[];$('refRegions').replaceChildren();}
      if(image&&(dirty||/再.*拟合|重新复刻|试做样稿/.test(q)))return fit(q);
      const d=read();
      const pair=q.match(/第([一二三四1234])(?:个|款|种).*?(字面|基底|字形).*?第([一二三四1234])(?:个|款|种).*?(火|辉光|外光|霓虹|装饰|描边|轮廓|材质|字面)/);
      if(pair){const idx=c=>'一二三四'.includes(c)?'一二三四'.indexOf(c):Number(c)-1;
        const a=choices[idx(pair[1])],b=choices[idx(pair[3])];if(!a||!b)throw Error('请先取得候选方案，或在样式叠加里指定第二种样式。');
        const role=roles.find(k=>roleWords[k].test(pair[4]))||(/火/.test(pair[4])?'fire':'face');
        return {doc:add({...d,style:{...a}},role,b),message:'已用「'+a.name+'」做基底，叠加「'+b.name+'」的'+labels[role]+'。'};
      }
      const srcText=$('layerSource').value.trim(),ui=q.startsWith('提取样式部件 '),role=ui?$('layerRole').value:roles.find(k=>k!=='face'&&roleWords[k].test(q))||(/金属|玻璃|字面/.test(q)?'face':null);
      if(role&&!ui&&/减半|减弱|弱一点|淡一点|加强|移除|去掉|撤掉|删除|矮一点|高一点|向左|向右/.test(q)){
        const next=editLayer(d,role,q);if(next)return {doc:next,message:'已单独调整'+labels[role]+'层。'};
      }
      if(ui||role&&/叠|加上|加一点|加一层|加金属|换成金属|加火|加外光|加霓虹/.test(q)){
        let src=ui?resolve(srcText):[...stored.values(),...lib].find(s=>q.includes(s.name)||q.includes(s.family));
        if(ui&&srcText&&!src)throw Error('未找到来源样式，请从列表选择。');
        if(!ui&&role==='face'&&!src&&/玻璃/.test(q))src=source('glass-1');
        const next=add(d,role,src);return {doc:next,message:'已叠加'+labels[role]+'，基底为「'+d.style.name+'」。'};
      }
      if(/混合|混一下|组合一下/.test(q)&&srcText){const src=resolve(srcText);if(!src)throw Error('请先选第二种样式。');
        const items=['face','glow','rim'].map(r=>({...add(d,r,src).style,name:d.style.name+'＋'+src.name+'·'+labels[r]}));return {items,message:'三种组合方向'};}
      if(savedCrop&&$('mode').value==='online'&&/样稿|参考图|太整齐|不够像|更接近|不像/.test(q)){
        const trial=Atelier.render({...d,text:original},{width:480,height:180,fontFamily:fontFamily()});
        const snapshot=JSON.stringify(d),v=version,plan=await vision('图一是样稿，图二是现版。按照用户反馈只改相关部分：'+q+'，当前 '+JSON.stringify(d.style)+'。'+schema,[savedCrop,trial]);
        if(snapshot!==JSON.stringify(read())||v!==version)throw Error('作品或样稿已更改，请重试。');
        return {doc:stylePlan(plan,d),message:String(plan.explanation||'已根据参考图调整。')};
      }
      return null;
    }
    function operations(doc,ops){
      if(!Array.isArray(ops)||ops.length>10)throw Error('模型返回的分层指令无效。');
      let next=structuredClone(doc);
      for(const op of ops){
        if(!Object.hasOwn(labels,op.role)||!['add','update','remove'].includes(op.action))throw Error('未知图层操作。');
        if(op.action==='add')next=add(next,op.role,resolve(op.source)||lib.find(s=>s.kind===op.source));
        const ls=next.style.layers||[],i=ls.findLastIndex(l=>l.role===op.role);if(i<0)throw Error('模板中没有'+labels[op.role]+'层。');
        if(op.action==='remove'){ls.splice(i,1);continue;}
        for(const k of ['reach','lean','amount'])if(op[k]!==undefined)ls[i][k]=op[k];
        if(op.color!==undefined){if(!/^#[a-f0-9]{6}$/i.test(op.color))throw Error('图层颜色无效。');ls[i].source.accent=op.color;}
      }return Atelier.check(next);
    }
    $('layerAdd').onclick=()=>Atelier.sendStudio('提取样式部件 '+labels[$('layerRole').value]+' '+($('layerSource').value||'默认'));
    $('mixIdeas').onclick=()=>Atelier.sendStudio('组合一下');
    $('fitButton').onclick=()=>Atelier.sendStudio('试做样稿');
    return {command,sync,remember,operations};
  };
})();

