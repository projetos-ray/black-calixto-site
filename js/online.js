(function(){
 const script=document.currentScript;
 const endpoint="https://jbtpxziulgargxwhhxwh.supabase.co/functions/v1/calixto-admin";
 window.adminApiEndpoint=endpoint;
 if(!script.hasAttribute("data-load-site")) return;

 const controller=new AbortController();
 const timeout=window.setTimeout(()=>controller.abort(),2500);
 fetch(endpoint+"/public",{signal:controller.signal,cache:"no-store"})
  .then(response=>response.ok ? response.json() : null)
  .then(result=>{
   if(result?.content?.info && Array.isArray(result.content.shows)) window.siteContent=result.content;
  })
  .catch(()=>{})
  .finally(()=>{
   window.clearTimeout(timeout);
   const main=document.createElement("script");
   main.src=new URL("main.js",script.src);
   document.body.appendChild(main);
  });
})();
