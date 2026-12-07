"use strict";

const editor=document.getElementById("admin-form");
const showList=document.getElementById("show-editor");
const tabList=editor.querySelector("[role=tablist]");
const tabs=Array.from(tabList.querySelectorAll("[role=tab]"));

function showTab(active){
 tabs.forEach(function(tab){
  const selected=tab===active;
  tab.setAttribute("aria-selected",String(selected));
  tab.tabIndex=selected ? 0 : -1;
  document.getElementById(tab.getAttribute("aria-controls")).hidden=!selected;
 });
}

tabList.addEventListener("click",function(event){
 const tab=event.target.closest("[role=tab]");
 if(tab) showTab(tab);
});
tabList.addEventListener("keydown",function(event){
 const index=tabs.indexOf(event.target);
 if(index<0) return;
 const positions={ArrowLeft:(index-1+tabs.length)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1};
 if(!(event.key in positions)) return;
 event.preventDefault();
 const tab=tabs[positions[event.key]];
 showTab(tab);
 tab.focus();
});
const template=document.getElementById("show-template");
const status=document.getElementById("admin-status");
const onlineApi=window.adminApiEndpoint;
const draftKey=onlineApi ? "black-calixto-online-draft" : "black-calixto-admin-v1";
let sessionToken="";
let baseline="";

function appendShow(show={}){
 const row=template.content.firstElementChild.cloneNode(true);
 row.querySelectorAll("[name]").forEach(function(field){
  if(field.type==="checkbox") field.checked=Boolean(show[field.name]);
  else if(field.name==="visibilidade") field.value=show.visibilidade || "rascunho";
  else field.value=show[field.name] || "";
 });
 showList.appendChild(row);
 return row;
}

function collect(){
 const data=new FormData(editor);
 const info=Object.fromEntries(Object.keys(window.siteContent.info).map(function(key){
  return [key,data.get(key).trim()];
 }));
 const shows=Array.from(showList.children,function(row){
  const show={};
  row.querySelectorAll("[name]").forEach(function(input){
   show[input.name]=input.type==="checkbox" ? input.checked : input.value.trim();
  });
  return show;
 });
 return {info,shows};
}

function saveDraft(data,base){
 try {
  localStorage.setItem(draftKey,JSON.stringify({base,data}));
  return true;
 } catch {
  return false;
 }
}

