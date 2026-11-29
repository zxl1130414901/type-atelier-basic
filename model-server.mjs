import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';

const assets=new Set(['index.html','studio.css','library.js','editions.js','ornaments.js','render.js','advisor.js','conversation.js','studio.js','model-client.js','layers.js','reference-fit.js','replica.js','specimen.js']);
const mime={html:'text/html',css:'text/css',js:'text/javascript'};
const info=(res,status,data)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
};
const loopback=['localhost','127.0.0.1','[::1]'];
async function relay(req,res){
  let buffer=[],bytes=0;
  for await(const chunk of req){
    bytes+=chunk.length;
    if(bytes>3*1024*1024){info(res,413,{message:'请求过大。'});return;}
    buffer.push(chunk);
  }
  let endpoint,body;
  try{
    const input=JSON.parse(Buffer.concat(buffer).toString('utf8'));
    endpoint=new URL(input.endpoint);body=input.body;
    if(endpoint.username||endpoint.password||endpoint.hash||!['https:','http:'].includes(endpoint.protocol)||(endpoint.protocol==='http:'&&!loopback.includes(endpoint.hostname))||typeof body?.model!=='string'||!Array.isArray(body.messages))throw Error();
  }catch{info(res,400,{message:'请检查聊天接口地址和模型名称。'});return;}
  try{
    const headers={'Content-Type':'application/json'};
    if(req.headers.authorization)headers.Authorization=req.headers.authorization;
    const reply=await fetch(endpoint,{method:'POST',redirect:'manual',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
    if(!reply.ok){await reply.body?.cancel();info(res,reply.status>=300&&reply.status<400?502:reply.status,{upstreamStatus:reply.status});return;}
    const chunks=[];let length=0;
    for await(const chunk of reply.body){length+=chunk.length;if(length>2*1024*1024)throw Error('size');chunks.push(chunk);}
    let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{info(res,502,{message:'接口返回的内容不是 JSON，请核对完整聊天接口地址。'});return;}
    const content=data?.choices?.[0]?.message?.content;
    if(typeof content!=='string'){info(res,502,{message:'响应缺少 choices[0].message.content，请选用兼容聊天接口。'});return;}
    info(res,200,{choices:[{message:{content}}]});
  }catch(e){
    const code=e.cause?.code||'';
    let message='本机未能连接模型服务，请核对接口地址、网络及代理设置。';
    if(['ENOTFOUND','EAI_AGAIN'].includes(code))message='接口域名无法解析，请检查域名拼写和本机 DNS。';
    else if(code==='ECONNREFUSED')message='连接被拒绝，请检查服务是否启动及端口是否正确。';
    else if(/CERT|TLS|SSL/.test(code))message='接口的 HTTPS 证书验证失败，请检查域名和证书。';
    else if(/TIMEOUT/.test(code)||e.name==='TimeoutError')message='模型服务连接或响应超时，请稍后重试。';
    else if(e.message==='size')message='接口返回内容过大。';
    info(res,502,{message});
  }
}
export function createStudioServer(){
  const server=http.createServer(async(req,res)=>{
    try{
      const host='127.0.0.1:'+server.address().port;
      if(req.headers.host!==host){info(res,403,{message:'请使用启动器显示的本机地址。'});return;}
      if(req.url==='/api/chat'){
        if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']?.split(';')[0]!=='application/json'){info(res,403,{message:'请从本机编辑器发起请求。'});return;}
        await relay(req,res);return;
      }
      const asset=req.url==='/'?'index.html':req.url?.slice(1);
      if(req.method!=='GET'||!assets.has(asset)){res.writeHead(404);res.end();return;}
      let data=await readFile(new URL(asset,import.meta.url),'utf8');
      if(asset==='index.html')data=data.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="atelier-relay" content="1">');
      res.writeHead(200,{'Content-Type':mime[asset.split('.').pop()]+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'});res.end(data);
    }catch{if(!res.headersSent)info(res,500,{message:'本机服务处理失败，请重新启动。'});else res.end();}
  });return server;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const server=createStudioServer();server.listen(0,'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/';
    console.log('字造所已启动。请保持此窗口打开，结束时按 Ctrl+C。\n'+url);
    if(process.argv.includes('--open')&&process.platform==='win32')spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('请手动在浏览器打开上方地址。'));
  });
}
