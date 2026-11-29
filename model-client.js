'use strict';
Atelier.chatEndpoint=function(value){
  let endpoint;
  try{endpoint=new URL(value.trim());}catch{throw Error('请填写服务商的完整聊天接口地址。');}
  if(endpoint.username||endpoint.password||endpoint.hash||!(endpoint.protocol==='https:'||(endpoint.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname))))throw Error('请使用 HTTPS 或本机 HTTP 聊天接口地址。');
  if(/^\/v1\/?$/.test(endpoint.pathname))endpoint.pathname='/v1/chat/completions';
  return endpoint;
};
Atelier.requestChat=async function(endpoint,body,key){
  const relay=!!document.querySelector('meta[name="atelier-relay"]');
  const headers={'Content-Type':'application/json'};if(key)headers.Authorization='Bearer '+key;
  let r,data;
  try{
    r=await fetch(relay?'/api/chat':endpoint,{method:'POST',headers,credentials:'omit',redirect:'error',body:JSON.stringify(relay?{endpoint:endpoint.href,body}:body),signal:AbortSignal.timeout(relay?50000:45000)});
    try{data=await r.json();}catch(e){if(e.name==='TimeoutError'||e.name==='AbortError')throw e;}
  }catch(e){
    if(e.name==='TimeoutError'||e.name==='AbortError')throw Error('等待模型响应超时，请稍后重试。');
    throw Error(relay?'无法连接本机中转。请保持启动窗口打开，并使用该窗口显示的网址。':'浏览器未收到可读取的响应。请双击「启动模型版.cmd」重试；本机中转可避开浏览器跨域限制，并显示连接错误。');
  }
  if(!r.ok){
    if(relay&&typeof data?.message==='string')throw Error(data.message);
    const status=relay&&data?.upstreamStatus||r.status;
    const hints={400:'请检查模型名称、接口地址和请求格式。',401:'请核对 API Key 是否完整、有效，且属于当前服务商。',402:'请检查账户余额或用量额度。',403:'服务商拒绝访问，请检查密钥权限、模型访问权或地区限制。',404:'请核对聊天接口路径和模型 ID。',405:'接口不接受 POST，请核对聊天接口地址。',429:'请求受限，请检查账户额度或稍后重试。'};
    throw Error('模型接口 HTTP '+status+'。'+(hints[status]||(status>=300&&status<400?'接口发生重定向，请填写最终聊天地址。':'请检查服务状态后重试。')));
  }
  const raw=data?.choices?.[0]?.message?.content;if(typeof raw!=='string')throw Error('响应缺少聊天内容，请检查是否为兼容的聊天接口。');
  try{return JSON.parse(raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi,''));}catch{throw Error('已连接模型，但返回的设计方案不是有效 JSON，请重试或更换模型。');}
};
document.getElementById('transport').textContent=document.querySelector('meta[name="atelier-relay"]')?'当前通过本机中转连接模型服务。':'当前为浏览器直连。若遇连接问题，可用启动模型版.cmd 打开本机中转。';
