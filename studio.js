'use strict';
(() => {
  const $=id=>document.getElementById(id),lib=Atelier.library;
  let doc=structuredClone(Atelier.defaults), page=0, pending=0, ticket=0, waiting=null;
  const fonts=new Map(),size=12;
  const groups=Array.from(new Set(lib.map(s=>s.kind)),k=>lib.filter(s=>s.kind===k));
  const ordered=Array.from({length:32},(_,i)=>groups.map(g=>g[i]).filter(Boolean)).flat();
  function message(v){$('status').textContent=v;}
  function family(){return fonts.get(doc.font.type+':'+doc.font.name)||doc.font.name;}
  function draw(){
    pending=0;
    try{
      const c=Atelier.render(doc,{fontFamily:family()}),p=$('preview');
      const g=p.getContext('2d');g.clearRect(0,0,p.width,p.height);g.drawImage(c,0,0);
      $('board').classList.toggle('grid',$('back').value==='grid');
      $('board').style.background=({white:'#fff',black:'#101010'})[$('back').value]||doc.style.bg;
      $('spec').textContent=doc.size+' PX   /   RGBA';$('familyName').textContent=doc.style.family+'   /   '+doc.style.id.toUpperCase();
      $('styleName').textContent=doc.style.name;Atelier.replica?.sync();
    }catch(e){message(e.message);}
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(draw);}
  const labels={size:'字号',slant:'倾角',spacing:'字距',wave:'起伏',depth:'立体深度',outline:'描边',density:'纹理密度',weight:'字重',seed:'纹理种子',accent:'主色',light:'高光',shade:'暗部',edge:'轮廓'};
  function params(){
    $('params').replaceChildren();
    for(const [key,title] of Object.entries(labels)){
      const target=key==='size'?doc:doc.style,range=key==='size'?[48,240]:Atelier.ranges[key];
      const label=document.createElement('label'),input=document.createElement('input'),val=document.createElement('output');
      label.append(title,val,input);input.setAttribute('aria-label',title);
      if(range){input.type='range';[input.min,input.max]=range;input.step=key==='weight'?100:1;val.value=target[key];}
      else input.type='color';
      input.value=target[key];input.oninput=()=>{target[key]=range?+input.value:input.value;if(range)val.value=input.value;schedule();};
      $('params').append(label);
    }
  }
  function sync(){
    $('copy').value=doc.text;$('font').value=doc.font.type==='system'?doc.font.name:doc.font.type;
    $('localRow').hidden=doc.font.type!=='local';$('fontInfo').textContent=doc.font.type==='system'?'':doc.font.name;
    $('fontName').value=doc.font.type==='local'?doc.font.name:'';params();schedule();cards();
  }
  function cards(){
    const q=$('search').value.trim(),cat=$('category').value,items=ordered.filter(s=>(!cat||s.family===cat)&&(s.name+s.family+s.id).includes(q));
    const pages=Math.ceil(items.length/size);page=Math.min(page,Math.max(0,pages-1));
    const box=$('cards');box.replaceChildren();
    for(const s of items.slice(page*size,(page+1)*size)){
      const b=document.createElement('button');b.className='card';b.setAttribute('aria-pressed',s.id===doc.style.id);
      const c=document.createElement('canvas');c.width=320;c.height=118;c.style.background=s.bg;
      const sample=Atelier.render({...Atelier.defaults,size:240,text:s.name,style:s},{width:320,height:118});
      c.getContext('2d').drawImage(sample,0,0);const footer=document.createElement('footer'),f=document.createElement('span');f.textContent=s.family;footer.append(s.name,f);b.append(c,footer);
      b.onclick=()=>{doc.style={...s};params();draw();cards();message('已应用「'+s.name+'」');};box.append(b);
    }
    $('count').textContent=items.length+' 款   /   '+(pages?page+1:0)+' of '+pages;$('prev').disabled=!page;$('next').disabled=page+1>=pages;
    if(!items.length)box.textContent='没有匹配的样式。';
  }
  for(const cat of new Set(lib.map(s=>s.family)))$('category').add(new Option(cat,cat));
  $('category').onchange=$('search').oninput=()=>{page=0;cards();};
  $('next').onclick=()=>{page++;cards();};$('prev').onclick=()=>{page--;cards();};
  $('copy').oninput=()=>{const lines=$('copy').value.split('\n');doc.text=lines.slice(0,8).join('\n');if(lines.length>8){$('copy').value=doc.text;message('最多支持 8 行。');}schedule();};
  $('back').onchange=schedule;$('reset').onclick=()=>{doc.style={...lib.find(s=>s.id===doc.style.id)};params();draw();message('已恢复当前样式的预设参数。');};
  async function bind(ref,source){
    const token=++ticket,alias='AtelierFont'+token;
    const face=await new FontFace(alias,source).load();if(token!==ticket)return false;
    document.fonts.add(face);fonts.set(ref.type+':'+ref.name,alias);Atelier.clearCache();return true;
  }
  $('font').onchange=()=>{
    ticket++;waiting=null;const v=$('font').value;$('localRow').hidden=v!=='local';
    if(v==='file'){$('fontFile').click();return;}
    if(v==='local'){$('fontName').focus();return;}
    doc.font={type:'system',name:v};sync();message('');
  };
  $('applyFont').onclick=async()=>{const name=$('fontName').value.trim();
    if(!name)return;
    try{const ref={type:'local',name};if(await bind(ref,'local('+JSON.stringify(name)+')')){doc.font=ref;sync();message('已加载安装字体。');}}
    catch{message('未找到此字体全名，可选择载入字体文件。');}
  };
  $('fontFile').oncancel=()=>{waiting=null;sync();};
  $('fontFile').onchange=async()=>{
    const file=$('fontFile').files[0];$('fontFile').value='';if(!file)return;
    const next=waiting;waiting=null;
    try{if(next&&file.name!==next.font.name)throw Error('作品需要的文件为 '+next.font.name);
      const ref={type:'file',name:file.name};if(!await bind(ref,await file.arrayBuffer()))return;
      if(next)doc=next;doc.font=ref;sync();message('字体已在本页加载。');}
    catch(e){sync();message('载入失败。'+e.message);}
  };
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);}
  $('save').onclick=()=>{download(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}),doc.style.name+'.json');message('已保存可编辑参数。');};
  $('openObj').onclick=()=>$('objFile').click();
  $('objFile').onchange=async()=>{
    const f=$('objFile').files[0];$('objFile').value='';if(!f)return;
    try{if(f.size>65536)throw Error('文件过大。');const next=Atelier.check(JSON.parse(await f.text())),ref=next.font;
      if(ref.type==='local'&&!fonts.has('local:'+ref.name)){if(!await bind(ref,'local('+JSON.stringify(ref.name)+')'))return;}
      if(ref.type==='file'&&!fonts.has('file:'+ref.name)){waiting=next;message('请选择作品引用的字体文件 '+ref.name);$('fontFile').click();return;}
      doc=next;Atelier.replica.remember(next);sync();message('已打开作品。');}
    catch(e){message('无法打开作品。'+e.message);}
  };
  $('png').onclick=async()=>{
    try{if(!doc.text.trim())throw Error('请先输入文字。');
      const c=Atelier.render(doc,{exportScale:+$('scale').value,fontFamily:family(),useCache:false}),blob=await new Promise(r=>c.toBlob(r));
      if(!blob)throw Error('浏览器未能编码图片。');download(blob,doc.style.name+'.png');message('已导出 '+c.width+' × '+c.height+' 透明 PNG。');}
    catch(e){message(e.message);}
  };
  Atelier.replica=Atelier.attachReplica({read:()=>doc,fontFamily:family});
  function saveTemplate(name){
    const snap=structuredClone(doc);snap.style.name=(name||doc.style.name).trim().slice(0,60)||'我的模板';
    Atelier.replica.remember(snap);
    download(new Blob([JSON.stringify(snap,null,2)],{type:'application/json'}),snap.style.name.replace(/[\\/:*?"<>|]/g,'_')+'.json');
    return snap.style.name;
  }
  Atelier.saveTemplate=saveTemplate;
  $('saveTemplate').onclick=()=>message('已保存「'+saveTemplate($('templateName').value)+'」。下次通过“打开作品”载入。');
  Atelier.attachConversation({read:()=>doc,apply:next=>{doc=next;sync();},fontFamily:family});
  const chosen=lib.find(p=>p.id===new URLSearchParams(location.search).get('id'));
  if(chosen){doc.style={...chosen};doc.text=chosen.name;}
  sync();
})();
