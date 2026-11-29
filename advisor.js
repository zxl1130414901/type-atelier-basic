'use strict';
(() => {
  const scenes=[
    ['婚礼请柬','婚礼 婚庆 婚宴 请柬 结婚 喜帖 订婚','lace deco botanic ribbon foil'],
    ['科技发布','科技 技术 数码 发布会 未来 智能 赛博 AI','circuit blueprint orbit chrome pixel'],
    ['音乐现场','音乐 演唱 乐队 电音 夜店 舞台 唱片','sound disco neon film print'],
    ['春日市集','市集 春日 春天 文创 手作 赶集','botanic ticket weave paper wood'],
    ['传统节庆','春节 新年 元宵 中秋 国潮 国风 节庆 传统 七夕 端午','seal lantern porcelain brush foil'],
    ['户外旅行','户外 旅行 旅游 露营 徒步 登山 路线 海边','terrain ticket tidal botanic blueprint'],
    ['儿童派对','儿童 小朋友 亲子 生日 六一 可爱 幼儿 派对','balloon confetti comic candy ribbon'],
    ['体育赛事','运动 体育 比赛 赛事 电竞 篮球 马拉松 足球','varsity dash circuit comic pixel'],
    ['商业促销','促销 电商 双十一 折扣 直播 带货 上新 大促','comic print ribbon neon confetti'],
    ['文化展览','展览 展览馆 艺术展 博物馆 文博 画展 书展 展陈','news deco seal marble porcelain'],
    ['餐饮包装','餐饮 餐厅 菜单 包装 咖啡 茶饮 奶茶 烘焙 酒馆','wood weave porcelain ticket botanic'],
    ['校园课堂','校园 学校 毕业 教学 课堂 开学 黑板 社团','chalk varsity news confetti blueprint'],
    ['影视海报','电影 影视 放映 戏剧 剧场 首映 悬疑','film news deco neon ink'],
    ['珠宝时尚','奢华 珠宝 首饰 时尚 高定 奢侈 高级','deco marble foil lace glass'],
    ['冬季冰雪','冬季 冰雪 冰霜 圣诞 滑雪 寒冬','frost glass ribbon orbit stitch'],
    ['阅读出版','出版 图书 阅读 封面 杂志 报纸 文学 诗集','news brush ink paper deco']
  ];
  const moods=[
    ['复古 怀旧 老派','ticket film news print deco wood'],['优雅 浪漫 温柔 雅致','lace botanic deco ribbon porcelain'],
    ['极简 简洁 清爽 克制','news blueprint marble botanic'],['酷炫 炫酷 未来感','circuit sound pixel chrome'],
    ['活泼 热闹 俏皮','balloon comic confetti candy'],['自然 清新 森系','botanic weave terrain wood'],
    ['金属 烫金','foil chrome deco'],['书法 水墨 毛笔','brush seal ink'],['手绘 手写','chalk brush botanic']
  ];
  const colors={玫瑰金:'#c99289',香槟金:'#cba775',墨绿:'#376353',天蓝:'#7bbdea',深蓝:'#39578a',朱红:'#bd453a',粉:'#e98da8',红:'#df594e',橙:'#ed9448',黄:'#e4c75c',绿:'#78a977',青:'#64b8b1',蓝:'#679ed5',紫:'#ad86ce',黑:'#33343b',白:'#f5f1e8',金:'#d6ab58',银:'#bdc9d4'};
  function match(q,words){return words.split(' ').some(w=>q.includes(w));}
  const range={size:[48,240],...Atelier.ranges,stretch:[.6,1.4]};
  function patch(obj,edits){
    const next=structuredClone(obj);
    for(const [key,v] of Object.entries(edits)){
      const target=key==='size'?next:next.style;
      if(Object.hasOwn(range,key)&&typeof v==='number'&&Number.isFinite(v)){
        const [lo,hi]=range[key];target[key]=Math.min(hi,Math.max(lo,v));
      }else if(['accent','edge','light','shade'].includes(key)&&/^#[a-f0-9]{6}$/i.test(v))target[key]=v;
      else throw Error('无法应用参数 '+key);
    }return Atelier.check(next);
  }
  const knobs=[
    ['outline','描边|边框|轮廓','细|薄|窄|轻|小|少',1],['spacing','字距|间距|间隔','紧|小|窄|近|密',2],
    ['depth','立体|厚度|纵深','薄|弱|浅|小|少',2],['size','字号|大小|字大|字小|放大|缩小','小|缩',12],
    ['weight','字重|笔画|字体粗|字体细|加粗|变细','细|轻|薄',100],['slant','倾斜|倾角','直|小|少',3],
    ['density','密度|纹理','疏|稀|淡|少|低',1],['wave','起伏|波浪','平|小|少',2],
    ['stretch','字宽|字面|压窄|拉宽','窄|小',.1]
  ];
  function adjustments(q,obj){
    const out={};
    for(const clause of q.split(/[,，。；;、]|并且|然后|同时|并把|再把/)){
      for(const [key,words,down,step] of knobs){
        const m=clause.match(new RegExp(words));if(!m)continue;
        if(key==='outline' && /颜色|改成.*色|改为.*色|#[a-f0-9]{6}/i.test(clause)&&!/细|粗|宽|窄/.test(clause))continue;
        const part=clause.slice(m.index).split(/和|以及/)[0];
        const number=part.match(/[-+]?\d+(?:\.\d+)?/),old=key==='size'?obj.size:obj.style[key]??1;
        if(number){const n=Number(number[0]);out[key]=/增加|加大|减少|减小|降低|加宽|缩短/.test(part)?old+(/减少|减小|降低|缩短/.test(part)?-n:n):n;}
        else if(/去掉|不要|取消|去除/.test(clause))out[key]=0;
        else out[key]=old+(new RegExp(down).test(part)?-step:step);
      }
      const hex=clause.match(/#[a-f\d]{6}/i)?.[0];
      const named=Object.keys(colors).find(c=>clause.includes(c)&&!clause.includes('不要'+c));
      if(hex||named)out[/描边|边框|轮廓/.test(clause)&&!clause.includes('主色')?'edge':'accent']=hex||colors[named];
    }
    const tint=/暖/.test(q)?'#ffb981':/冷/.test(q)?'#83bbeb':/亮一点|浅一点|柔和一点/.test(q)?'#ffffff':/暗一点|深一点/.test(q)?'#191821':null;
    if(tint&&!out.accent){const ch=(hex,i)=>parseInt(hex.slice(i,i+2),16);out.accent='#'+[1,3,5].map(i=>Math.round(ch(obj.style.accent,i)*.76+ch(tint,i)*.24).toString(16).padStart(2,'0')).join('');}
    return out;
  }
  function recommend(q,batch=0){
    const hits=scenes.filter(([,words])=>match(q,words)), ranked=new Map();
    function score(k,v){ranked.set(k,(ranked.get(k)||0)+v);}
    for(const [, ,kinds] of hits)kinds.split(' ').forEach((k,i)=>score(k,12-i));
    for(const [words,kinds] of moods)if(match(q,words))kinds.split(' ').forEach((k,i)=>score(k,6-i*.4));
    const families=new Map(Atelier.library.map(s=>[s.kind,s.family]));
    for(const [k,f] of families)if(q.includes(f))score(k,22);
    const kinds=[...ranked.keys()].sort((a,b)=>ranked.get(b)-ranked.get(a));
    if(!kinds.length)return null;
    const items=Array.from({length:Math.min(4,kinds.length)},(_,i)=>{
      const k=kinds[(i+batch)%kinds.length],options=Atelier.library.filter(s=>s.kind===k);
      const s=options[(batch*5+i*3)%options.length];return {...s};
    });
    return {items,scene:hits.map(x=>x[0]).join('、')||'风格匹配'};
  }
  Object.assign(Atelier,{scenes,recommend,adjustments,patch});
})();
