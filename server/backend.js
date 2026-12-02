import { createClient } from '@supabase/supabase-js';
import defaultCatalog from '../dist/server/default-catalog.json' with {type:'json'};
import { validate } from './validation.js';

const sessionCookie = 'nux_admin';
const bucket = 'nux-media';
const mimeTypes = { 'image/png':'png', 'image/jpeg':'jpg', 'image/webp':'webp' };
const authOptions = {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};

export function json(data, status=200, headers={}) {
  return Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
}
function configuration() {
  const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:publishable,SUPABASE_SERVICE_ROLE_KEY:service,ADMIN_EMAIL:email}=process.env;
  if (!url||!publishable||!service||!email) throw new Error('CONFIG');
  return {url,publishable,service,email};
}
function authClient() {
  const {url,publishable}=configuration();
  return createClient(url,publishable,authOptions);
}
function privileged() {
  const {url,service}=configuration();
  return createClient(url,service,authOptions);
}
function cookie(request) {
  return request.headers.get('cookie')?.split(';').map(str=>str.trim()).find(str=>str.startsWith(sessionCookie+'='))?.slice(sessionCookie.length+1);
}
function isSameOrigin(request) {
  return request.headers.get('origin')===new URL(request.url).origin;
}
async function isAdmin(request) {
  const token=cookie(request);
  if(!token)return false;
  const {data,error}=await authClient().auth.getUser(token);
  const {email}=configuration();
  return !error && data.user?.email?.toLowerCase()===email.toLowerCase();
}
async function readState() {
  const {data,error}=await privileged().from('nux_catalog').select('revision,data').eq('id',1).maybeSingle();
  if(error)throw error;
  return data?{revision:data.revision,state:data.data}:{revision:0,state:defaultCatalog};
}
export async function getCatalog(request) {
  if(request.method!=='GET')return json({error:'Método inválido.'},405);
  try{return json(await readState())}
  catch(error){if(error.message==='CONFIG')return json({revision:0,state:defaultCatalog});return json({error:'Não foi possível carregar o catálogo.'},503)}
}
export async function adminCatalog(request) {
  if(!await isAdmin(request))return json({error:'Faça login para administrar a loja.'},401);
  if(request.method==='GET')return json(await readState());
  if(request.method!=='PUT')return json({error:'Método inválido.'},405);
  if(!isSameOrigin(request))return json({error:'Origem inválida.'},403);
  const {revision,state}=await request.json();
  if(!Number.isSafeInteger(revision)||revision<0||!validate(state))return json({error:'Confira os campos, preços e imagens.'},400);
  const table=privileged().from('nux_catalog');
  const {data,error}=revision===0
    ? await table.insert({id:1,revision:1,data:state}).select('revision').single()
    : await table.update({revision:revision+1,data:state}).eq('id',1).eq('revision',revision).select('revision').maybeSingle();
  if(error?.code==='23505'||(!error&&!data))return json({error:'Você possui uma versão anterior da vitrine. Atualize antes de publicar.'},409);
  if(error)throw error;
  return json({revision:data.revision,state});
}
export async function login(request) {
  if(request.method!=='POST')return json({error:'Método inválido.'},405);
  if(!isSameOrigin(request))return json({error:'Origem inválida.'},403);
  const {email,password}=await request.json();
  if(typeof email!=='string'||typeof password!=='string'||email.length>254||password.length>4096)return json({error:'Credenciais inválidas.'},400);
  if(email.toLowerCase()!==configuration().email.toLowerCase())return json({error:'Credenciais inválidas.'},401);
  const {data,error}=await authClient().auth.signInWithPassword({email,password});
  if(error||!data.session||data.user.email?.toLowerCase()!==configuration().email.toLowerCase())return json({error:'Credenciais inválidas.'},401);
  const secure=new URL(request.url).protocol==='https:'?'; Secure':'';
  return json({ok:true},200,{'Set-Cookie':sessionCookie+'='+data.session.access_token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+Math.min(data.session.expires_in,3600)+secure});
}
export async function logout(request) {
  if(request.method!=='POST'||!isSameOrigin(request))return json({error:'Operação inválida.'},403);
  return json({ok:true},200,{'Set-Cookie':sessionCookie+'=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'});
}
export async function upload(request) {
  if(request.method!=='POST')return json({error:'Método inválido.'},405);
  if(!isSameOrigin(request)||!await isAdmin(request))return json({error:'Acesso restrito.'},403);
  const file=(await request.formData()).get('file');
  if(!(file instanceof File)||!mimeTypes[file.type]||!file.size||file.size>4*1024*1024)return json({error:'Envie uma imagem JPG, PNG ou WebP de até 4 MB.'},400);
  const bytes=new Uint8Array(await file.arrayBuffer());
  const signature=file.type==='image/png'? bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71
    :file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255
    :String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  if(!signature)return json({error:'Formato de imagem inválido.'},400);
  const key=crypto.randomUUID()+'.'+mimeTypes[file.type];
  const {error}=await privileged().storage.from(bucket).upload(key,bytes,{contentType:file.type,upsert:false});
  if(error)throw error;
  return json({url:'/media/'+key},201);
}
export async function media(request) {
  if(request.method!=='GET')return new Response(null,{status:405});
  const url=new URL(request.url), key=url.searchParams.get('key')||url.pathname.split('/').pop();
  if(!/^[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(key||''))return new Response(null,{status:404});
  const {data,error}=await privileged().storage.from(bucket).download(key);
  if(error||!data)return new Response(null,{status:404});
  return new Response(data,{headers:{'Content-Type':data.type||({'jpg':'image/jpeg','png':'image/png','webp':'image/webp'}[key.split('.').pop()]),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
}
export function endpoint(handler) {
  return {async fetch(request){
    try{return await handler(request)}catch(error){
      if(error.message==='CONFIG')return json({error:'Configure as variáveis do Supabase e ADMIN_EMAIL na Vercel.'},503);
      return json({error:'Não foi possível concluir a operação.'},500);
    }
  }};
}
