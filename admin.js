(() => {
  const API="/api";
  const fields=[
    ["heroEyebrow","Frase pequena do início"],["heroTitle","Título principal"],["heroLead","Texto principal"],
    ["aboutTitle","Título sobre a clínica"],["aboutText1","Apresentação — parágrafo 1"],["aboutText2","Apresentação — parágrafo 2"],
    ["servicesTitle","Título dos cuidados"],["servicesIntro","Introdução dos cuidados"],
    ["service1Title","Serviço 1 — título"],["service1Text","Serviço 1 — descrição"],
    ["service2Title","Serviço 2 — título"],["service2Text","Serviço 2 — descrição"],
    ["service3Title","Serviço 3 — título"],["service3Text","Serviço 3 — descrição"],
    ["reviewsTitle","Título das avaliações"],["review1","Depoimento 1"],["review2","Depoimento 2"],["review3","Depoimento 3"],
    ["contactTitle","Título do contato"],["contactIntro","Texto do contato"],["address","Endereço"]
  ];
  const selectors={
    heroEyebrow:".hero .eyebrow",heroTitle:".hero h1",heroLead:".hero .lead",
    aboutTitle:"#sobre h2",aboutText1:"#sobre .about > div:last-child > p:nth-of-type(1)",aboutText2:"#sobre .about > div:last-child > p:nth-of-type(2)",
    servicesTitle:".services .section-head h2",servicesIntro:".services .section-head p",
    service1Title:".service:nth-child(1) h3",service1Text:".service:nth-child(1) p",
    service2Title:".service:nth-child(2) h3",service2Text:".service:nth-child(2) p",
    service3Title:".service:nth-child(3) h3",service3Text:".service:nth-child(3) p",
    reviewsTitle:"#avaliacoes .section-head h2",review1:".review:nth-child(1) blockquote",review2:".review:nth-child(2) blockquote",review3:".review:nth-child(3) blockquote",
    contactTitle:".contact .section-head h2",contactIntro:".contact .section-head p",address:".contact-card:first-child p:first-of-type"
  };
  const imageSlots=[["hero","Imagem principal do início",".visual"],["about","Imagem da seção sobre a clínica",".about-art"]];
  let data={texts:{},images:{}},overlay,panel,status;
  const style=document.createElement("style");
  style.textContent=".admin-search{width:112px;max-width:22vw;border:1px solid #cbdedb;border-radius:99px;padding:8px 12px;font:inherit;font-size:12px;background:#fff;color:#244}.admin-layer{position:fixed;inset:0;z-index:1000;background:#102b2bd9;display:grid;place-items:center;padding:16px;font-family:system-ui,sans-serif}.admin-box{width:min(760px,100%);max-height:92vh;overflow:auto;background:#fffdfb;color:#243638;border-radius:20px;padding:22px;box-shadow:0 25px 80px #0005}.admin-box h2{font:600 25px system-ui;margin:0 0 6px;color:#075e63}.admin-muted{color:#617477;font-size:13px}.admin-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}.admin-field{display:grid;gap:6px;margin:13px 0}.admin-field label{font-size:13px;font-weight:650}.admin-field input,.admin-field textarea{width:100%;border:1px solid #d6e2df;border-radius:10px;padding:10px;font:14px system-ui;color:#243638;background:white}.admin-field textarea{min-height:66px;resize:vertical}.admin-actions{display:flex;gap:9px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px}.admin-btn{border:0;border-radius:99px;padding:11px 17px;background:#087f83;color:white;font-weight:650;cursor:pointer}.admin-btn.secondary{background:#e9f6f4;color:#075e63}.admin-btn:disabled{opacity:.55;cursor:wait}.admin-status{min-height:20px;color:#075e63;font-size:13px;margin-top:10px}.admin-section{border-top:1px solid #e4ecea;margin-top:17px;padding-top:14px}.admin-image{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:800px){.admin-search{width:78px}}@media(max-width:600px){.admin-row,.admin-image{grid-template-columns:1fr}.admin-box{padding:17px}.admin-search{width:72px;padding:7px 8px}}";
  document.head.appendChild(style);
  const element=s=>document.querySelector(s);
  function getDefaults(){for(const [k,s] of Object.entries(selectors)){const el=element(s);if(el)data.texts[k]=el.innerText||el.textContent||"";}}
  function applyData(){
    for(const [k,s] of Object.entries(selectors)){const el=element(s);if(el&&typeof data.texts[k]==="string"){el.textContent=data.texts[k];if(k==="address")el.style.whiteSpace="pre-line";}}
    for(const [k,,s] of imageSlots){const host=element(s);if(!host)continue;let img=host.querySelector("img[data-admin-image]");if(data.images[k]){if(!img){img=document.createElement("img");img.dataset.adminImage="true";img.alt="Imagem ilustrativa da clínica";img.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;border-radius:inherit";host.prepend(img);}img.src=data.images[k];}else if(img)img.remove();}
  }
  async function loadPublic(){try{const r=await fetch(API+"/content",{cache:"no-store"});if(r.ok){const saved=await r.json();data.texts={...data.texts,...(saved.texts||{})};data.images={...(saved.images||{})};applyData();}}catch(e){console.warn("Conteúdo salvo ainda não está disponível.",e);}}
  function close(){if(overlay)overlay.remove();overlay=null;panel=null;}
  function shell(title,subtitle){overlay=document.createElement("div");overlay.className="admin-layer";panel=document.createElement("div");panel.className="admin-box";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");const h=document.createElement("h2");h.textContent=title;const p=document.createElement("p");p.className="admin-muted";p.textContent=subtitle;panel.append(h,p);overlay.append(panel);document.body.append(overlay);overlay.addEventListener("click",e=>{if(e.target===overlay)close();});}
  function setStatus(msg){if(status)status.textContent=msg;}
  function login(){
    shell("Acesso administrativo","Digite sua senha privada. O atalho 000 apenas abre esta tela.");
    const form=document.createElement("form");form.innerHTML='<div class="admin-field"><label for="adm-pass">Senha administrativa</label><input id="adm-pass" type="password" autocomplete="current-password" required></div><div class="admin-actions"><button type="button" class="admin-btn secondary" id="adm-cancel">Cancelar</button><button class="admin-btn" type="submit">Entrar</button></div><div class="admin-status" aria-live="polite"></div>';
    panel.append(form);status=form.querySelector(".admin-status");form.querySelector("#adm-cancel").onclick=close;
    form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button[type="submit"]');btn.disabled=true;setStatus("Verificando...");try{const r=await fetch(API+"/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:form.querySelector("#adm-pass").value})});if(!r.ok)throw new Error(r.status===401?"Senha incorreta.":"Painel ainda não configurado no Cloudflare.");await openEditor();}catch(err){setStatus(err.message);}finally{btn.disabled=false;}};
  }
  async function openEditor(){
    const r=await fetch(API+"/admin/content",{cache:"no-store"});if(!r.ok){if(r.status===401){close();login();setStatus("Sua sessão expirou. Entre novamente.");return;}throw new Error("Não foi possível carregar o painel.");}
    const saved=await r.json();data.texts={...data.texts,...(saved.texts||{})};data.images={...(saved.images||{})};applyData();
    close();
    shell("Painel de administração","Edite textos e imagens sem alterar o código do site.");
    const form=document.createElement("form"),fieldsWrap=document.createElement("div");fieldsWrap.className="admin-row";
    for(const [key,label] of fields){const wrap=document.createElement("div");wrap.className="admin-field";const lab=document.createElement("label");lab.textContent=label;lab.htmlFor="field-"+key;const input=document.createElement("textarea");input.id="field-"+key;input.value=data.texts[key]||"";input.addEventListener("input",()=>{data.texts[key]=input.value;applyData();});wrap.append(lab,input);fieldsWrap.append(wrap);}
    form.append(fieldsWrap);
    const images=document.createElement("div");images.className="admin-section";const heading=document.createElement("strong");heading.textContent="Fotos do site";const hint=document.createElement("p");hint.className="admin-muted";hint.textContent="JPG, PNG ou WebP; até 5 MB por imagem.";const imageGrid=document.createElement("div");imageGrid.className="admin-image";
    for(const [key,label] of imageSlots){const wrap=document.createElement("div");wrap.className="admin-field";const lab=document.createElement("label");lab.textContent=label;const input=document.createElement("input");input.type="file";input.accept="image/jpeg,image/png,image/webp";input.onchange=async()=>{const file=input.files&&input.files[0];if(!file)return;if(file.size>5*1024*1024){setStatus("A imagem precisa ter até 5 MB.");input.value="";return;}const fd=new FormData();fd.append("file",file);setStatus("Enviando imagem...");try{const up=await fetch(API+"/admin/upload",{method:"POST",body:fd});if(!up.ok)throw new Error("Armazenamento de imagens ainda não configurado.");const result=await up.json();data.images[key]=result.url;applyData();setStatus("Imagem carregada. Clique em Salvar alterações.");}catch(err){setStatus(err.message);}};wrap.append(lab,input);imageGrid.append(wrap);}
    images.append(heading,hint,imageGrid);form.append(images);
    const actions=document.createElement("div");actions.className="admin-actions";actions.innerHTML='<button type="button" class="admin-btn secondary" id="adm-logout">Sair</button><button type="submit" class="admin-btn">Salvar alterações</button>';form.append(actions);
    const msg=document.createElement("div");msg.className="admin-status";msg.setAttribute("aria-live","polite");form.append(msg);panel.append(form);status=msg;
    form.querySelector("#adm-logout").onclick=async()=>{await fetch(API+"/admin/logout",{method:"POST"});close();};
    form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button[type="submit"]');btn.disabled=true;setStatus("Salvando...");try{const save=await fetch(API+"/admin/content",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});if(!save.ok)throw new Error("Não foi possível salvar. Confira a configuração do Cloudflare.");applyData();setStatus("Alterações salvas! Os visitantes verão a nova versão.");}catch(err){setStatus(err.message);}finally{btn.disabled=false;}};
  }
  function addSearch(){
    const nav=document.querySelector("header .nav");if(!nav)return;
    const input=document.createElement("input");input.className="admin-search";input.type="search";input.placeholder="Pesquisar";input.setAttribute("aria-label","Pesquisar no site");
    input.addEventListener("keydown",e=>{if(e.key!=="Enter")return;e.preventDefault();const value=input.value.trim();if(value==="000"){input.value="";login();return;}const target=[...document.querySelectorAll("main section")].find(s=>s.innerText.toLocaleLowerCase("pt-BR").includes(value.toLocaleLowerCase("pt-BR")));if(target)target.scrollIntoView({behavior:"smooth"});else input.placeholder="Nada encontrado";});
    nav.append(input);
  }
  getDefaults();addSearch();loadPublic();
})();