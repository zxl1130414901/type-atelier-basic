// Each row defines a material, its nine compositions and their accent colours.
'use strict';
const Atelier = {};
(() => {
  const materials = [
    ['chrome','镜面金属','#101d24','#f1fbff','#527589','#101820','镜湖 极地银 青铜像 黑曜棱 水银体 极光刃 碎银箔 紫钛钢 浮光铭牌','a6e9eb c9deef d9ad69 b9a4bc d1eff4 a5ffc7 f4e3bb dbbbff ffd49a'],
    ['print','复古套印','#252025','#fff3cd','#d8453d','#1f222b','双喜 海报红 蓝调舞厅 夏日汽水 黄油唱片 叠色邮票 桃色漫画 孔版周刊 霓虹胶片','ef6545 ff8270 71bfeb a6e1ac fbd867 dfa9ee ff92ba c0df75 ff866d'],
    ['glass','晶体玻璃','#102936','#e9ffff','#639ba8','#223345','冰川 海盐冻 琥珀糖 玫瑰晶 水蓝镜 极光石 紫水晶 松露绿 雾面蓝','7ee0ec a1f3cf ffc774 ff9cbb 91cbff c9ffa6 bea4ff 73deb6 9bb9ec'],
    ['neon','霓虹灯管','#181222','#fff2fb','#86367c','#27162d','紫电 桃红夜 蓝色时区 绿脉冲 霓虹橙 双频灯 月光白 酸性黄 靛蓝湾','e88bff ff709e 56bdff 69ffad ff9a50 f866e5 c4faff e3ff5d 9695ff'],
    ['paper','层叠剪纸','#372638','#ffead0','#c85b55','#552d39','山茶 暮雪 珊瑚窗 金色折页 薄荷纸 春联 梅花笺 蓝晒纸 糖果盒','ff8985 d0e8ed ff9a72 f6ce78 a7e7c0 ff5854 fcb7cf 87c7ff cda8fd'],
    ['ink','版画刻纹','#232527','#f8e8c4','#6b6866','#353537','木刻 岩层拓本 石青印 赤土 碳素 枫叶版 藤黄 宣纸墨 孔雀石','dfbc87 e1d6c0 92c9bf fc9574 c4cad4 eda170 e3d675 ebe2bf 82c3a7'],
    ['pixel','数码像素','#111e25','#dffff0','#468a88','#142c34','信号栅 磷光屏 粉噪声 灰阶电台 青柠码 复古终端 低频波 暗房红 午夜蓝','7bffbf b6fd75 ff95bf d2e3e9 cdfd72 f9bf69 77e5f2 ff7864 9aabff'],
    ['candy','釉面软糖','#361d31','#fff6ec','#ac537b','#4a253e','樱桃釉 蓝莓牛奶 蜜桃心 柠檬雪 芋泥团 西瓜冰 橘子酱 草莓圈 薄荷球','ff80ad b59cff ffaa97 f6e680 c9a3ef 89e9b8 ffa351 ff8997 8be5df'],
    ['stitch','纺织刺绣','#272736','#f5eedb','#ab7865','#35303b','靛蓝布 杏仁绒 草木染 珊瑚绣 针织橙 雪青线 蜜金锦 红丝绒 海军蓝','8aace2 e6c69c a2cca3 f99891 ffb175 d5afe1 f4ce75 f1809b 8fb8bf'],
    ['foil','烫箔浮雕','#30261f','#fff7cb','#96612a','#452d20','鎏金 青铜章 赤金叶 香槟箔 银丝印 玫瑰金 碧玉铭 琥珀印 白金砂','f7c85c c4bb71 ed9e64 f6ddaf d2e2e8 f5b3ad 99d5ac f2ae57 ece0d4'],
    ['dash','竞速切片','#202230','#fffbea','#82789c','#292438','冲线 拉力红 风洞 虹色弯道 时速表 夜行车 酸橙赛道 雪地胎 终点旗','fbe56b ff8170 9ce0fd ffb5eb d9d6ff a9a6ff d7f37d dbf6ff efb38b'],
    ['tile','镶嵌拼花','#262239','#fff3e0','#84729d','#342b43','花砖 群青窗 绿松石 布达佩斯 落日墙 绢粉 方糖屋 紫藤格 玻璃庭','c7a9f0 8dbaff 79d7cb ecc790 f4a082 f4adc1 e3e7bb b8a3ed a8dcb3']
  ];
  // Nine silhouettes affect contours, layout, lighting direction and surface, independently of palette.
  const forms = [
    ['relief',0,0,0,5,2,1],['inline',0,1,0,2,5,2],['long',-9,0,0,12,2,1],
    ['wave',0,3,7,4,3,2],['plaque',0,4,0,3,7,1],['split',-5,1,0,3,2,3],
    ['echo',0,2,0,8,2,2],['hatch',6,1,0,5,3,3],['step',-3,3,6,7,4,2]
  ];
  Atelier.library = materials.flatMap(([kind,family,bg,light,shade,edge,names,colors],f) =>
    names.split(' ').map((name,i) => {
      const [form,slant,spacing,wave,depth,outline,density] = forms[(i + f*2)%9];
      return {id:kind+'-'+(i+1),name,family,kind,form,bg,light,shade,edge,accent:'#'+colors.split(' ')[i],
        slant,spacing,wave,depth,outline,density,weight:900,seed:17+f*19+i*7};
    }));
  Atelier.defaults = {version:1,text:'浮光掠影',font:{type:'system',name:'Microsoft YaHei'},size:144,style:{...Atelier.library[0]}};
})();
