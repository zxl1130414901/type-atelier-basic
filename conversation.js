'use strict';
Atelier.attachConversation=function({read,apply,fontFamily}){
  const $=id=>document.getElementById(id);
  let candidateSizes=[],candidates=[],lastBrief='',batch=0,previous=null,after='',lastAction='',running=false;
  const log=$('chatLog'),history=[],storageKey='atelier.conversation.v1';
  let pending=null;
  function save(){
    try{sessionStorage.setItem(storageKey,JSON.stringify({history,lastBrief,batch,lastAction,draft:$('prompt').value}));}catch{}
  }
  function addMessage(record,forceScroll=false){
    const pinned=forceScroll||log.scrollHeight-log.scrollTop-log.clientHeight<50;
    $('welcome').hidden=true;
    const turn=document.createElement('article'),label=document.createElement('span'),body=document.createElement('div'),p=document.createElement('p');
    turn.className='chat-turn '+record.role;label.className='speaker';label.textContent=record.role==='user'?'你':'设计助手';
    body.className='bubble';p.textContent=record.text;
    if(record.role==='assistant'){const old=$('reply');if(old)old.removeAttribute('id');p.id='reply';}
    body.append(p);turn.append(label,body);log.append(turn);
    if(record.items)drawChoices(body,record);
    if(pinned)log.scrollTop=log.scrollHeight;
    return turn;
  }
  function append(record){
    if(pending){pending.remove();pending=null;}
    history.push(record);addMessage(record,record.role==='user');save();
  }
  const say=text=>append({role:'assistant',text});
  function commit(next){
    previous=structuredClone(read());apply(next);after=JSON.stringify(next);$('undoChange').disabled=false;
  }
  function undo(){
    if(!previous||JSON.stringify(read())!==after){say('当前作品已有其他修改。仅可撤销最近一次未被覆盖的对话操作。');return;}
    apply(previous);previous=null;$('undoChange').disabled=true;say('已撤销上一步。');
  }
  function select(i,edits={},items=candidates,sizes=candidateSizes){
    if(!items[i])throw Error('请先描述场景，再选择列表中的方案。');
    const next=Atelier.patch({...read(),size:sizes[i]??read().size,style:{...items[i]}},edits);commit(next);
    say('已采用第 '+(i+1)+' 款「'+next.style.family+' · '+next.style.name+'」。'+describe(edits,next));
  }
  function describe(edits,obj){const labels={size:'字号',depth:'立体深度',outline:'描边',accent:'主色',edge:'轮廓色',shade:'暗部',light:'高光',stretch:'字宽',spacing:'字距',weight:'字重',wave:'起伏',density:'纹理密度',slant:'倾角',seed:'种子'};
    return Object.keys(edits).map(k=>labels[k]+' '+(k==='size'?obj.size:obj.style[k])).join('，');}
  function show(items,label){
    candidates=items;
    const {text,size,font}=read();
    append({role:'assistant',text:label+' · '+items.length+' 个方案，点击试用，或说“选第二款”。',items,sizes:[...candidateSizes],sample:{text:text||'字造所',size,font:{...font}},face:fontFamily()});
    $('another').disabled=!items.length;
  }
  function drawChoices(body,record){
    const box=document.createElement('div');box.className='choices';body.append(box);
    record.items.forEach((s,i)=>{
      const b=document.createElement('button');b.className='choice';
      const c=Atelier.render({...Atelier.defaults,...record.sample,size:record.sizes[i]??record.sample.size,style:s},{width:340,height:110,fontFamily:record.face});
      const thumb=document.createElement('canvas');thumb.width=c.width;thumb.height=c.height;thumb.getContext('2d').drawImage(c,0,0);thumb.style.background=s.bg;
      const name=document.createElement('strong');name.textContent=(i+1)+' · '+s.family;
      const details=document.createElement('span');details.textContent=s.name;b.append(thumb,name,details);
      b.onclick=()=>{if(running)return;append({role:'user',text:'选用「'+s.family+' · '+s.name+'」'});select(i,{},record.items,record.sizes);};box.append(b);
    });
  }
  async function online(q){
    const endpoint=Atelier.chatEndpoint(document.getElementById('endpoint').value);
    const key=$('apiKey').value.trim(),model=$('model').value.trim();if(!model)throw Error('请填写模型名。');
    const catalog=[...new Map(Atelier.library.map(s=>[s.kind,[s.kind,s.family]])).values()];
    const body={model,messages:[{role:'system',content:'你是中文艺术字设计师。只返回一个 JSON 对象。推荐场景时返回 {"kinds":["材质英文ID",...],"label":"简短理由","edits":{}}，选3至4个不同家族。微调当前作品时返回 {"edits":{"outline":2}}，值为绝对值。可用 size 48..240, depth 0..18, outline 0..10, spacing -8..22, weight 100..900, slant -18..18, stretch 0.6..1.4, density 1..5, wave 0..14, accent/edge/light/shade 为六位十六进制色值。对效果层操作返回 layerOps 数组，每项 action 为 add/update/remove，role 为 face/rim/glow/shadow/fire/smoke/frost/fiber/ornament，可带 source 系列ID、amount 0..1、reach 0.1..2、lean -1..1、color 六位色值。可同时返回 edits。不修改无关字段。'}, {role:'user',content:JSON.stringify({request:q,brief:lastBrief,previous:lastAction,recent:history.slice(0,-1).slice(-12).map(({role,text})=>({role,text:text.slice(0,1200)})),current:{size:read().size,style:read().style},choices:candidates.map(s=>[s.kind,s.name]),catalog})}]};
    return Atelier.requestChat(endpoint,body,key);
  }
  async function send(text){
    if(running)return;const q=text.trim();if(!q)return;
    running=true;$('ask').disabled=true;
    if(text===$('prompt').value){$('prompt').value='';$('prompt').focus({preventScroll:true});}
    append({role:'user',text:q});
    try{
      if(/^(撤销|退一步|恢复上一步)/.test(q)){undo();return;}
      if(/^保存(?:为|模板|成)/.test(q)){const name=q.replace(/^保存(?:为|成)?(?:模板)?[「“：:\s]*/,'').replace(/[」”]$/,'');say('已保存模板「'+Atelier.saveTemplate(name)+'」，下次通过“打开作品”复用。');return;}
      const replica=await Atelier.replica?.command(q,candidates);
      if(replica){if(replica.doc)commit(replica.doc);if(replica.items){candidateSizes=[];show(replica.items,replica.message);}else say(replica.message);lastAction=q;return;}
      const index=q.match(/(?:第|选)\s*([一二三四1234])\s*(?:个|款|种|号)?/);
      if(index){const i='一二三四'.includes(index[1])?'一二三四'.indexOf(index[1]):Number(index[1])-1;
        if(!candidates[i])throw Error('请先取得候选方案。');
        select(i,Atelier.adjustments(q.slice(index.index+index[0].length),{...read(),style:candidates[i]}));return;}
      const more=/换一批|再来几[款个]|更多方案/.test(q);
      if(more&&!lastBrief)throw Error('请先输入使用场景。');
      const request=more?lastBrief:q,turn=more?batch+1:0;
      let result;
      if($('mode').value==='online'){
        const prior=JSON.stringify(read());pending=addMessage({role:'assistant',text:'正在请求模型…'});pending.classList.add('pending');const plan=await online(more?'按上次用途换一批方案':q);
        if(JSON.stringify(read())!==prior)throw Error('作品已更改，请重新发送。');
        if(plan.kinds){
          if(!Array.isArray(plan.kinds)||!plan.kinds.length)throw Error('模型未给出可用候选。');
          const items=[...new Set(plan.kinds)].slice(0,4).map((k,i)=>{const pool=Atelier.library.filter(s=>s.kind===k);if(!pool.length)throw Error('模型返回未知样式系列。');return pool[(turn*5+i*3)%pool.length];});
          result={items,scene:typeof plan.label==='string'?plan.label:'模型推荐',edits:plan.edits||{}};
        }else if(plan.layerOps){const changed=Atelier.replica.operations(Atelier.patch(read(),plan.edits||{}),plan.layerOps);commit(changed);say('已按要求更新效果层。');}else{if(!plan.edits||!Object.keys(plan.edits).length)throw Error('模型未返回可用修改。');const next=Atelier.patch(read(),plan.edits);commit(next);say(describe(plan.edits,next));}
      }else{
        result=Atelier.recommend(request,turn);
        if(!result){const edits=Atelier.adjustments(q,read());
          if(!Object.keys(edits).length){say('离线规则未识别这句话。试试“春日市集”“字距宽一点”或“主色改为墨绿”。');return;}
          const next=Atelier.patch(read(),edits);commit(next);say('已调整「'+next.style.name+'」：'+describe(edits,next));}
      }
      if(result){const sizes=[];const items=result.items.map(s=>{const base={...read(),style:s},edits=result.edits||Atelier.adjustments(request,base),next=Atelier.patch(base,edits);sizes.push(Object.hasOwn(edits,'size')?next.size:null);return next.style;});candidateSizes=sizes;
        show(items,result.scene);lastBrief=request;batch=turn;}
      lastAction=q;
    }catch(e){say('未应用。'+e.message);}finally{running=false;$('ask').disabled=false;save();}
  }
  Atelier.sendStudio=send;
  $('ask').onclick=()=>send($('prompt').value);$('prompt').oninput=save;
  $('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();send(e.target.value);}};
  $('undoChange').onclick=()=>send('撤销');$('another').onclick=()=>send('换一批');
  for(const b of document.querySelectorAll('[data-brief]'))b.onclick=()=>send(b.dataset.brief);
  try{
    const state=JSON.parse(sessionStorage.getItem(storageKey)||'null');
    if(state){
      for(const record of state.history){history.push(record);addMessage(record);if(record.items){candidates=record.items;candidateSizes=record.sizes;}}
      lastBrief=state.lastBrief;lastAction=state.lastAction;batch=state.batch;
      $('prompt').value=state.draft||'';$('another').disabled=!candidates.length;log.scrollTop=log.scrollHeight;
    }
  }catch{}
};


