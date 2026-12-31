const sections=['Home','Finance','Inventory','Sales','Procurement','Data Studio','Google Cleaning','Reports','Analytics','History','Settings','Help & Support','About Ledgera'];
const groups=[['Core',['Home','Finance','Inventory','Sales']],['Operations',['Procurement','Reports','Analytics']],['Tools',['Data Studio','Google Cleaning']],['System',['History','Settings','Help & Support','About Ledgera']]];
const style=document.createElement('style');style.textContent=`
#nav>button,#nav>hr,#nav>h2,#nav>small{display:none!important}
#ledgeraDirectory{padding:12px;color:#f6e9df}#ledgeraDirectory details{margin:5px 0}#ledgeraDirectory summary{cursor:pointer;padding:10px 4px;font-weight:600}#ledgeraDirectory button{width:100%;text-align:left;padding:9px 8px;border:0;background:transparent;color:inherit;border-radius:7px}#ledgeraDirectory button:hover,#ledgeraDirectory button:focus-visible{background:#ffffff18}#ledgeraDirectory button[aria-current=page]{background:#ffffff22;border-left:2px solid #d8b77c}
#ledgeraDirectory input{width:100%;min-width:0;padding:10px;border:1px solid #ffffff55;background:#ffffff10;color:inherit;border-radius:8px}#ledgeraDirectory input::placeholder{color:#e1cfc8}#ledgeraDirectory .ldComposer{display:flex;gap:4px;margin:8px 0}#ledgeraDirectory .ldComposer button{width:auto;border:1px solid #ffffff44;padding:7px}#ldResults{font-size:13px}#ldResults:empty{display:none}
header #lcTop,header #ledgeraHeaderTools,header #ledgeraVoiceDock,header #assistLauncher,header #ledgeraPaletteLaunch,header #ledgeraGoogleWorkbenchLaunch{display:none!important}
#app:has(.home-hero) .hero-actions,#app:has(.home-hero) .history-shortcut,#app:has(.home-hero) .system-strip{display:none!important}
#app:has(.home-hero) .home-workspaces>.tile:nth-child(n+4){display:none}#app:has(.home-hero) .home-workspaces.ldExpanded>.tile{display:flex}
#ldHomeToggle{padding:10px 14px;border:1px solid #a87b57;border-radius:8px;background:transparent;color:inherit;cursor:pointer}
@media(max-width:760px){#nav{position:static!important;width:100%!important;height:auto!important;max-height:none!important;padding:4px!important}#ledgeraDirectory{padding:6px 10px}#ledgeraDirectory details:not(:first-of-type){margin:0}#ledgeraDirectory summary{padding:7px 4px}#app{margin-left:0!important;width:100%!important;padding:14px!important}header{min-height:52px}#app:has(.home-hero) .home-workspaces{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}}
`;document.head.append(style);
let expanded=false,selected='Home';try{expanded=localStorage.getItem('ledgera.directory.expanded')==='true'}catch{}
const nav=document.getElementById('nav'),app=document.getElementById('app');
const root=document.createElement('section');root.id='ledgeraDirectory';root.setAttribute('aria-label','Workspace directory');
const title=document.createElement('strong');title.textContent='WORKSPACES';root.append(title);
const composer=document.createElement('div');composer.className='ldComposer';
const input=document.createElement('input');input.placeholder='Find a workspace';input.setAttribute('aria-label','Find a workspace');
const mic=document.createElement('button');mic.type='button';mic.textContent='Mic';mic.setAttribute('aria-label','Dictate workspace search');
const read=document.createElement('button');read.type='button';read.textContent='Read';read.setAttribute('aria-label','Read workspace matches');
composer.append(input,mic,read);root.append(composer);
const results=document.createElement('div');results.id='ldResults';results.setAttribute('aria-live','polite');root.append(results);
const buttons=new Map(),details=new Map();
function go(name){if(typeof window.openPage==='function'){window.openPage(name);selected=name;mark();results.replaceChildren();input.value='';input.setAttribute('aria-expanded','false')}}
function mark(){buttons.forEach((b,n)=>{if(n===selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
groups.forEach(([name,items],i)=>{const d=document.createElement('details');d.open=i===0;const summary=document.createElement('summary');summary.textContent=name;d.append(summary);items.forEach(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>go(n);buttons.set(n,b);d.append(b)});details.set(name,d);root.append(d)});
const all=document.createElement('button');all.type='button';all.textContent='Show all groups';all.onclick=()=>{const open=[...details.values()].some(d=>!d.open);details.forEach(d=>d.open=open);all.textContent=open?'Show less groups':'Show all groups'};root.append(all);nav.prepend(root);mark();
function search(){results.replaceChildren();const q=input.value.trim().toLowerCase();input.setAttribute('aria-expanded',String(!!q));if(!q)return;const matches=sections.filter(n=>n.toLowerCase().includes(q));if(!matches.length){results.textContent='No matching workspace.';return}matches.forEach(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>go(n);results.append(b)})}
input.addEventListener('input',search);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click()}if(e.key==='Escape'){input.value='';search()}});
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(Recognition){mic.onclick=()=>{const rec=new Recognition();rec.onresult=e=>{input.value=e.results[0][0].transcript;search()};rec.onerror=()=>{results.textContent='Voice input unavailable. Type your search.'};rec.start()}}else{mic.hidden=true}
if('speechSynthesis'in window){read.onclick=()=>{const text=results.textContent||'Type a workspace name to search.';window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))}}else{read.hidden=true}
function homeControls(){const tiles=app.querySelector('.home-workspaces');if(!tiles)return;tiles.classList.toggle('ldExpanded',expanded);if(tiles.nextElementSibling?.id==='ldHomeToggle')return;const b=document.createElement('button');b.id='ldHomeToggle';b.type='button';b.setAttribute('aria-expanded',String(expanded));b.textContent=expanded?'Show less workspaces':'Show more workspaces';b.onclick=()=>{expanded=!expanded;tiles.classList.toggle('ldExpanded',expanded);b.setAttribute('aria-expanded',String(expanded));b.textContent=expanded?'Show less workspaces':'Show more workspaces';try{localStorage.setItem('ledgera.directory.expanded',String(expanded))}catch{}};tiles.after(b)}
homeControls();new MutationObserver(homeControls).observe(app,{childList:true});
