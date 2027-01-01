(()=>{ 
  const path=location.pathname;
  const isCommand=path.endsWith('/business-command-center.html');
  const install=()=>{
    if(isCommand){
      const rail=document.querySelector('.rail');
      if(rail&&!document.getElementById('ledgeraMainWorkspaceLink')){
        const a=document.createElement('a');a.id='ledgeraMainWorkspaceLink';a.href='./index.html';a.textContent='← Main Ledgera workspace';
        a.style.cssText='display:block;margin:12px 8px;padding:10px 12px;border:1px solid #9b7180;border-radius:9px;color:#fff;text-decoration:none;font-weight:600';
        rail.append(a);
      }
      if(rail&&!document.getElementById('ledgeraClientPortalLink')){
        const a=document.createElement('a');a.id='ledgeraClientPortalLink';a.href='./client.html';a.textContent='Client workspace ↗';
        a.style.cssText='display:block;margin:8px;padding:10px 12px;border:1px solid #c7a66f;border-radius:9px;color:#fff;text-decoration:none;font-weight:600';
        rail.append(a);
      }
      return;
    }
    const root=document.getElementById('ledgeraDirectory');
    if(!root)return;
    const operations=[...root.querySelectorAll('details')].find(d=>d.querySelector('summary')?.textContent.trim()==='Operations');
    if(operations&&!document.getElementById('ledgeraCommandCenterLink')){
      const b=document.createElement('button');b.type='button';b.id='ledgeraCommandCenterLink';
      b.textContent='Business Command Center ↗';b.setAttribute('aria-label','Open Business Command Center');
      b.addEventListener('click',()=>{location.href='./business-command-center.html';});
      operations.append(b);
    }
    if(operations&&!document.getElementById('ledgeraClientPortalLink')){
      const b=document.createElement('button');b.type='button';b.id='ledgeraClientPortalLink';
      b.textContent='Client workspace ↗';b.setAttribute('aria-label','Open Ledgera Client Workspace');
      b.addEventListener('click',()=>{location.href='./client.html';});
      operations.append(b);
    }
  };
  install();
  const observer=new MutationObserver(()=>{install();if(document.getElementById(isCommand?'ledgeraClientPortalLink':'ledgeraClientPortalLink'))observer.disconnect();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
})();