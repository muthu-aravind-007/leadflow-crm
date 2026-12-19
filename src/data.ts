export const STATUSES = ['New','Contacted','Interested','Meeting Scheduled','Proposal Sent','Won','Lost'] as const
export const SOURCES = ['LinkedIn','Email','Website','Referral','Other'] as const
export const PRIORITIES = ['High','Medium','Low'] as const
export const METHODS = ['Email','Phone','LinkedIn','WhatsApp','Meeting'] as const
export type Status = typeof STATUSES[number]
export interface Lead { id:string; name:string; company:string; email:string; phone:string; source:typeof SOURCES[number]; status:Status; priority:typeof PRIORITIES[number]; value:number; assigned:string }
export interface FollowUp { id:string; leadId:string; date:string; method:typeof METHODS[number]; priority:Lead['priority']; notes:string; done:boolean }
export type ActivityType = 'Lead created'|'Email outreach'|'LinkedIn message'|'Response received'|'Meeting scheduled'|'Follow-up completed'|'Stage changed'|'Note added'
export interface Activity { id:string; leadId:string; type:ActivityType; text:string; at:string }
export interface Data { leads:Lead[]; followUps:FollowUp[]; activities:Activity[] }

export const day = (offset=0) => { const d = new Date(); d.setDate(d.getDate()+offset); return d.toLocaleDateString('en-CA') }
export const naira = (n:number) => '₦' + n.toLocaleString('en-NG')

// name, company (industry), source, status, priority, value, follow-up offset in days (null = none)
const rows: [string,string,Lead['source'],Status,Lead['priority'],number,number|null][] = [
 ['Adaeze Okafor','Greenfield Agro','LinkedIn','New','High',850000,2],
 ['Tunde Bakare','Bakare Logistics','Referral','New','Medium',600000,null],
 ['Ngozi Eze','BrightPath Academy','Website','New','Low',350000,5],
 ['Emeka Nwosu','Nwosu Properties','Email','Contacted','High',1500000,-2],
 ['Funmi Adeyemi','CareBridge Clinics','LinkedIn','Contacted','Medium',900000,0],
 ['Ibrahim Musa','SunPeak Energy','Referral','Interested','High',2400000,1],
 ['Chioma Obi','Lumen Fashion House','Website','Interested','Medium',500000,-1],
 ['Yusuf Abdullahi','Kano Foods Ltd','Email','Meeting Scheduled','High',1800000,3],
 ['Kemi Balogun','Harbour Legal','LinkedIn','Meeting Scheduled','Medium',750000,0],
 ['Segun Ojo','PayNest Fintech','Referral','Proposal Sent','High',3200000,4],
 ['Amaka Udo','Udo Hospitality','Other','Won','Medium',1100000,null],
 ['Bola Akinwale','Metro Auto Parts','Email','Lost','Low',400000,null],
]
export function seed(): Data {
  const data: Data = { leads:[], followUps:[], activities:[] }
  rows.forEach(([name,company,source,status,priority,value,due],i) => {
    const id = 'l'+i, first = name.split(' ')[0].toLowerCase(), stage = STATUSES.indexOf(status)
    data.leads.push({ id,name,company,source,status,priority,value, email:`${first}@${company.split(' ')[0].toLowerCase()}.example`, phone:`+234 800 000 ${String(1000+i)}`, assigned:day(-60+i*5) })
    const log = (type:ActivityType,text:string,after:number) => { const t = new Date(); t.setDate(t.getDate()-60+i*5+after); t.setHours(9+(i*3+after)%8,(i*17+after*11)%60,0,0); data.activities.push({ id:`a${i}-${data.activities.length}`, leadId:id, type, text, at:t.toISOString() }) }
    log('Lead created',`${name} added from ${source}`,0)
    if (stage>0) log(source==='LinkedIn'?'LinkedIn message':'Email outreach',`Introduced our services to ${company}`,1)
    if (stage>1 && status!=='Lost') log('Response received',`${name} replied and asked for details`,3)
    if (stage>2 && stage<6) log('Meeting scheduled',`Discovery call booked with ${name}`,5)
    if (stage>0 && stage<5 && i%2) log('LinkedIn message',`Sent a short check-in to ${name}`,6)
    if (due!==null) data.followUps.push({ id:'f'+i, leadId:id, date:day(due), method:source==='LinkedIn'?'LinkedIn':'Email', priority, notes:`Check in with ${name.split(' ')[0]} on next steps`, done:false })
  })
  // Sample history so daily, weekly and monthly reports have something to compare
  let n = 7; const rnd = () => { n = (n*1664525+1013904223)%4294967296; return n/4294967296 }
  const pool = data.leads.filter(l => l.status!=='Won' && l.status!=='Lost')
  const kinds:[ActivityType,number,(x:string)=>string][] = [['Email outreach',.36,x => `Sent a follow-up email to ${x}`],['LinkedIn message',.3,x => `Messaged ${x} on LinkedIn`],['Response received',.16,x => `${x} replied`],['Meeting scheduled',.09,x => `Call booked with ${x}`],['Follow-up completed',.09,x => `Completed a follow-up with ${x}`]]
  for (let back=60; back>=0; back--) {
    const d = new Date(); d.setDate(d.getDate()-back)
    const count = d.getDay()%6===0 ? Math.floor(rnd()*2) : 1+Math.floor(rnd()*5)
    for (let k=0; k<count; k++) {
      const t = new Date(d); t.setHours(8+Math.floor(rnd()*9),Math.floor(rnd()*60),0,0)
      const eligible = pool.filter(l => new Date(l.assigned)<=t)
      if (t.getTime()>Date.now() || !eligible.length) continue
      const lead = eligible[Math.floor(rnd()*eligible.length)]
      let r = rnd(), pick = kinds[0]
      for (const kd of kinds) { if (r<kd[1]) { pick = kd; break } r -= kd[1] }
      data.activities.push({ id:`h${back}-${k}`, leadId:lead.id, type:pick[0], text:pick[2](lead.name), at:t.toISOString() })
    }
  }
  data.followUps.push({ id:'fd', leadId:'l10', date:day(-3), method:'Phone', priority:'Medium', notes:'Confirmed onboarding date', done:true })
  data.activities.push({ id:'ad', leadId:'l10', type:'Follow-up completed', text:'Confirmed onboarding date', at:new Date(Date.now()-72*36e5).toISOString() })
  return data
}