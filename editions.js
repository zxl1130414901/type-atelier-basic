'use strict';
(() => {
  // One art direction per row: face, surround, four inks, stock, highlight and key line.
  const rows = [
    'seal|朱文篆印|KaiTi|seals|朱砂 绛紫 墨玉 赤陶|b83c32 834870 247569 ba693e|f3e8d5|fff2ce|602d2a',
    'porcelain|青花缠枝|SimSun|sprig|霁蓝 雨青 黛绿 胭脂|315e9c 397f88 337661 9e5269|f1ede3|fffaf0|283d62',
    'tidal|海浪铜版|KaiTi|wave|深湾 潮青 夕汐 泡沫|287085 568f85 ac6652 608ab0|f0eada|fff2cd|1a4657',
    'deco|装饰艺术|SimSun|fan|金扇 孔雀 黑金 银幕|d6ad61 83c4b0 e4c985 c1c7d3|192c2e|fff2c5|805c3a',
    'circuit|电路蚀刻|Microsoft YaHei|bracket|荧绿 电青 脉紫 烈橙|89eba8 7fdae4 c9a0ff f7ac61|132526|e5ffe7|447470',
    'news|报刊铅字|SimSun|rules|煤黑 松墨 赤版 海蓝|343a40 2a5a4e 944940 416287|f1ead8|fff1d3|55504b',
    'film|胶片字幕|SimHei|film|黑白 柯达 靛紫 映红|eae4ce f6c67b b9addc e89483|282827|fff8df|333234',
    'chalk|黑板粉笔|KaiTi|chalk|石灰 粉桃 湖绿 蛋黄|e2e5d7 f3b6b8 a0e0c8 f1dc98|233e39|ffffe9|54736a',
    'varsity|学院队徽|SimHei|shield|校队 枫红 冰蓝 象牙|bd5443 c97446 548cb2 767650|ede8d7|fff4d7|283745',
    'botanic|植物标本|KaiTi|sprig|蕨绿 无花果 松柏 玫瑰|496b48 8a586e 32685c 98545d|f1ecdc|f1e3b1|344b34',
    'lace|婚礼蕾丝|SimSun|lace|玫瑰 香槟 鼠尾草 暮紫|a85e6b 9e783c 627f6b 846b93|fbefe7|ffeccc|65514d',
    'confetti|派对纸屑|Microsoft YaHei|burst|蜜橘 果绿 莓红 泳池|ed8748 a1c854 eb6990 54bad2|343148|fff2bc|664477',
    'marble|大理石脉|SimSun|corners|雪石 孔雀 岩蓝 玫岩|c4c9c2 85b7a8 99afbf d4aaaa|283235|fff7db|597374',
    'terrain|地形等高线|SimHei|survey|苔原 沙丘 峡谷 冰原|83b586 e4b675 de9981 9fc7da|263631|eee1aa|426352',
    'orbit|星图轨道|SimSun|orbit|月银 星金 彗紫 冰蓝|c6d5e7 e6c893 c9b0ee 91deeb|171e33|fdfae8|505c82',
    'blueprint|工程蓝晒|SimHei|survey|钴蓝 钢青 靛蓝 氧化|b3ddfa b4e6e2 bbc6ff e7cead|1c4064|f4fcff|577a9e',
    'ribbon|礼物织带|Microsoft YaHei|banner|莓酱 竹青 奶酥 丁香|f6c4ba c5dfb1 f1d58f d6c2ed|f4ece0|fff8dd|79444c',
    'comic|漫画爆框|SimHei|burst|太阳 芒果 电粉 泡泡|f5d64b fdaa48 f596b4 88dcdf|f4e9d3|fff7cb|422e42',
    'frost|霜花冰晶|SimSun|crystal|冰湖 晨霜 雪松 紫晶|bbebf6 a8cef1 b2e5cf cbbdf0|233742|fbffff|548197',
    'ticket|车票铅印|SimHei|ticket|铁红 山绿 靛蓝 燕麦|964e40 416b5c 42618b 916e46|f2e7d2|ffeaba|60473a',
    'weave|竹席编织|KaiTi|rules|竹青 藤黄 茶褐 乌梅|83904f c79d53 9d7b52 88647a|f2ebd6|f5e9b4|4d513a',
    'lantern|花灯流苏|KaiTi|lantern|朱灯 金桂 锦紫 翠玉|de6253 e1ac51 c687b0 85c5ac|44262b|fff0a2|803d35',
    'wood|木纹招牌|KaiTi|corners|胡桃 樱木 深棕 月桂|aa7651 c0846d 926e54 888957|f3e6cd|f8d9a6|644735',
    'sound|音频频谱|SimHei|meter|贝斯 镭紫 荧橙 声蓝|b1ed64 d197ff f7a566 8cdaf6|232237|f4ffc6|594d77',
    'sashiko|刺子绣纹|SimSun|lace|蓝布 苔布 酒红 茜紫|a5bede adc6a6 e5b2aa c5b3df|283449|ffefcf|546179',
    'balloon|游园气球|Microsoft YaHei|bubble|樱糖 葡萄 橙汽 青梨|e890a6 c295db f6ad72 b7cf75|fcf0df|fff3b4|82546b',
    'brush|飞白墨迹|KaiTi|swash|浓墨 丹青 胭红 松烟|343536 486a65 96423a 615152|eee8d8|e8d8ba|453b36',
    'disco|舞池镜球|SimHei|spark|玫紫 宝蓝 亮银 金橙|d790d4 83bafa d0d6df f1be79|2a2333|fff4d2|655577'
  ];
  const cuts=[
    ['原版','relief',0,2,0,2,1,600,1],['窄排','inline',0,8,0,1,2,500,.71],
    ['跃动','wave',-7,4,9,2,2,800,1],['重影','echo',3,3,0,11,2,800,1],
    ['留白','hollow',0,12,0,0,1.8,900,.87],['宽幅','plaque',0,0,0,2,4,700,1.25],
    ['斜刻','split',-14,2,0,6,1,900,.94],['阶梯','step',2,5,8,3,2,700,.87]
  ];
  Atelier.directions={};
  rows.forEach((row,index)=>{
    const [kind,family,face,frame,tones,inks,stock,light,edge]=row.split('|');
    Atelier.directions[kind]={family,face,frame};
    for(let tone=0;tone<4;tone++)for(let cut=0;cut<8;cut++){
      if(index>=24 && tone===3 && cut===7)continue;
      const [title,form,slant,spacing,wave,depth,outline,weight,stretch]=cuts[cut];
      Atelier.library.push({kind,family,form,id:kind+'-'+(tone*8+cut+1),name:tones.split(' ')[tone]+'·'+title,
        accent:'#'+inks.split(' ')[tone],bg:'#'+stock,light:'#'+light,edge:'#'+edge,shade:'#'+edge,
        slant,spacing,wave,depth,outline,weight,stretch,seed:31+index*33+tone*8+cut,density:1+(tone+cut)%4});
    }
  });
  Atelier.defaults.font={type:'system',name:'随样式'};
})();