function prepareContent(){
 const data=collect();
 const drafts=data.shows.filter(show=>show.visibilidade==="rascunho");
 for(const row of showList.children) {
  const draft=row.querySelector('[name="visibilidade"]').value==="rascunho";
  row.querySelectorAll("input[required], input[type=url], input[type=date]").forEach(field=>{field.disabled=draft});
 }
 const urls=editor.querySelectorAll('input[type="url"]:enabled');
 urls.forEach(function(field){
  field.setCustomValidity(field.value && !/^https?:\/\//i.test(field.value) ? "Use um endereço que comece com https:// ou http://." : "");
 });
 const invalid=Array.from(editor.elements).find(field=>field.willValidate && !field.validity.valid);
 if(invalid){
  const panel=invalid.closest("[role=tabpanel]");
  if(panel) showTab(document.getElementById(panel.getAttribute("aria-labelledby")));
  invalid.reportValidity();
 }
 showList.querySelectorAll("input:disabled").forEach(field=>{field.disabled=false});
 if(invalid) return null;
 const published={info:data.info,shows:data.shows.filter(show=>show.visibilidade==="publicado").map(({visibilidade,...show})=>show)};
 return {data,published,drafts,source:"window.siteContent = "+JSON.stringify(published,null,2)+";\n"};
}

function download(content){
 const url=URL.createObjectURL(new Blob([content.source],{type:"text/javascript;charset=utf-8"}));
 const link=document.createElement("a");
 link.href=url;
 link.download="conteudo.js";
 link.click();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 status.textContent="Arquivo baixado. Substitua o conteudo.js na pasta do site e atualize a página.";
}

function loadEditor(content){
 window.siteContent=content;
 baseline=JSON.stringify(content);
 let initial={info:content.info,shows:content.shows.map(show=>({...show,visibilidade:"publicado"}))};
 try {
  const draft=JSON.parse(localStorage.getItem(draftKey));
  if(draft && draft.base===baseline) initial=draft.data;
 } catch {
  // A edição continua disponível sem armazenamento local.
 }
 Object.keys(initial.info).forEach(key=>{editor.elements.namedItem(key).value=initial.info[key]});
 showList.replaceChildren();
 initial.shows.forEach(appendShow);
}

async function adminRequest(action,method,body){
 const headers={"Content-Type":"application/json"};
 if(sessionToken) headers.Authorization="Bearer "+sessionToken;
 const response=await fetch(onlineApi+"/"+action,{
  method,headers,cache:"no-store",body:body===undefined ? undefined : JSON.stringify(body)
 });
 const result=await response.json();
 if(!response.ok) throw Object.assign(new Error(result.message || "Não foi possível concluir a operação."),{status:response.status});
 return result;
}

if(onlineApi){
 const login=document.getElementById("admin-login");
 const loginStatus=document.getElementById("login-status");
 const logout=document.getElementById("logout");
 document.getElementById("admin-local-note").hidden=true;
 document.getElementById("download").hidden=true;
 logout.hidden=false;
 editor.hidden=true;
 login.hidden=false;
 const lock=function(message){
  sessionToken="";
  editor.hidden=true;
  login.hidden=false;
  loginStatus.textContent=message;
  login.elements.code.focus();
 };
 logout.addEventListener("click",async function(){
  try { await adminRequest("logout","POST"); } catch {}
  lock("");
 });
 login.addEventListener("submit",async function(event){
  event.preventDefault();
  const button=event.submitter;
  if(button) button.disabled=true;
  loginStatus.textContent="Validando código…";
  try {
   const session=await adminRequest("login","POST",{code:login.elements.code.value});
   sessionToken=session.token;
   const current=await adminRequest("content","GET");
   loadEditor(current.content);
   login.reset();
   login.hidden=true;
   editor.hidden=false;
   showTab(tabs[0]);
   tabs[0].focus();
  } catch(error) {
   lock(error.message);
  } finally {
   if(button) button.disabled=false;
  }
 });
} else {
 loadEditor(window.siteContent);
}

editor.noValidate=true;
document.getElementById("add-show").addEventListener("click",function(){
 appendShow().querySelector("input").focus();
});
showList.addEventListener("click",function(event){
 if(event.target.closest("[data-remove]")) event.target.closest("fieldset").remove();
});
document.getElementById("save-draft").addEventListener("click",function(){
 status.textContent=saveDraft(collect(),baseline) ? "Rascunho salvo neste navegador." : "O navegador não permitiu salvar o rascunho.";
});
document.getElementById("download").addEventListener("click",function(){
 const content=prepareContent();
 if(!content) return;
 saveDraft(content.data,JSON.stringify(content.published));
 download(content);
});

editor.addEventListener("submit",async function(event){
 event.preventDefault();
 const content=prepareContent();
 if(!content) return;
 if(onlineApi){
  const button=event.submitter;
  if(button) button.disabled=true;
  try {
   await adminRequest("content","PUT",{previous:JSON.parse(baseline),content:content.published});
   baseline=JSON.stringify(content.published);
   const saved=saveDraft(content.data,baseline);
   status.textContent=saved || !content.drafts.length
    ? "Alterações publicadas."
    : "Alterações publicadas. O navegador não permitiu guardar os rascunhos.";
  } catch(error) {
   saveDraft(content.data,baseline);
   status.textContent=error.status===401
    ? "A sessão expirou. Reabra o painel e entre com um novo código."
    : error.message;
  } finally {
   if(button) button.disabled=false;
  }
  return;
 }
 if(!window.showOpenFilePicker){
  saveDraft(content.data,JSON.stringify(content.published));
  download(content);
  return;
 }
 const button=event.submitter;
 if(button) button.disabled=true;
 try {
  const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:"Conteúdo do site",accept:{"text/javascript":[".js"]}}]});
  if(handle.name!=="conteudo.js"){
   status.textContent="Selecione conteudo.js na pasta do site.";
   return;
  }
  const file=await handle.getFile();
  const source=(await file.text()).trim();
  if(!source.startsWith("window.siteContent =")){
   status.textContent="O arquivo selecionado não é o conteúdo do site.";
   return;
  }
  const current=JSON.stringify(JSON.parse(source.slice(source.indexOf("=")+1).replace(/;\s*$/,"")));
  if(current!==baseline){
   status.textContent="O arquivo mudou desde que o painel foi aberto. Salve um rascunho ou recarregue o painel antes de aplicar.";
   return;
  }
  const writer=await handle.createWritable();
  await writer.write(content.source);
  await writer.close();
  baseline=JSON.stringify(content.published);
  const saved=saveDraft(content.data,baseline);
  status.textContent=saved || !content.drafts.length
   ? "Alterações aplicadas. Atualize a aba do site para visualizar."
   : "Site atualizado. O navegador não permitiu guardar os shows em rascunho.";
 } catch(error) {
  status.textContent=error.name==="AbortError" ? "Seleção cancelada." : "Não foi possível gravar. Use o botão Baixar arquivo de conteúdo.";
 } finally {
  if(button) button.disabled=false;
 }
});
