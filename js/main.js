var content=window.siteContent;
var WHATS=content.info.whatsapp;
var MES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
var TAGS={esg:["Esgotado","esg"],ult:["Últimas vagas","ult"],free:["Entrada gratuita",""],cancelado:["Cancelado","esg"]};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
// agenda
function renderShows(){
 var today=new Date();
 var date=[today.getFullYear(), String(today.getMonth()+1).padStart(2,"0"), String(today.getDate()).padStart(2,"0")].join("-");
 var ordered=content.shows.slice().sort(function(a,b){return a.d.localeCompare(b.d)});
 var upcoming=ordered.filter(function(show){return show.d>=date});
 var past=ordered.filter(function(show){return show.d<date}).reverse();
 document.getElementById("shows").innerHTML=upcoming.map(function(s){
  var p=s.d.split("-"),t=TAGS[s.status];
  var tickets=/^https?:\/\//i.test(s.link) && s.status!=="cancelado" ? '<a class="btn secondary" href="'+esc(s.link)+'">Ingressos e informações</a>' : "";
  return '<article class="show"><div class="date"><b>'+p[2]+'</b><span>'+MES[+p[1]-1]+'</span></div><div><h3>'+esc(s.nome)+'</h3><small>'+esc(s.local)+' · '+esc(s.cidade)+' · '+esc(s.hora)+'</small>'+(t?'<span class="tag '+t[1]+'">'+t[0]+'</span>':'')+(s.ficticio?' <span class="tag ult">Demonstração</span>':'')+'</div>'+tickets+'</article>'}).join("")||"<p>Nenhum show anunciado no momento.</p>";
 document.getElementById("past").innerHTML=past.map(function(show){
  return '<div class="past">'+show.d.split("-").reverse().join("/")+" · "+esc(show.nome)+" · "+esc(show.cidade)+(show.ficticio ? " · Demonstração" : "")+(show.status==="cancelado" ? " · Cancelado" : "")+"</div>";
 }).join("");
 document.getElementById("show-history").hidden=past.length===0;
 document.getElementById("demo-agenda").hidden=!ordered.some(function(show){return show.ficticio});
}
renderShows();

document.querySelectorAll("[data-info]").forEach(function(element){
 element.textContent=content.info[element.dataset.info];
});
document.querySelectorAll("[data-platform]").forEach(function(link){
 var address=content.info[link.dataset.platform];
 var generic=/^https?:\/\/(?:open\.spotify\.com|(?:www\.)?youtube\.com)\/?(?:[?#].*)?$/i.test(address);
 link.hidden=!/^https?:\/\//i.test(address) || (link.hasAttribute("data-official-only") && generic);
 if(!link.hidden) link.href=address;
});
var contact=document.getElementById("contact-whatsapp");
contact.href="https://wa.me/"+WHATS;
document.getElementById("instagram-whatsapp").href=contact.href+"?text="+encodeURIComponent("Olá, Black Calixto! Vim pelo site e gostaria de mais informações.");
var email=document.getElementById("contact-email");
email.querySelector("span").textContent=content.info.email;
email.href="mailto:"+content.info.email;

var menu=document.querySelector(".menu-toggle");
var navigation=document.getElementById("nav-links");
function setMenu(open){
 menu.setAttribute("aria-expanded",String(open));
 navigation.classList.toggle("open",open);
}
menu.addEventListener("click",function(){setMenu(menu.getAttribute("aria-expanded")==="false")});
navigation.addEventListener("click",function(event){if(event.target.closest("a"))setMenu(false)});
document.querySelector("nav").addEventListener("keydown",function(event){
 if(event.key==="Escape" && menu.getAttribute("aria-expanded")==="true"){
  setMenu(false);
  menu.focus();
 }
});

document.getElementById("form").addEventListener("submit",function(event){
 event.preventDefault();
 var data=new FormData(event.currentTarget);
 var date=data.get("data");
 var details=data.get("msg").trim();
 var message=[
  "Olá, Black Calixto! Quero um orçamento.",
  "Nome: "+data.get("nome").trim(),
  "Tipo de evento: "+data.get("tipo"),
  "Data: "+(date ? date.split("-").reverse().join("/") : "a combinar"),
  "Cidade: "+data.get("cidade").trim()
 ];
 if(details)message.push("Detalhes: "+details);
 window.open("https://wa.me/"+WHATS+"?text="+encodeURIComponent(message.join("\n")),"_blank","noopener");
});

var lightbox=document.getElementById("lb");
var enlarged=lightbox.querySelector("img");
var gallery=document.getElementById("galeria");
var track=gallery.querySelector(".gallery-track");
var photos=track.querySelector(".mosaic");
track.style.setProperty("--photo-count",photos.children.length);
var repeatedPhotos=photos.cloneNode(true);
repeatedPhotos.setAttribute("aria-hidden","true");
repeatedPhotos.querySelectorAll("button").forEach(function(button){button.tabIndex=-1});
track.appendChild(repeatedPhotos);
track.classList.add("loop");

track.addEventListener("click",function(event){
 var button=event.target.closest("button");
 if(!button) return;
 var photo=button.querySelector("img");
 enlarged.src=photo.src;
 enlarged.alt=photo.alt;
 gallery.classList.add("photo-open");
 lightbox.showModal();
});
lightbox.querySelector("button").addEventListener("click",function(){lightbox.close()});
lightbox.addEventListener("click",function(event){if(event.target===lightbox)lightbox.close()});
lightbox.addEventListener("close",function(){gallery.classList.remove("photo-open")});

var reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
var galleryToggle=document.getElementById("gallery-toggle");

function setGalleryPlaying(playing){
 track.classList.toggle("paused",!playing);
 galleryToggle.textContent=playing ? "Pausar" : "Reproduzir";
}

setGalleryPlaying(!reducedMotion.matches);
galleryToggle.addEventListener("click",function(){setGalleryPlaying(track.classList.contains("paused"))});
reducedMotion.addEventListener("change",function(event){setGalleryPlaying(!event.matches)});
