/* Ledgera intelligence core v0.2. Fictional data only. Monetary amounts in KES. */
export const sample={
products:[{id:'P1',name:'Cement',cost:600,price:800,reorder:20},{id:'P2',name:'Paint',cost:500,price:700,reorder:10}],
stock:[{id:'S1',product:'P1',branch:'A',opening:100,received:20,sold:50,adjustment:0,count:65},{id:'S2',product:'P2',branch:'B',opening:20,received:0,sold:15,adjustment:0,count:5}],
sales:[{id:'D1',product:'P1',branch:'A',qty:2,price:650,customer:'C1',date:'2026-12-01'},{id:'D2',product:'P2',branch:'B',qty:2,price:700,customer:'C2',date:'2026-12-02'}],
invoices:[{id:'I1',deal:'D1',amount:1300,discount:300},{id:'I2',deal:'D2',amount:1400,discount:0}],
payments:[{id:'M1',invoice:'I1',amount:1200},{id:'M2',invoice:'I1',amount:100}],
deals:[{id:'D1',commission:100},{id:'D2',commission:120},{id:'D3',commission:80}],
payouts:[{id:'P1',deal:'D1',amount:100},{id:'P2',deal:'D1',amount:100}],
purchases:[{id:'PO1',product:'P1',branch:'A',supplier:'X',qty:10,unitCost:650},{id:'PO2',product:'P1',branch:'B',supplier:'Y',qty:10,unitCost:600}],
customers:[{id:'C1',cohort:'2026-11',active:true,revenue:5000,priorRevenue:6000},{id:'C2',cohort:'2026-11',active:false,revenue:0,priorRevenue:2000}],
campaigns:[{id:'CAM1',cost:1000,customers:2,revenue:7000,firstTouch:1,lastTouch:1}],
quotes:[{id:'Q1',amount:1000,approved:false,terms:'nonstandard indemnity'}],
content:[{id:'V1',views:1000,watchSeconds:6000,lengthSeconds:10},{id:'V2',views:1000,watchSeconds:2000,lengthSeconds:10}]
};
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
export function analyze(d){
 const issues=[],reports={}; const flag=(module,code,id,impact=0)=>issues.push({module,code,id,impact,status:'pending'});
 const products=new Map(d.products.map(x=>[x.id,x]));
 reports.stock=d.stock.map(x=>{const expected=x.opening+x.received-x.sold+x.adjustment;const variance=x.count-expected;const p=products.get(x.product);if(variance)flag('stock','variance',x.id,p?Math.abs(variance)*p.cost:0);if(x.count<(p?.reorder??0))flag('stock','low_stock',x.id);return {...x,expected,variance};});
 reports.payments=d.invoices.map(x=>{const paid=sum(d.payments.filter(p=>p.invoice===x.id),p=>p.amount);if(paid!==x.amount)flag('payments',paid>x.amount?'overpayment':'unpaid_balance',x.id,Math.abs(x.amount-paid));return {id:x.id,amount:x.amount,paid,balance:x.amount-paid};});
 reports.commissions=d.deals.map(x=>{const paid=sum(d.payouts.filter(p=>p.deal===x.id),p=>p.amount);if(!d.invoices.some(i=>i.deal===x.id))flag('commissions','unbilled_deal',x.id);if(d.payouts.filter(p=>p.deal===x.id).length>1)flag('commissions','multiple_payouts_review',x.id);if(paid>x.commission)flag('commissions','excess_payout',x.id,paid-x.commission);return {...x,paid};});
 reports.discount=d.sales.map(s=>{const p=products.get(s.product);const i=d.invoices.find(x=>x.deal===s.id);if(!p){flag('discount','missing_cost',s.id);return {id:s.id,margin:null};}const discount=(p.price-s.price)*s.qty;const margin=(s.price-p.cost)*s.qty;if(discount>0)flag('discount','price_discount',s.id,discount);if(i&&i.amount!==s.price*s.qty)flag('discount','invoice_mismatch',s.id,Math.abs(i.amount-s.price*s.qty));if(margin<0)flag('discount','below_cost',s.id,-margin);return {id:s.id,discount,margin};});
 reports.procurement=d.purchases.map(p=>{const alternatives=d.purchases.filter(x=>x.product===p.product);const lowest=Math.min(...alternatives.map(x=>x.unitCost));if(p.unitCost>lowest)flag('procurement','higher_observed_unit_cost',p.id,(p.unitCost-lowest)*p.qty);return {...p,lowestObserved:lowest};});
 reports.branches=[...new Set(d.sales.map(x=>x.branch))].map(branch=>{const rows=d.sales.filter(x=>x.branch===branch);return {branch,revenue:sum(rows,x=>x.qty*x.price),stockExceptions:issues.filter(i=>i.module==='stock'&&d.stock.some(s=>s.id===i.id&&s.branch===branch)).length};});
 reports.cohorts=[...new Set(d.customers.map(x=>x.cohort))].map(cohort=>{const c=d.customers.filter(x=>x.cohort===cohort);const active=c.filter(x=>x.active).length;const prior=sum(c,x=>x.priorRevenue);return {cohort,customers:c.length,active,retention:active/c.length,revenueRetention:prior?sum(c,x=>x.revenue)/prior:null};});
 reports.cac=d.campaigns.map(c=>({id:c.id,cac:c.customers?c.cost/c.customers:null,firstTouchRevenue:c.revenue*c.firstTouch,lastTouchRevenue:c.revenue*c.lastTouch}));
 reports.triage=d.quotes.map(q=>{if(!q.approved||q.terms)flag('triage','human_review',q.id);return {...q,status:!q.approved||q.terms?'review':'ready'};});
 reports.content=d.content.map(c=>{const retention=c.views&&c.lengthSeconds?c.watchSeconds/(c.views*c.lengthSeconds):null;if(retention!==null&&retention<.5)flag('content','low_retention',c.id);return {...c,retention};});
 reports.alerts=issues.map(i=>({id:i.id,module:i.module,message:i.code.replaceAll('_',' '),status:'draft'}));
 return {reports,issues};
}
export function review(result,index,decision,note){if(!['approved','rejected','needs_info'].includes(decision))throw Error('Invalid decision');if(!note.trim())throw Error('Review note required');const item=result.issues[index];if(!item)throw Error('Unknown exception');item.status=decision;item.note=note;return item;}
export function csv(rows){if(!rows.length)return '';const keys=[...new Set(rows.flatMap(Object.keys))];const cell=x=>'"'+String(x??'').replaceAll('"','""')+'"';return [keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\n');}
export function selfTest(){const r=analyze(sample);const assert=(v,m)=>{if(!v)throw Error(m);};assert(r.reports.stock[0].expected===70,'stock formula');assert(r.reports.stock[0].variance===-5,'stock variance');assert(r.reports.payments[0].balance===0,'payment matching');assert(r.reports.payments[1].balance===1400,'missing payment');assert(r.issues.some(i=>i.code==='excess_payout'),'duplicate commission exposure');assert(r.reports.cohorts[0].retention===.5,'cohort retention');assert(r.reports.cac[0].cac===500,'CAC');assert(r.reports.content[0].retention===.6,'content retention');assert(csv(r.reports.stock).includes('variance'),'CSV export');review(r,0,'approved','Verified fictional record');assert(r.issues[0].status==='approved','review transition');return {passed:10,modules:Object.keys(r.reports),exceptions:r.issues.length};}
