(() => {
'use strict';

/* ============================================================
   3D 行程回放(Three.js PoC)
   - 与主看板相同的 CSV 字段识别 / 合并 / 行程切分
   - 道路按真实曲率(方向盘 540° → 10.8 m 转弯半径)生成
   - 时间决定太阳/月亮位置、天色、天气与车灯
   ============================================================ */

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,f)=>a+(b-a)*f;
const TAU=Math.PI*2;
const pad2=n=>String(n).padStart(2,'0');

/* ---------------- 多语言 ---------------- */
const LOCALE3={ zh:'zh-CN', en:'en-US', fr:'fr-FR' };
const I18N3D={
  zh:{
    title:'3D 行程回放', subtitle:'THREE.JS', back:'← 返回看板',
    landingTitle:'把行车数据拖进来',
    landingDesc:'选择或拖入车辆导出的三个 CSV（驾驶操作、三电能量、车身状态）。数据只在你的浏览器本地解析，不会上传。3D 场景用 Three.js 绘制太阳/月亮位置、天气和车灯。',
    dropTitle:'拖拽 CSV 到这里', dropSub:'或点击下方按钮选择文件', pick:'选择 CSV 文件',
    hint:'不需要联网 —— Three.js 已放在本地 three.min.js，双击本页即可离线打开。太阳/月亮位置按本机时区的时间计算；天气默认按日期自动生成，也可手动选择。',
    weather:'天气', auto:'自动', clear:'晴', cloudy:'多云', fog:'雾', rain:'雨',
    jam:'堵车', accel:'加速', brake:'制动', max:'最高', motorPower:'电机功率',
    note:'说明：太阳/月亮按回放时间和本机时区估算。看不到灯光状态，所以夜间自动开近光灯。天气在“自动”模式下按日期稳定生成。拖动画面可旋转视角，滚轮缩放；松手后镜头会慢慢回到车后。',
    stats:'{d} km · {m} · 最高 {v} km/h', session:'{t} · {d} · 最高 {v} km/h',
    noSession:'当前没有可回放的行驶记录',
    choose:'请选择 CSV 文件', noData:'没有可识别的数据', noDrive:'没有行驶记录',
    play:'播放', pause:'暂停', loading:'正在加载 3D…', loadError:'3D 加载失败，请刷新页面重试。'
  },
  en:{
    title:'3D trip replay', subtitle:'THREE.JS', back:'← Back to dashboard',
    landingTitle:'Drop your driving data here',
    landingDesc:'Choose or drop the three CSVs exported by your car (driving, energy, vehicle status). Everything is parsed locally in your browser and never uploaded. The 3D scene uses Three.js to place the sun and moon, the weather and the headlights.',
    dropTitle:'Drop CSV files here', dropSub:'or choose them with the button below', pick:'Choose CSV files',
    hint:'No internet needed — Three.js is bundled locally as three.min.js, so double-clicking this page works offline. Sun and moon positions follow the replay time in your local timezone; weather is generated from the date by default and can be overridden.',
    weather:'Weather', auto:'Auto', clear:'Clear', cloudy:'Cloudy', fog:'Fog', rain:'Rain',
    jam:'Traffic', accel:'Throttle', brake:'Brake', max:'max', motorPower:'Motor power',
    note:'Sun and moon follow the replay time in your local timezone. Light status is not in the data, so low beams switch on at night. In Auto mode the weather is stable for a given date. Drag to orbit and scroll to zoom; the camera eases back behind the car when you let go.',
    stats:'{d} km · {m} · max {v} km/h', session:'{t} · {d} · max {v} km/h',
    noSession:'No driving session to replay',
    choose:'Choose CSV files', noData:'No recognizable data', noDrive:'No driving session found',
    play:'Play', pause:'Pause', loading:'Loading 3D…', loadError:'3D failed to load. Please refresh the page.'
  },
  fr:{
    title:'Relecture 3D', subtitle:'THREE.JS', back:'← Retour au tableau de bord',
    landingTitle:'Déposez vos données de conduite ici',
    landingDesc:'Choisissez ou déposez les trois CSV exportés par votre voiture (conduite, énergie, état du véhicule). Tout est analysé localement dans votre navigateur et rien n’est envoyé. La scène 3D utilise Three.js pour placer le soleil, la lune, la météo et les feux.',
    dropTitle:'Déposez les CSV ici', dropSub:'ou choisissez-les avec le bouton ci-dessous', pick:'Choisir des fichiers CSV',
    hint:'Aucune connexion requise — Three.js est inclus localement (three.min.js) : un double-clic sur cette page fonctionne hors ligne. La position du soleil et de la lune suit l’heure de relecture dans votre fuseau horaire ; la météo est générée à partir de la date par défaut et peut être forcée.',
    weather:'Météo', auto:'Auto', clear:'Dégagé', cloudy:'Nuageux', fog:'Brouillard', rain:'Pluie',
    jam:'Embouteillage', accel:'Accélérateur', brake:'Frein', max:'max', motorPower:'Puissance moteur',
    note:'Le soleil et la lune suivent l’heure de relecture dans votre fuseau horaire. L’état des feux n’est pas fourni : les feux de croisement s’allument la nuit. En mode Auto, la météo est stable pour une date donnée. Faites glisser pour orbiter, molette pour zoomer ; la caméra revient derrière la voiture au relâchement.',
    stats:'{d} km · {m} · max {v} km/h', session:'{t} · {d} · max {v} km/h',
    noSession:'Aucun trajet à relire',
    choose:'Choisissez des fichiers CSV', noData:'Aucune donnée reconnue', noDrive:'Aucun trajet trouvé',
    play:'Lecture', pause:'Pause', loading:'Chargement de la 3D…', loadError:'Échec du chargement 3D. Rechargez la page.'
  }
};
let lang3d='en';
try{ const savedLang=localStorage.getItem('xpeng.lang'); if(savedLang&&I18N3D[savedLang]) lang3d=savedLang; }catch(e){}
function t3(key,vars){
  let s=(I18N3D[lang3d]&&I18N3D[lang3d][key]!==undefined)?I18N3D[lang3d][key]:I18N3D.en[key];
  if(s===undefined) s=key;
  if(vars) for(const k in vars) s=s.split('{'+k+'}').join(String(vars[k]));
  return s;
}
function fmtClock(t){ const d=new Date(t*1000); return pad2(d.getHours())+':'+pad2(d.getMinutes())+':'+pad2(d.getSeconds()); }
function fmtDate(t){ const d=new Date(t*1000); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); }
function fmtSession(t){ const d=new Date(t*1000); return d.toLocaleDateString(LOCALE3[lang3d],{month:'2-digit',day:'2-digit'})+' '+pad2(d.getHours())+':'+pad2(d.getMinutes()); }
function fmtDur(sec){
  if(!isFinite(sec)||sec<0) return '—';
  const s=Math.round(sec);
  const m=Math.floor(s/60), h=Math.floor(m/60);
  if(lang3d==='zh') return h>0?`${h}小时${m%60}分`:(m>0?`${m}分${s%60}秒`:`${s}秒`);
  if(lang3d==='fr') return h>0?`${h} h ${m%60} min`:(m>0?`${m} min ${s%60} s`:`${s} s`);
  return h>0?`${h}h ${m%60}m`:(m>0?`${m}m ${s%60}s`:`${s}s`);
}

/* ---------------- CSV ---------------- */
function parseCSV(text){
  if(text.charCodeAt(0)===0xFEFF) text=text.slice(1);
  const nl=text.indexOf('\n');
  const head=nl>=0?text.slice(0,nl):text;
  let delim=',';
  const counts={ ',':(head.match(/,/g)||[]).length, ';':(head.match(/;/g)||[]).length, '\t':(head.match(/\t/g)||[]).length };
  for(const d of [';','\t']) if(counts[d]>counts[delim]) delim=d;
  const rows=[]; let row=[], field='', inQ=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(inQ){
      if(ch==='"'){ if(text[i+1]==='"'){ field+='"'; i++; } else inQ=false; }
      else field+=ch;
    } else {
      if(ch==='"') inQ=true;
      else if(ch===delim){ row.push(field); field=''; }
      else if(ch==='\n'){ row.push(field); rows.push(row); row=[]; field=''; }
      else if(ch==='\r'){ /* skip */ }
      else field+=ch;
    }
  }
  if(field.length||row.length){ row.push(field); rows.push(row); }
  if(!rows.length) return [];
  const header=rows[0].map(h=>h.trim());
  const out=[];
  for(let i=1;i<rows.length;i++){
    const r=rows[i];
    if(r.length===1&&r[0]==='') continue;
    const o={};
    for(let j=0;j<header.length;j++) o[header[j]]=r[j]===undefined?'':r[j];
    out.push(o);
  }
  return out;
}

const TIME_ALIASES=['timer','timestamp','time','ts','collect_time','collecttime','datetime','date_time','log_time','logtime','event_time','eventtime','gps_time','gpstime','record_time','recordtime'];
const TIME_PATTERNS=[/^timer$/i,/^time(stamp)?$/i,/time.?stamp/i,/^ts([(_].*)?$/i,/date.?time/i,/collect.?time/i,/log.?time/i,/event.?time/i,/record.?time/i,/^time$/i,/时间/i];
function normKey(s){ return String(s||'').toLowerCase().replace(/[\s_\-./]/g,''); }
function findColIn(header,aliases,patterns,used){
  const map=new Map(header.map(h=>[normKey(h),h]));
  for(const a of aliases){ const h=map.get(normKey(a)); if(h&&!used.has(h)) return h; }
  for(const p of patterns){ for(const h of header){ if(!used.has(h)&&p.test(h)) return h; } }
  return null;
}

const FIELD_ALIASES={
  operation:{
    speed:[['esp_vehspd','vehspd','vehicle_speed','vehiclespeed','gps_vehspd','can_vehspd','speed','veh_speed'],[/vehicle.*speed/i,/veh.*spd/i,/^speed$/i,/车速/]],
    longAcc:[['esp_vehlongaccel','vehlongaccel','long_accel','longitudinal_acceleration'],[/long.*acc/i,/accel.*long/i,/纵向/]],
    latAcc:[['esp_vehlateralaccel','vehlateralaccel','lat_accel','lateral_acceleration'],[/lat.*acc/i,/lateral.*acc/i,/横向/]],
    steer:[['eps_steeringangle','steeringangle','steering_angle','steer_angle','steeringwheelangle'],[/steer.*angle/i,/steering.*angle/i,/方向盘.*角/i]],
    accPedal:[['ldcu_accpedalsig','accpedal','acc_pedal','acceleratorpedal','accelerator_pedal'],[/acc.*pedal/i,/accelerator/i,/油门/]],
    brake:[['ldcu_brkpedalst','brkpedalst','brakepedal','brake_pedal','brakestatus','brake_status'],[/brk.*pedal/i,/brake.*pedal/i,/brake.*status/i,/刹车/]],
    gear:[['ldcu_currentgearlev','currentgear','gear','gearposition','gear_position'],[/gear/i,/挡位/]]
  },
  energy:{
    soc:[['ldcu_bms_soc_disp','bms_soc','soc','stateofcharge','state_of_charge','battery_soc','batt_soc','battlevel'],[/soc/i,/state.*of.*charge/i,/battery.*level/i,/电量/]],
    power:[['bms_battpwr','battpower','battery_power','packpower','pack_power'],[/batt.*pwr/i,/battery.*power/i]],
    rpm:[['ipur_actrotspd','ipuf_actrotspd','motor_speed','motorrpm','rotspd','rpm'],[/rot.*spd/i,/motor.*spd/i,/rpm/i,/转速/]],
    torque:[['ipur_acttorq','ipuf_acttorq','motor_torque','torque'],[/torq/i,/扭矩/]],
    rpmF:[['ipuf_actrotspd','motor_speed_front','rpm_front'],[/front.*rot.*spd/i,/rot.*spd.*front/i,/前电机.*转速/i]],
    torqueF:[['ipuf_acttorq','motor_torque_front','torque_front'],[/front.*torq/i,/torq.*front/i,/前电机.*扭矩/i]],
    volt:[['bms_battvolt','battvolt','battery_voltage','packvoltage','pack_voltage','hvvolt'],[/batt.*volt/i,/battery.*volt/i,/pack.*volt/i,/电压/]],
    curr:[['bms_battcurr','battcurr','battery_current','packcurrent','pack_current','hvcurrent'],[/batt.*curr/i,/battery.*curr/i,/pack.*curr/i,/电流/]]
  },
  status:{}
};
const RANGE={
  speed:[0,300], longAcc:[-30,30], latAcc:[-30,30],
  steer:[-1200,1200], accPedal:[0,100], brake:[0,100], gear:[0,10],
  soc:[0,100], power:[-1e6,1e6], rpm:[0,30000], torque:[-2000,2000], rpmF:[0,30000], torqueF:[-2000,2000], volt:[0,1e6], curr:[-1e6,1e6]
};
const BAD={ speed:[255], soc:[255], volt:[1023], curr:[1023] };
const ALL_KEYS=Object.keys(RANGE);

// 电机功率: P(kW) = 扭矩(N·m) × 转速(rpm) × 2π / 60 / 1000
// 正 = 驱动, 负 = 能量回收。前后电机同时有数据时相加。
function rowMotorPower(r){
  const rr=(r.rpm===null||r.rpm===undefined)?null:r.rpm;
  const tr=(r.torque===null||r.torque===undefined)?null:r.torque;
  const rf=(r.rpmF===null||r.rpmF===undefined)?null:r.rpmF;
  const tf=(r.torqueF===null||r.torqueF===undefined)?null:r.torqueF;
  if((rr===null||tr===null)&&(rf===null||tf===null)) return null;
  const w=Math.PI*2/60/1000;
  return ((rr||0)*(tr||0)+(rf||0)*(tf||0))*w;
}
function detectMotorPower(){
  data.hasMotor=false;
  for(const r of data.rows){
    if((r.rpm!==null&&r.rpm!==undefined&&r.torque!==null&&r.torque!==undefined)||
       (r.rpmF!==null&&r.rpmF!==undefined&&r.torqueF!==null&&r.torqueF!==undefined)){
      data.hasMotor=true; break;
    }
  }
}

function buildColMap(type,header){
  const defs=FIELD_ALIASES[type]||{};
  const used=new Set(); const out={};
  for(const field of Object.keys(defs)){
    const d=defs[field];
    const col=findColIn(header,d[0]||[],d[1]||[],used);
    if(col){ out[field]=col; used.add(col); }
  }
  return out;
}

function detectScales(rows,cols){
  const samples={};
  const step=Math.max(1,Math.floor(rows.length/500));
  const keys=Object.keys(cols);
  for(let i=0;i<rows.length;i+=step){
    const src=rows[i];
    for(const key of keys){
      const raw=src[cols[key]];
      if(raw===undefined||raw===null) continue;
      const str=String(raw).trim(); if(!str) continue;
      const n=Number(str); if(!Number.isFinite(n)) continue;
      const bad=BAD[key]; if(bad&&bad.some(b=>Math.abs(n-b)<1e-6)) continue;
      const r=RANGE[key]; if(r&&(n<r[0]||n>r[1])) continue;
      (samples[key]||(samples[key]=[])).push(n);
    }
  }
  const median=a=>{ const b=a.slice().sort((x,y)=>x-y); return b[b.length>>1]; };
  const maxOf=a=>a.reduce((m,v)=>v>m?v:m,-Infinity);
  const maxAbs=a=>a.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  const scales={};
  for(const key of Object.keys(samples)){
    const a=samples[key];
    if(key==='soc'){ if(maxOf(a)>0.2&&maxOf(a)<=1.05) scales.soc=100; }
    else if(key==='volt'){ if(median(a)>5000) scales.volt=0.001; }
    else if(key==='curr'){ if(maxAbs(a)>5000) scales.curr=0.001; }
    else if(key==='power'){ if(maxOf(a)>1000) scales.power=0.001; }
  }
  return scales;
}

function fileType(name,header){
  const n=name.toLowerCase();
  if(/operation|driving|行车|驾驶/.test(n)) return 'operation';
  if(/power|energy|电池|能量/.test(n)) return 'energy';
  if(/status|body|车身|状态/.test(n)) return 'status';
  const h=header.join(',').toLowerCase();
  if(/esp_vehspd|steer/.test(h)) return 'operation';
  if(/soc|volt|curr|torq/.test(h)) return 'energy';
  return 'status';
}

/* ---------------- 合并 ---------------- */
const datasets=[];
const data={ rows:[], gap:180, driveSessions:[], gearMap:new Map() };

function computeGap(rows){
  if(rows.length<2) return 180;
  const ds=[];
  const step=Math.max(1,Math.floor(rows.length/8000));
  for(let i=step;i<rows.length;i+=step){
    const d=rows[i].t-rows[i-step].t;
    if(d>0&&d<=7200) ds.push(d/step);
  }
  if(!ds.length) return 180;
  ds.sort((a,b)=>a-b);
  const med=ds[ds.length>>1];
  return clamp(Math.round(Math.max(180,med*6)),180,1800);
}

function buildData(){
  const map=new Map();
  for(const ds of datasets){
    for(const src of ds.rows){
      const raw=src[ds.timeCol];
      if(raw===undefined||raw===null||String(raw).trim()==='') continue;
      let t=Number(raw);
      if(!Number.isFinite(t)) continue;
      if(t>1e12) t/=1000;
      let row=map.get(t);
      if(!row){ row={t}; map.set(t,row); }
      for(const key of Object.keys(ds.cols)){
        const rawV=src[ds.cols[key]];
        if(rawV===undefined||rawV===null) continue;
        const str=String(rawV).trim(); if(!str) continue;
        let n=Number(str); if(!Number.isFinite(n)) continue;
        const bad=BAD[key]; if(bad&&bad.some(b=>Math.abs(n-b)<1e-6)) continue;
        const r=RANGE[key]; if(r&&(n<r[0]||n>r[1])) continue;
        if(ds.scales[key]) n*=ds.scales[key];
        if(row[key]===undefined||row[key]===null) row[key]=n;
        if(key==='gear'&&/^[PRNDSEB]$/i.test(str)) row.gearRaw=str.toUpperCase();
      }
    }
  }
  const rows=[...map.values()].sort((a,b)=>a.t-b.t);
  data.rows=rows;
  data.gap=computeGap(rows);
  detectMotorPower();
  for(let i=1;i<rows.length;i++){
    if(rows[i].t-rows[i-1].t>data.gap) continue;
    for(const k of ALL_KEYS){
      if((rows[i][k]===null||rows[i][k]===undefined)&&rows[i-1][k]!==null&&rows[i-1][k]!==undefined) rows[i][k]=rows[i-1][k];
    }
  }
  for(const r of rows){
    if(r.power===null||r.power===undefined){
      if(r.volt!==null&&r.volt!==undefined&&r.curr!==null&&r.curr!==undefined){
        const p=r.volt*r.curr/1000;
        if(p>=-400&&p<=400) r.power=p;
      }
    }
  }
  // 挡位映射(纯数字编码时按数据特征推断)
  data.gearMap=new Map();
  {
    const stat=new Map();
    for(const r of rows){
      if(r.gear===null||r.gear===undefined) continue;
      const k=Math.round(r.gear);
      let x=stat.get(k);
      if(!x){ x={n:0,moving:0,vmax:0,letter:null}; stat.set(k,x); }
      x.n++;
      const v=r.speed;
      if(v!==null&&v!==undefined){ if(v>=1) x.moving++; if(v>x.vmax) x.vmax=v; }
      if(r.gearRaw&&/^[PRNDSEB]$/.test(r.gearRaw)) x.letter=r.gearRaw;
    }
    const entries=[...stat.entries()];
    if(entries.length){
      entries.sort((a,b)=>b[1].vmax-a[1].vmax);
      const d=entries[0];
      data.gearMap.set(d[0], d[1].letter||'D');
      const rest=entries.slice(1);
      const p=rest.filter(e=>e[1].moving===0).sort((a,b)=>b[1].n-a[1].n)[0]||rest[0];
      if(p) data.gearMap.set(p[0], p[1].letter||'P');
      const others=rest.filter(e=>e!==p);
      const rr=others.slice().sort((a,b)=>b[1].moving-a[1].moving)[0];
      if(rr&&rr[1].moving>0) data.gearMap.set(rr[0], rr[1].letter||'R');
      for(const e of others){ if(!data.gearMap.has(e[0])) data.gearMap.set(e[0], e[1].letter||'N'); }
    }
  }
  computeSessions();
}
function gearName(v){
  if(v===null||v===undefined) return '';
  return data.gearMap.get(Math.round(v))||'';
}

/* ---------------- 路径(曲率/距离/世界坐标) ---------------- */
const TRACE={ key:null, path:[], stops:[], lcs:[], total:0 };
function replayTrace(sp){
  if(TRACE.key===sp.a) return TRACE;
  const rows=data.rows;
  const gmax=(()=>{ let m=0; for(let i=sp.i0;i<=sp.i1;i++){ const r=rows[i]; for(const x of [r.latAcc,r.longAcc]) if(x!==null&&x!==undefined) m=Math.max(m,Math.abs(x)); } return m; })();
  const isG=gmax<=2;
  const path=[]; let d=0, prev=null;
  for(let i=sp.i0;i<=sp.i1;i++){
    const r=rows[i];
    if(prev){
      const dt=r.t-prev.t;
      if(dt>0&&dt<=data.gap){
        const v0=prev.speed, v1=r.speed;
        const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
               :(v0!==null&&v0!==undefined)?v0
               :(v1!==null&&v1!==undefined)?v1:null;
        if(vv!==null&&vv>=0){
          const dd=vv/3.6*dt;
          d+=dd;
          const steer=(r.steer===null||r.steer===undefined)?null:r.steer;
          const lat=(r.latAcc===null||r.latAcc===undefined)?null:r.latAcc;
          const vMps=Math.max(1,vv/3.6);
          let k;
          if(steer!==null) k=clamp(-steer,-540,540)/540*(1/10.8);
          else if(lat!==null&&vv>3) k=clamp(lat*(isG?9.81:1)/(vMps*vMps),-0.05,0.05);
          else k=0;
          let slope=0;
          const a0=(prev.longAcc===null||prev.longAcc===undefined)?null:prev.longAcc;
          const a1=(r.longAcc===null||r.longAcc===undefined)?null:r.longAcc;
          const aRaw=(a0!==null&&a1!==null)?(a0+a1)/2:(a0!==null?a0:a1);
          if(aRaw!==null&&v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined){
            const acc=aRaw*(isG?9.81:1);
            const dvdt=((v1-v0)/3.6)/dt;
            slope=Math.asin(clamp((acc-dvdt)/9.81,-1,1));
          }
          const accP=(r.accPedal===null||r.accPedal===undefined)?null:r.accPedal;
          const brkP=(r.brake===null||r.brake===undefined)?null:r.brake;
          path.push({ t:r.t, d, k, v:vv, g:gearName(r.gear), la:lat, sl:slope, soc:(r.soc===null||r.soc===undefined)?null:r.soc, pe:accP, br:brkP });
        }
      }
    }
    prev=r;
  }
  // 坡度平滑
  {
    const SW=12;
    const slopes=path.map(e=>e.sl);
    for(let i=0;i<path.length;i++){
      let sum=0, cnt=0;
      for(let j=Math.max(0,i-SW);j<=Math.min(path.length-1,i+SW);j++){ sum+=slopes[j]; cnt++; }
      path[i].sl=clamp(sum/cnt,-0.12,0.12);
    }
  }
  // 世界坐标: x 右, z 前(初始朝 -z), th 航向
  {
    let x=0, z=0, th=0, y=0, pd=0;
    for(const e of path){
      const dd=e.d-pd; pd=e.d;
      th+=e.k*dd;
      x+=Math.sin(th)*dd;
      z-=Math.cos(th)*dd;
      y+=e.sl*dd;
      e.x=x; e.z=z; e.th=th; e.y=y;
    }
  }
  // 停车
  const stops=[];
  let run=null;
  for(const e of path){
    if(e.v<1){
      if(!run) run={t0:e.t,d0:e.d,t1:e.t,d1:e.d,g:new Set()};
      else { run.t1=e.t; run.d1=e.d; }
      if(e.g) run.g.add(e.g);
    } else if(run){ if(run.t1-run.t0>=4) stops.push(run); run=null; }
  }
  if(run&&run.t1-run.t0>=4) stops.push(run);
  // 走走停停的拥堵
  for(const st of stops) st.jam=false;
  for(let i=0;i<stops.length;){
    let j=i;
    while(j+1<stops.length){
      const a=stops[j], b=stops[j+1];
      if(a.g.has('R')||a.g.has('P')||b.g.has('R')||b.g.has('P')) break;
      let vmax=0;
      for(const e of path){ if(e.t>=a.t1&&e.t<=b.t0) vmax=Math.max(vmax,e.v); }
      if(b.t0-a.t1<=60&&b.d0-a.d1<=150&&b.d0-a.d1>=6&&vmax>=8&&vmax<=30) j++; else break;
    }
    if(j-i>=2) for(let kk=i;kk<=j;kk++) stops[kk].jam=true;
    i=Math.max(j,i+1);
  }
  // 换道(G 脉冲 + 方向盘方向)
  const lcs=[];
  {
    const gth=isG?0.10:1.0;
    let rr=null;
    const close=()=>{
      if(rr&&rr.t1-rr.t0>=0.8&&rr.t1-rr.t0<=5){
        const tm=(rr.t0+rr.t1)/2, kMean=rr.kSum/rr.n;
        const dir=kMean>0.0004?-1:(kMean<-0.0004?1:0);
        if(dir) lcs.push({tm,dir});
      }
      rr=null;
    };
    for(const e of path){
      if(e.v<45||e.la===null||e.la===undefined){ close(); continue; }
      if(Math.abs(e.la)>=gth){
        if(rr&&e.t-rr.t1<=2){ rr.t1=e.t; rr.kSum+=e.k; rr.n++; }
        else { close(); rr={t0:e.t,t1:e.t,kSum:e.k,n:1}; }
      } else if(rr&&e.t-rr.t1>1.2) close();
    }
    close();
  }
  // 地面高度: 当道路在同一位置上下重叠(桥梁/立交/盘桥)时, 地面取较低的一条,
  // 避免高度场把下面那条路埋掉(或让上面的桥看起来悬空)。
  {
    const n=path.length;
    const gnd=new Float32Array(n);
    for(let i=0;i<n;i++){
      const pi=path[i];
      let minY=pi.y;
      for(let j=i-1;j>=0;j--){
        const dj=pi.d-path[j].d;
        if(dj>220) break;
        if(dj<16) continue;
        const dx=pi.x-path[j].x, dz=pi.z-path[j].z;
        if(dx*dx+dz*dz<20*20 && path[j].y<minY-2.0) minY=path[j].y;
      }
      for(let j=i+1;j<n;j++){
        const dj=path[j].d-pi.d;
        if(dj>220) break;
        if(dj<16) continue;
        const dx=pi.x-path[j].x, dz=pi.z-path[j].z;
        if(dx*dx+dz*dz<20*20 && path[j].y<minY-2.0) minY=path[j].y;
      }
      gnd[i]=minY;
    }
    TRACE.ground=gnd;
    // 空间哈希: 地形顶点用它找最近的路段(立交/盘桥处不会认错上下层)
    const CELL=25, hash=new Map();
    for(let i=0;i<n;i++){
      const key=Math.floor(path[i].x/CELL)+','+Math.floor(path[i].z/CELL);
      let a=hash.get(key); if(!a){ a=[]; hash.set(key,a); } a.push(i);
    }
    TRACE.cell=CELL; TRACE.spatial=hash;
  }
  TRACE.key=sp.a; TRACE.path=path; TRACE.stops=stops; TRACE.lcs=lcs; TRACE.total=d;
  TRACE.isG=isG; TRACE.gmax=gmax;
  let maxP=0;
  for(let i=sp.i0;i<=sp.i1;i++){
    const p=rowMotorPower(rows[i]);
    if(p!==null && Math.abs(p)>maxP) maxP=Math.abs(p);
  }
  sp.maxP=maxP||60;
  sp.distKm=d/1000;
  sp.movingS=path.reduce((n,e)=>n+(e.v>=1?1:0),0);
  return TRACE;
}

function distAtTime(P,t){
  if(!P.length) return 0;
  if(t<=P[0].t) return 0;
  if(t>=P[P.length-1].t) return P[P.length-1].d;
  let lo=0, hi=P.length-1;
  while(lo<hi){ const m=(lo+hi)>>1; if(P[m].t<t) lo=m+1; else hi=m; }
  const b=P[lo], a=P[lo-1]||b;
  const f=b.t===a.t?1:clamp((t-a.t)/(b.t-a.t),0,1);
  return a.d+(b.d-a.d)*f;
}
function pathAt(d){
  const P=TRACE.path;
  if(!P.length) return {x:0,z:0,th:0,y:0,d:0};
  if(d<=P[0].d){ const e=P[0]; const dd=d-e.d; return {x:e.x+Math.sin(e.th)*dd, z:e.z-Math.cos(e.th)*dd, th:e.th, y:e.y+(e.sl||0)*dd, k:e.k||0, sl:e.sl||0, d}; }
  if(d>=P[P.length-1].d){ const e=P[P.length-1]; const dd=d-e.d; return {x:e.x+Math.sin(e.th)*dd, z:e.z-Math.cos(e.th)*dd, th:e.th, y:e.y+(e.sl||0)*dd, k:e.k||0, sl:e.sl||0, d}; }
  let lo=0, hi=P.length-1;
  while(lo<hi){ const m=(lo+hi)>>1; if(P[m].d<d) lo=m+1; else hi=m; }
  const b=P[lo], a=P[lo-1]||b;
  const f=b.d===a.d?1:clamp((d-a.d)/(b.d-a.d),0,1);
  return { x:lerp(a.x,b.x,f), z:lerp(a.z,b.z,f), th:lerp(a.th,b.th,f), y:lerp(a.y,b.y,f), k:lerp(a.k,b.k,f), sl:lerp(a.sl,b.sl,f), d };
}
function groundYAt(d){
  const P=TRACE.path, G=TRACE.ground;
  const y=pathAt(d).y;
  if(!P.length||!G) return y;
  if(d<=P[0].d) return Math.min(y, G[0]+(P[0].sl||0)*(d-P[0].d));
  if(d>=P[P.length-1].d) return Math.min(y, G[P.length-1]+(P[P.length-1].sl||0)*(d-P[P.length-1].d));
  let lo=0, hi=P.length-1;
  while(lo<hi){ const m=(lo+hi)>>1; if(P[m].d<d) lo=m+1; else hi=m; }
  const b=P[lo], a=P[lo-1]||b;
  const f=b.d===a.d?1:clamp((d-a.d)/(b.d-a.d),0,1);
  return Math.min(y, G[lo-1]+(G[lo]-G[lo-1])*f);
}
const GROUND_SINK=1.0;
function terrainYAt(d){ return groundYAt(d)-GROUND_SINK; }
// 地形高度: 最近路段, 但如果另一条明显更低的路段在 20 m 内(立交/上下层),
// 就落到较低的一条上, 保证下层路面不会被高度场埋掉。
function terrainHeightAt(wx, wz, fallbackD){
  const H=TRACE.spatial, P=TRACE.path;
  if(!H||!P.length) return terrainYAt(fallbackD);
  const CELL=TRACE.cell;
  const cx=Math.floor(wx/CELL), cz=Math.floor(wz/CELL);
  let best=-1, bd=Infinity, lowY=Infinity, lowD=0;
  for(let ix=cx-1; ix<=cx+1; ix++){
    for(let iz=cz-1; iz<=cz+1; iz++){
      const a=H.get(ix+','+iz);
      if(!a) continue;
      for(let k=0;k<a.length;k++){
        const j=a[k], p=P[j];
        const dx=p.x-wx, dz=p.z-wz, dd=dx*dx+dz*dz;
        if(dd<bd){ bd=dd; best=j; }
        if(dd<20*20 && p.y<lowY){ lowY=p.y; lowD=p.d; }
      }
    }
  }
  if(best<0) return terrainYAt(fallbackD);
  const y0=P[best].y;
  const y=(Math.abs(lowD-P[best].d)>30 && lowY<y0-2.0) ? lowY : y0;
  return y-GROUND_SINK;
}
function nearestPathIndex(wx, wz){
  const H=TRACE.spatial, P=TRACE.path;
  if(!H||!P.length) return -1;
  const CELL=TRACE.cell;
  const cx=Math.floor(wx/CELL), cz=Math.floor(wz/CELL);
  let best=-1, bd=Infinity;
  for(let ix=cx-1; ix<=cx+1; ix++){
    for(let iz=cz-1; iz<=cz+1; iz++){
      const a=H.get(ix+','+iz);
      if(!a) continue;
      for(let k=0;k<a.length;k++){
        const j=a[k], p=P[j];
        const dx=p.x-wx, dz=p.z-wz, dd=dx*dx+dz*dz;
        if(dd<bd){ bd=dd; best=j; }
      }
    }
  }
  return best;
}
function gradeAt(d){
  const P=TRACE.path;
  if(!P.length) return 0;
  if(d<=P[0].d) return P[0].sl;
  if(d>=P[P.length-1].d) return P[P.length-1].sl;
  let lo=0, hi=P.length-1;
  while(lo<hi){ const m=(lo+hi)>>1; if(P[m].d<d) lo=m+1; else hi=m; }
  const b=P[lo], a=P[lo-1]||b;
  const f=b.d===a.d?1:clamp((d-a.d)/(b.d-a.d),0,1);
  return lerp(a.sl,b.sl,f);
}
function sampleAtTime(t){
  const rows=data.rows;
  const sp=replaySpan(); if(!sp) return { v:0, pe:0, br:0, g:'' };
  let lo=sp.i0, hi=sp.i1;
  while(lo<hi){ const m=(lo+hi)>>1; if(rows[m].t<t) lo=m+1; else hi=m; }
  const b=rows[lo], a=rows[Math.max(sp.i0,lo-1)];
  const f=b.t===a.t?1:clamp((t-a.t)/(b.t-a.t),0,1);
  const num=(x)=>x===null||x===undefined?null:x;
  const lerpF=(x,y)=>{ const X=num(x), Y=num(y); if(X===null&&Y===null) return 0; if(X===null) return Y; if(Y===null) return X; return X+(Y-X)*f; };
  const norm=(x)=>{ x=num(x); if(x===null) return 0; return x<=1?x*100:x; };
  const pa=rowMotorPower(a), pb=rowMotorPower(b);
  const mp=(pa===null&&pb===null)
    ? lerpF(a.power,b.power)
    : (pa===null?pb:(pb===null?pa:pa+(pb-pa)*f));
  return {
    v: lerpF(a.speed,b.speed),
    pe: norm(a.accPedal)+ (norm(b.accPedal)-norm(a.accPedal))*f,
    br: norm(a.brake)+ (norm(b.brake)-norm(a.brake))*f,
    g: gearName(b.gear)||gearName(a.gear),
    mp: mp===null?0:mp,
    la: lerpF(a.latAcc,b.latAcc),
    lo: lerpF(a.longAcc,b.longAcc)
  };
}
function speedAtTime(t){
  const rows=data.rows;
  const sp=replaySpan(); if(!sp) return 0;
  let lo=sp.i0, hi=sp.i1;
  while(lo<hi){ const m=(lo+hi)>>1; if(rows[m].t<t) lo=m+1; else hi=m; }
  const b=rows[lo], a=rows[Math.max(sp.i0,lo-1)];
  const f=b.t===a.t?1:clamp((t-a.t)/(b.t-a.t),0,1);
  const va=(a.speed===null||a.speed===undefined)?0:a.speed;
  const vb=(b.speed===null||b.speed===undefined)?0:b.speed;
  return lerp(va,vb,f);
}

/* ============================================================
   Three.js 场景
   ============================================================ */
let stageEl=null;
const renderer=new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio||1));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62, 1, 0.5, 1600);
camera.rotation.order='YXZ';
scene.add(camera);

/* ---- 追踪相机: 自动向弯外侧后方偏转 + 鼠标拖动视角 ---- */
const CAM_PITCH=0.23, CAM_DIST=5.4;
const camCtl={ yaw:0, userYaw:0, userPitch:0, dist:CAM_DIST, dragging:false, lastX:0, lastY:0, pointerId:null };
{
  const dom=renderer.domElement;
  dom.style.touchAction='none';
  dom.style.cursor='grab';
  dom.addEventListener('pointerdown', e=>{
    camCtl.dragging=true; camCtl.pointerId=e.pointerId;
    camCtl.lastX=e.clientX; camCtl.lastY=e.clientY;
    dom.style.cursor='grabbing';
    try{ dom.setPointerCapture(e.pointerId); }catch(_){}
  });
  dom.addEventListener('pointermove', e=>{
    if(!camCtl.dragging||e.pointerId!==camCtl.pointerId) return;
    const dx=e.clientX-camCtl.lastX, dy=e.clientY-camCtl.lastY;
    camCtl.lastX=e.clientX; camCtl.lastY=e.clientY;
    camCtl.userYaw=clamp(camCtl.userYaw+dx*0.0055, -1.5, 1.5);
    camCtl.userPitch=clamp(camCtl.userPitch-dy*0.0040, -0.38, 0.78);
  });
  const endDrag=e=>{
    if(camCtl.pointerId!==null && e.pointerId!==camCtl.pointerId) return;
    camCtl.dragging=false; camCtl.pointerId=null;
    dom.style.cursor='grab';
  };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);
  dom.addEventListener('lostpointercapture', endDrag);
  dom.addEventListener('wheel', e=>{
    e.preventDefault();
    camCtl.dist=clamp(camCtl.dist*Math.exp(e.deltaY*0.0012), 3.0, 16);
  }, { passive:false });
}

/* ---- 天空 ---- */
const skyUniforms={
  top:{ value:new THREE.Color('#050a18') },
  horizon:{ value:new THREE.Color('#0c1730') },
  sunDir:{ value:new THREE.Vector3(0,1,0) },
  sunColor:{ value:new THREE.Color('#ffffff') },
  moonDir:{ value:new THREE.Vector3(0,-1,0) },
  moonColor:{ value:new THREE.Color('#cfd8ff') }
};
const skyMesh=new THREE.Mesh(
  new THREE.SphereGeometry(700, 32, 16),
  new THREE.ShaderMaterial({
    uniforms:skyUniforms,
    side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:`varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`
      uniform vec3 top, horizon, sunColor, moonColor;
      uniform vec3 sunDir, moonDir;
      varying vec3 vDir;
      void main(){
        vec3 d=normalize(vDir);
        float h=clamp(d.y*1.4,0.0,1.0);
        vec3 col=mix(horizon, top, pow(h,0.7));
        float sd=max(dot(d, normalize(sunDir)),0.0);
        col+=sunColor*(pow(sd,600.0)*2.0+pow(sd,12.0)*0.18);
        float md=max(dot(d, normalize(moonDir)),0.0);
        col+=moonColor*(pow(md,900.0)*1.6+pow(md,24.0)*0.10);
        gl_FragColor=vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
  })
);
skyMesh.frustumCulled=false;
scene.add(skyMesh);

/* ---- 星空 ---- */
{
  const n=900, pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const u=Math.random()*TAU, v=Math.random()*0.75+0.05;
    const rr=680;
    pos[i*3]=Math.cos(u)*Math.cos(v)*rr;
    pos[i*3+1]=Math.sin(v)*rr;
    pos[i*3+2]=Math.sin(u)*Math.cos(v)*rr;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos,3));
  var stars=new THREE.Points(g, new THREE.PointsMaterial({ color:0xdfe8ff, size:1.6, sizeAttenuation:false, transparent:true, opacity:0, depthWrite:false }));
  stars.frustumCulled=false;
  scene.add(stars);
}

/* ---- 灯光 ---- */
const sunLight=new THREE.DirectionalLight(0xffffff, 0);
sunLight.position.set(100,200,100);
scene.add(sunLight);
const moonLight=new THREE.DirectionalLight(0x9fb4e0, 0);
scene.add(moonLight);
const hemi=new THREE.HemisphereLight(0x334466, 0x1a1f16, 0.4);
scene.add(hemi);

/* ---- 雾 ---- */
scene.fog=new THREE.Fog(0x0c1730, 90, 420);

/* ---- 地面 / 远山 ---- */
const hills=new THREE.Group();
{
  const mat=new THREE.MeshStandardMaterial({ color:0x121c29, roughness:1 });
  for(let i=0;i<16;i++){
    const a=i/16*TAU+Math.random()*0.2;
    const rr=330+Math.random()*160;
    const h=90+Math.random()*90;
    const cone=new THREE.Mesh(new THREE.ConeGeometry(90+Math.random()*120, h, 6), mat);
    cone.position.set(Math.cos(a)*rr, h/2-4, Math.sin(a)*rr);
    cone.rotation.y=Math.random()*TAU;
    hills.add(cone);
  }
}
scene.add(hills);

/* ---- 道路: 跟随坡度的带状几何 ---- */
const MAXS=170;
function createStrip(opt){
  const geo=new THREE.BufferGeometry();
  const pos=new Float32Array(MAXS*2*3);
  const uv=new Float32Array(MAXS*2*2);
  const idx=[];
  for(let i=0;i<MAXS-1;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  const pAttr=new THREE.BufferAttribute(pos,3); pAttr.setUsage(THREE.DynamicDrawUsage);
  const uAttr=new THREE.BufferAttribute(uv,2); uAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setIndex(idx); geo.setAttribute('position',pAttr); geo.setAttribute('uv',uAttr);
  const nrm=new Float32Array(MAXS*2*3);
  for(let i=0;i<MAXS*2;i++) nrm[i*3+1]=1;
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm,3));
  const mat=opt.standard
    ? new THREE.MeshStandardMaterial({ color:opt.color||0xffffff, map:opt.map||null, roughness:opt.roughness===undefined?0.9:opt.roughness, metalness:0.02, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 })
    : new THREE.MeshBasicMaterial({ color:opt.color||0xffffff, map:opt.map||null, transparent:true, opacity:opt.opacity===undefined?1:opt.opacity, depthWrite:false, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
  const mesh=new THREE.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=opt.order||0;
  scene.add(mesh);
  return { geo, mat, opt, mesh };
}
function updateStrip(st, dNow, laneShift){
  const o=st.opt;
  const pos=st.geo.attributes.position.array, uv=st.geo.attributes.uv.array;
  for(let i=0;i<MAXS;i++){
    const zz=-7.0+i*1.1;
    const q=pathAt(dNow+zz);
    const nx=Math.cos(q.th), nz=Math.sin(q.th);
    const cx0=q.x-laneShift*nx, cz0=q.z-laneShift*nz;
    const off=typeof o.offset==='function'?o.offset(zz,dNow+zz):(o.offset||0);
    const hw=typeof o.width==='function'?o.width(zz,dNow+zz):(o.width||0);
    const y=q.y+(o.yOff||0);
    if(o.vertical){
      let y0=y, hh=o.height||0.8;
      if(o.toGround){
        // 梁体高度随桥面离地高度变化: 低桥时一直落到地面, 高桥时留出桥墩的空间
        hh=clamp(q.y-terrainYAt(dNow+zz)+0.3, 1.0, 6.0);
        y0=q.y-hh;
      }
      pos[i*6+0]=cx0+nx*off; pos[i*6+1]=y0;   pos[i*6+2]=cz0+nz*off;
      pos[i*6+3]=cx0+nx*off; pos[i*6+4]=y0+hh; pos[i*6+5]=cz0+nz*off;
    } else {
      const yA=y+(o.yA||0), yB=y+(o.yB||0);
      pos[i*6+0]=cx0+nx*(off-hw); pos[i*6+1]=yA; pos[i*6+2]=cz0+nz*(off-hw);
      pos[i*6+3]=cx0+nx*(off+hw); pos[i*6+4]=yB; pos[i*6+5]=cz0+nz*(off+hw);
    }
    uv[i*4+0]=0; uv[i*4+1]=(dNow+zz)/(o.vScale||12);
    uv[i*4+2]=1; uv[i*4+3]=(dNow+zz)/(o.vScale||12);
  }
  st.geo.attributes.position.needsUpdate=true;
  st.geo.attributes.uv.needsUpdate=true;
}
function makeAsphaltTexture(){
  const c=document.createElement('canvas'); c.width=256; c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#2e3138'; g.fillRect(0,0,256,512);
  for(let i=0;i<12000;i++){
    const x=Math.random()*256, y=Math.random()*512;
    const v=36+Math.random()*28;
    g.fillStyle=`rgba(${v},${v},${v+2},${0.35+Math.random()*0.4})`;
    g.fillRect(x,y,1+Math.random()*2,1+Math.random()*2);
  }
  for(const u of [0.30,0.70]){
    const grd=g.createLinearGradient((u-0.09)*256,0,(u+0.09)*256,0);
    grd.addColorStop(0,'rgba(0,0,0,0)'); grd.addColorStop(.5,'rgba(0,0,0,.16)'); grd.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=grd; g.fillRect((u-0.09)*256,0,0.18*256,512);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.ClampToEdgeWrapping; tex.wrapT=THREE.RepeatWrapping;
  tex.anisotropy=8; tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function makeDashTexture(){
  const c=document.createElement('canvas'); c.width=8; c.height=64;
  const g=c.getContext('2d');
  g.fillStyle='rgba(255,255,255,1)';
  g.fillRect(1,0,6,22);           // 12 m 一个周期,实线约 4 m
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.ClampToEdgeWrapping; tex.wrapT=THREE.RepeatWrapping;
  return tex;
}
function makeRailTexture(){
  const c=document.createElement('canvas'); c.width=32; c.height=128;
  const g=c.getContext('2d');
  g.clearRect(0,0,32,128);
  // 立柱(每 6 m 一根)
  g.fillStyle='rgba(148,158,172,.95)';
  g.fillRect(0,0,19,9);
  // 波形护栏板
  g.fillStyle='rgba(206,214,226,.95)';
  g.fillRect(17,0,9,128);
  g.fillStyle='rgba(176,186,200,.95)';
  g.fillRect(24,0,2,128);
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.ClampToEdgeWrapping; tex.wrapT=THREE.RepeatWrapping;
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function makeConcreteTexture(){
  const c=document.createElement('canvas'); c.width=64; c.height=64;
  const g=c.getContext('2d');
  g.fillStyle='#8b8f96'; g.fillRect(0,0,64,64);
  for(let i=0;i<900;i++){
    const v=120+Math.random()*46;
    g.fillStyle=`rgba(${v},${v},${v+4},${0.14+Math.random()*0.22})`;
    g.fillRect(Math.random()*64,Math.random()*64,1+Math.random()*2,1+Math.random()*2);
  }
  g.fillStyle='rgba(44,48,54,.4)'; g.fillRect(0,0,64,2);
  g.fillStyle='rgba(255,255,255,.10)'; g.fillRect(0,2,64,1);
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.ClampToEdgeWrapping; tex.wrapT=THREE.RepeatWrapping;
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
// 高度场地形: 跟随相机的网格, 每个顶点高度取自路面高程
const TER_SIZE=1800, TER_SEG=120;
const terrainGeo=new THREE.PlaneGeometry(TER_SIZE,TER_SIZE,TER_SEG,TER_SEG);
terrainGeo.rotateX(-Math.PI/2);
const terrainMat=new THREE.MeshStandardMaterial({ color:0x1b241b, roughness:1 });
const terrainMesh=new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.frustumCulled=false;
scene.add(terrainMesh);
function updateTerrain(dNow, car){
  const arr=terrainGeo.attributes.position.array;
  for(let i=0;i<arr.length;i+=3){
    const wx=car.x+arr[i], wz=car.z+arr[i+2];
    arr[i+1]=terrainHeightAt(wx,wz,dNow);
  }
  terrainGeo.attributes.position.needsUpdate=true;
  terrainMesh.position.set(car.x, 0, car.z);
}
const roadStrip=createStrip({ offset:0, width:4.2, map:makeAsphaltTexture(), standard:true, roughness:0.93, yOff:0, order:1, vScale:12 });
const edgeLStrip=createStrip({ offset:-3.5, width:0.07, color:0xe8eef6, yOff:0.02, order:2 });
const edgeRStrip=createStrip({ offset: 3.5, width:0.07, color:0xe8eef6, yOff:0.02, order:2 });
const centerStrip=createStrip({ offset:0, width:0.07, color:0xe8eef6, map:makeDashTexture(), yOff:0.02, order:2 });
const railTex=makeRailTexture();
const railLStrip=createStrip({ offset:-4.55, vertical:true, height:0.8, map:railTex, yOff:0.0, order:2, vScale:6 });
const railRStrip=createStrip({ offset: 4.55, vertical:true, height:0.8, map:railTex, yOff:0.0, order:2, vScale:6 });
// 桥面侧壁(梁体): 路面高于地面时看起来是有厚度的桥, 而不是悬空的薄片
// 路肩/路堤: 跟随道路, 从路缘降到地形高度, 保证近处永远看到的是精细网格
function vergeOuter(dd){
  const q=pathAt(dd), gy=groundYAt(dd);
  const elev=q.y-gy, k=Math.abs(q.k||0);
  const maxOuter=Math.min(10.5, 0.72/Math.max(k,1e-4));
  const taper=clamp((1.4-elev)/0.9,0,1);   // 上桥时收窄, 桥身交给梁体和桥墩
  return 4.3+(maxOuter-4.3)*taper;
}
const vergeLStrip=createStrip({ offset:(zz,dd)=>-(4.3+vergeOuter(dd))/2, width:(zz,dd)=>(vergeOuter(dd)-4.3)/2,
  standard:true, roughness:1, yA:-GROUND_SINK-0.05, yB:-0.05, order:0, vScale:12 });
const vergeRStrip=createStrip({ offset:(zz,dd)=> (4.3+vergeOuter(dd))/2, width:(zz,dd)=>(vergeOuter(dd)-4.3)/2,
  standard:true, roughness:1, yA:-0.05, yB:-GROUND_SINK-0.05, order:0, vScale:12 });
vergeLStrip.mesh.material=terrainMat; vergeRStrip.mesh.material=terrainMat;
const concTex=makeConcreteTexture();
const deckLStrip=createStrip({ offset:-4.3, vertical:true, toGround:true, map:concTex, order:1, vScale:4 });
const deckRStrip=createStrip({ offset: 4.3, vertical:true, toGround:true, map:concTex, order:1, vScale:4 });
const roadMat=roadStrip.mat;
const STRIPS=[vergeLStrip, vergeRStrip, roadStrip, edgeLStrip, edgeRStrip, centerStrip, railLStrip, railRStrip, deckLStrip, deckRStrip];
const lineMats=[edgeLStrip.mat, edgeRStrip.mat, centerStrip.mat, railLStrip.mat, railRStrip.mat, deckLStrip.mat, deckRStrip.mat];

/* ---- 前灯光斑(夜间) ---- */
const POOLS=60;
const poolGeo=new THREE.BufferGeometry();
{
  const pos=new Float32Array(POOLS*2*3);
  const uv=new Float32Array(POOLS*2*2);
  const idx=[];
  for(let i=0;i<POOLS-1;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  const pAttr=new THREE.BufferAttribute(pos,3); pAttr.setUsage(THREE.DynamicDrawUsage);
  const uAttr=new THREE.BufferAttribute(uv,2); uAttr.setUsage(THREE.DynamicDrawUsage);
  poolGeo.setIndex(idx); poolGeo.setAttribute('position',pAttr); poolGeo.setAttribute('uv',uAttr);
}
function makePoolTexture(){
  const c=document.createElement('canvas'); c.width=128; c.height=256;
  const g=c.getContext('2d');
  const img=g.createImageData(128,256);
  for(let y=0;y<256;y++){
    const v=1-y/256;                       // 上=远 下=近
    const av=Math.pow(v,1.6)*0.9+0.1*v;
    for(let x=0;x<128;x++){
      const u=(x/128-0.5)*2;
      const au=Math.exp(-u*u*2.2);
      const a=Math.min(1, av*au);
      const i=(y*128+x)*4;
      img.data[i]=255; img.data[i+1]=238; img.data[i+2]=205; img.data[i+3]=Math.round(a*255);
    }
  }
  g.putImageData(img,0,0);
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.ClampToEdgeWrapping;
  return tex;
}
const poolMat=new THREE.MeshBasicMaterial({ map:makePoolTexture(), transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false });
const poolMesh=new THREE.Mesh(poolGeo, poolMat);
poolMesh.frustumCulled=false;
poolMesh.renderOrder=3;
scene.add(poolMesh);

/* ---- 车灯 ---- */
function makeHeadlight(sx){
  const sp=new THREE.SpotLight(0xfff0cf, 0, 90, 0.55, 0.6, 1.3);
  sp.position.set(sx, 0.8, -0.2);
  sp.target.position.set(sx*1.4, -0.2, -28);
  camera.add(sp); camera.add(sp.target);
  return sp;
}
const headL=makeHeadlight(-0.75), headR=makeHeadlight(0.75);

/* ---- 路边物件(每段行程重建) ---- */
const propGroup=new THREE.Group();
scene.add(propGroup);
let propMeshes=[];
function disposeProps(){
  for(const m of propMeshes){ propGroup.remove(m); if(m.geometry) m.geometry.dispose(); if(m.material) m.material.dispose(); }
  propMeshes=[];
}
function nearOtherRoad(x,z,d,rad){
  const P=TRACE.path;
  for(let i=0;i<P.length;i++){
    if(Math.abs(P[i].d-d)<14) continue;
    const dx=P[i].x-x, dz=P[i].z-z;
    if(dx*dx+dz*dz<rad*rad) return true;
  }
  return false;
}
function buildProps(){
  disposeProps();
  const P=TRACE.path;
  if(!P.length) return;
  const total=TRACE.total;
  const trees=[], lamps=[], piers=[];
  const rnd=(()=>{ let s=12345; return ()=>{ s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff; }; })();
  for(let d=10; d<total-10; d+=12.5){
    for(const side of [-1,1]){
      if(rnd()<0.14) continue;
      const off=side*(6.2+rnd()*5.0);
      const q=pathAt(d);
      const x=q.x+Math.cos(q.th)*off;
      const z=q.z+Math.sin(q.th)*off;
      // 树/灯立在地面上(桥下就是桥下的地面), 不跟着桥面升高;
      // 用和地形同一个最近路段函数, 保证和地形高度完全一致
      const j=nearestPathIndex(x,z);
      const dd=j>=0?TRACE.path[j].d:d;
      const y0=terrainHeightAt(x,z,dd);
      const yx=terrainHeightAt(x+3,z,dd), yz=terrainHeightAt(x,z+3,dd);
      if(Math.max(Math.abs(yx-y0),Math.abs(yz-y0))>1.4) continue;  // 陡坡/挡墙上不放树
      const y=y0-0.05;
      if(q.y-y>1.2) continue;  // 落在桥下/立交夹缝里的位置不放树
      if(nearOtherRoad(x,z,d,11)) continue;
      const slot=Math.round(d/12.5);
      if((slot%8===3||slot%8===6)&&rnd()<0.8) lamps.push({x,y,z,rot:q.th+(side<0?0:Math.PI)});
      else trees.push({x,y,z,s:0.7+rnd()*0.8,rot:rnd()*TAU});
    }
  }
  // 高架段桥墩: 桥面离地较高时, 每 22 m 一根, 从地面撑到梁底
  for(let d=18; d<total-18; d+=22){
    const q=pathAt(d), gy=terrainYAt(d);
    const h=q.y-gy;
    if(h>6.5 && !nearOtherRoad(q.x,q.z,d,5.5)) piers.push({x:q.x,z:q.z,y:gy,h:h-6.0,rot:-q.th});
  }
  const mk=(geo,mat,list,place)=>{
    if(!list.length) return;
    const im=new THREE.InstancedMesh(geo,mat,list.length);
    const m=new THREE.Matrix4();
    list.forEach((it,i)=>{ place(it,m); im.setMatrixAt(i,m); });
    im.instanceMatrix.needsUpdate=true;
    im.frustumCulled=false;
    propGroup.add(im); propMeshes.push(im);
  };
  const trunkGeo=new THREE.CylinderGeometry(0.13,0.2,1.5,6); trunkGeo.translate(0,0.75,0);
  const leafGeo=new THREE.ConeGeometry(1.45,4.4,7); leafGeo.translate(0,2.6,0);
  const trunkMat=new THREE.MeshStandardMaterial({ color:0x3a2c20, roughness:1 });
  const leafMat=new THREE.MeshStandardMaterial({ color:0x1f4a2c, roughness:1 });
  const q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
  mk(trunkGeo,trunkMat,trees,(it,m)=>{ m.compose(new THREE.Vector3(it.x,it.y,it.z), q.setFromAxisAngle(up,it.rot), new THREE.Vector3(it.s,it.s,it.s)); });
  mk(leafGeo,leafMat,trees,(it,m)=>{ m.compose(new THREE.Vector3(it.x,it.y,it.z), q.setFromAxisAngle(up,it.rot), new THREE.Vector3(it.s,it.s,it.s)); });
  const poleGeo=new THREE.CylinderGeometry(0.06,0.09,5.2,6); poleGeo.translate(0,2.6,0);
  const headGeo=new THREE.BoxGeometry(0.55,0.14,0.3); headGeo.translate(0,5.25,0);
  const poleMat=new THREE.MeshStandardMaterial({ color:0x4a5260, roughness:0.8 });
  const lampMat=new THREE.MeshBasicMaterial({ color:0xffd9a0 });
  mk(poleGeo,poleMat,lamps,(it,m)=>{ m.compose(new THREE.Vector3(it.x,it.y,it.z), q.setFromAxisAngle(up,it.rot), new THREE.Vector3(1,1,1)); });
  mk(headGeo,lampMat,lamps,(it,m)=>{ m.compose(new THREE.Vector3(it.x,it.y,it.z), q.setFromAxisAngle(up,it.rot), new THREE.Vector3(1,1,1)); });
  if(piers.length){
    const pierGeo=new THREE.BoxGeometry(1,1,1); pierGeo.translate(0,0.5,0);
    const pierMat=new THREE.MeshStandardMaterial({ color:0x8d9096, roughness:0.95 });
    const im=new THREE.InstancedMesh(pierGeo,pierMat,piers.length);
    const m=new THREE.Matrix4(), qt=new THREE.Quaternion(), up2=new THREE.Vector3(0,1,0);
    piers.forEach((it,i)=>{
      qt.setFromAxisAngle(up2,it.rot);
      m.compose(new THREE.Vector3(it.x,it.y,it.z), qt, new THREE.Vector3(2.6,it.h,1.4));
      im.setMatrixAt(i,m);
    });
    im.instanceMatrix.needsUpdate=true; im.frustumCulled=false;
    propGroup.add(im); propMeshes.push(im);
  }
}

/* ---- 堵车车流 ---- */
const jamGroup=new THREE.Group();
scene.add(jamGroup);
const jamCars=[];
{
  const bodyMat=new THREE.MeshStandardMaterial({ color:0x2c3446, roughness:0.6, metalness:0.2 });
  const cabMat=new THREE.MeshStandardMaterial({ color:0x0f141d, roughness:0.4 });
  const tailMat=new THREE.MeshBasicMaterial({ color:0xff3b30 });
  for(let i=0;i<5;i++){
    const grp=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.55,4.3), bodyMat); body.position.y=0.35; grp.add(body);
    const cab=new THREE.Mesh(new THREE.BoxGeometry(1.55,0.5,2.1), cabMat); cab.position.set(0,0.85,0.15); grp.add(cab);
    for(const sx of [-0.62,0.62]){
      const tl=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.12,0.06), tailMat); tl.position.set(sx,0.48,2.16); grp.add(tl);
    }
    grp.visible=false;
    jamGroup.add(grp); jamCars.push(grp);
  }
}
const JAM_Z=[9,15,23,33,46];

/* ---- 鹈鹕骑手 (ego bike) ---- */
const RM={
  frame:new THREE.MeshStandardMaterial({ color:0x0f7d74, roughness:0.35, metalness:0.55 }),
  metal:new THREE.MeshStandardMaterial({ color:0xb9c4cc, roughness:0.28, metalness:0.85 }),
  tire:new THREE.MeshStandardMaterial({ color:0x0b0c0e, roughness:0.95 }),
  saddle:new THREE.MeshStandardMaterial({ color:0x14181e, roughness:0.85 }),
  feather:new THREE.MeshStandardMaterial({ color:0xf4f6f2, roughness:0.82 }),
  feather2:new THREE.MeshStandardMaterial({ color:0xdfe4dc, roughness:0.9 }),
  tip:new THREE.MeshStandardMaterial({ color:0x2a2f36, roughness:0.8 }),
  beak:new THREE.MeshStandardMaterial({ color:0xf4a63c, roughness:0.55 }),
  pouch:new THREE.MeshStandardMaterial({ color:0xef935f, roughness:0.65 }),
  leg:new THREE.MeshStandardMaterial({ color:0xef8a3c, roughness:0.7 }),
  eye:new THREE.MeshStandardMaterial({ color:0x0d0d0f, roughness:0.25 }),
  grip:new THREE.MeshStandardMaterial({ color:0x1a1a1e, roughness:0.9 }),
  chain:new THREE.MeshStandardMaterial({ color:0x3a3f46, roughness:0.55, metalness:0.7 }),
  reflector:new THREE.MeshStandardMaterial({ color:0xff7a2a, roughness:0.4, emissive:0x361000, emissiveIntensity:0.6 }),
  white:new THREE.MeshBasicMaterial({ color:0xffffff })
};
const R_UNIT_SPHERE=new THREE.SphereGeometry(1,18,12);
function rBlob(rx,ry,rz,mat,x,y,z){
  const m=new THREE.Mesh(R_UNIT_SPHERE,mat);
  m.scale.set(rx,ry,rz); m.position.set(x,y,z);
  return m;
}
function rTube(a,b,r,mat,seg){
  const dir=b.clone().sub(a), len=dir.length()||1e-4;
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,seg||8,1,false),mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  return m;
}
function rWheel(){
  const g=new THREE.Group();
  const tire=new THREE.Mesh(new THREE.TorusGeometry(0.33,0.028,10,32),RM.tire); tire.rotation.y=Math.PI/2; g.add(tire);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.302,0.010,6,28),RM.metal); rim.rotation.y=Math.PI/2; g.add(rim);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.030,0.030,0.105,12),RM.metal); hub.rotation.z=Math.PI/2; g.add(hub);
  for(const sx of [-0.040,0.040]){
    const fl=new THREE.Mesh(new THREE.CylinderGeometry(0.052,0.052,0.008,12),RM.metal);
    fl.rotation.z=Math.PI/2; fl.position.x=sx; g.add(fl);
  }
  for(let i=0;i<16;i++){
    const a=i/16*TAU, sx=(i%2?1:-1)*0.032;
    g.add(rTube(new THREE.Vector3(sx,0,0), new THREE.Vector3(0,Math.cos(a)*0.298,Math.sin(a)*0.298),0.0032,RM.metal,4));
  }
  const valve=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.036,6),RM.metal);
  valve.position.set(0,0.292,0); g.add(valve);
  const refl=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.048,0.028),RM.reflector);
  refl.position.set(0.043,0.20,0); g.add(refl);
  return g;
}
function makeBone(r0,r1,mat){
  const g=new THREE.CylinderGeometry(r0,r1,1,8,1,false); g.translate(0,0.5,0);
  const m=new THREE.Mesh(g,mat); m.frustumCulled=false; return m;
}
function placeBone(m,a,b){
  const dir=b.clone().sub(a), len=dir.length()||1e-4;
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  m.scale.set(1,len,1);
}
function solveLeg(hip,foot,L1,L2){
  const dy=foot.y-hip.y, dz=foot.z-hip.z;
  const D=Math.min(Math.hypot(dy,dz), L1+L2-1e-4);
  const base=Math.atan2(dy,dz);
  const ca=Math.acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1));
  const ang=base-ca;   // 膝盖向前(-z)弯
  return new THREE.Vector3(hip.x, hip.y+Math.sin(ang)*L1, hip.z+Math.cos(ang)*L1);
}

const riderRoot=new THREE.Group();
scene.add(riderRoot);
const riderLean=new THREE.Group();
riderRoot.add(riderLean);

// 影子
function makeShadowTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d');
  const grd=g.createRadialGradient(64,64,6,64,64,62);
  grd.addColorStop(0,'rgba(0,0,0,.55)'); grd.addColorStop(0.55,'rgba(0,0,0,.30)'); grd.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grd; g.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c);
}
{
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.7),
    new THREE.MeshBasicMaterial({ map:makeShadowTexture(), transparent:true, depthWrite:false, opacity:0.85 }));
  sh.rotation.x=-Math.PI/2; sh.position.set(0,0.02,0.1);
  riderRoot.add(sh);
}

// 自行车几何
const BB=new THREE.Vector3(0,0.30,0.10);
const SEAT=new THREE.Vector3(0,0.64,0.30);
const HEADB=new THREE.Vector3(0,0.42,-0.34);
const HEADT=new THREE.Vector3(0,0.64,-0.30);
const RHUB=new THREE.Vector3(0,0.33,0.52);
const FHUB=new THREE.Vector3(0,0.33,-0.52);
const bikeFrame=new THREE.Group(); riderLean.add(bikeFrame);
bikeFrame.add(rTube(BB,SEAT,0.026,RM.frame));
bikeFrame.add(rTube(BB,HEADB,0.030,RM.frame));
bikeFrame.add(rTube(SEAT,HEADT,0.024,RM.frame));
bikeFrame.add(rTube(HEADB,HEADT,0.034,RM.frame));
{
  const shell=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.14,12),RM.frame);
  shell.rotation.z=Math.PI/2; shell.position.copy(BB); bikeFrame.add(shell);
}
for(const sx of [-0.05,0.05]){
  bikeFrame.add(rTube(new THREE.Vector3(sx,BB.y,BB.z), new THREE.Vector3(sx,RHUB.y,RHUB.z),0.014,RM.frame,6));
  bikeFrame.add(rTube(new THREE.Vector3(sx,SEAT.y,SEAT.z), new THREE.Vector3(sx,RHUB.y,RHUB.z),0.014,RM.frame,6));
}
bikeFrame.add(rTube(SEAT,new THREE.Vector3(0,0.74,0.32),0.016,RM.metal,6));
bikeFrame.add(rBlob(0.075,0.03,0.16,RM.saddle,0,0.76,0.30));
// 链条 + 飞轮 + 后拨
{
  const cx=0.066;
  bikeFrame.add(rTube(new THREE.Vector3(cx,BB.y+0.085,BB.z), new THREE.Vector3(cx,RHUB.y+0.042,RHUB.z),0.0055,RM.chain,4));
  bikeFrame.add(rTube(new THREE.Vector3(cx,BB.y-0.085,BB.z), new THREE.Vector3(cx,RHUB.y-0.042,RHUB.z),0.0055,RM.chain,4));
  const sprocket=new THREE.Mesh(new THREE.TorusGeometry(0.042,0.007,5,18),RM.chain);
  sprocket.rotation.y=Math.PI/2; sprocket.position.set(cx,RHUB.y,RHUB.z); bikeFrame.add(sprocket);
  bikeFrame.add(rBlob(0.018,0.034,0.026,RM.chain,cx,RHUB.y-0.055,RHUB.z+0.02));
}
const wheelR=rWheel(); wheelR.name='wheelR'; wheelR.position.copy(RHUB); bikeFrame.add(wheelR);

// 前叉/车把(转向)
const fork=new THREE.Group(); fork.name='fork'; fork.position.copy(HEADT); bikeFrame.add(fork);
const wheelF=rWheel(); wheelF.name='wheelF'; wheelF.position.set(0,FHUB.y-HEADT.y,FHUB.z-HEADT.z); fork.add(wheelF);
for(const sx of [-0.05,0.05]) fork.add(rTube(new THREE.Vector3(sx,-0.02,0.0), new THREE.Vector3(sx,FHUB.y-HEADT.y,FHUB.z-HEADT.z),0.014,RM.frame,6));
fork.add(rTube(new THREE.Vector3(0,0.0,0.0),new THREE.Vector3(0,0.12,0.02),0.018,RM.metal,6));
fork.add(rTube(new THREE.Vector3(-0.22,0.12,0.02),new THREE.Vector3(0.22,0.12,0.02),0.014,RM.metal,8));
for(const sx of [-1,1]){
  fork.add(rTube(new THREE.Vector3(sx*0.16,0.12,0.02),new THREE.Vector3(sx*0.23,0.12,0.02),0.020,RM.grip,6));
  fork.add(rTube(new THREE.Vector3(sx*0.19,0.12,0.02),new THREE.Vector3(sx*0.13,0.155,0.05),0.008,RM.metal,5));
}
fork.add(rBlob(0.025,0.02,0.025,RM.metal,0.11,0.15,0.01));
{
  const basketMat=new THREE.MeshStandardMaterial({ color:0x8a5a2b, roughness:0.9 });
  const basket=new THREE.Mesh(new THREE.BoxGeometry(0.30,0.16,0.20), basketMat);
  basket.position.set(0,0.10,-0.30); fork.add(basket);
  const slatMat=new THREE.MeshStandardMaterial({ color:0x6f4522, roughness:0.95 });
  for(let i=-1;i<=1;i++){
    const slat=new THREE.Mesh(new THREE.BoxGeometry(0.302,0.012,0.012),slatMat);
    slat.position.set(0,0.10+i*0.05,-0.402); fork.add(slat);
    for(const sx of [-1,1]){
      const side=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.012,0.202),slatMat);
      side.position.set(sx*0.151,0.10+i*0.05,-0.30); fork.add(side);
    }
  }
  for(const sx of [-0.12,0.12]) fork.add(rTube(new THREE.Vector3(sx,0.02,-0.22),new THREE.Vector3(sx,-0.02,-0.32),0.006,RM.metal,4));
  const fish=new THREE.Mesh(new THREE.ConeGeometry(0.045,0.22,6), RM.beak);
  fish.position.set(0.07,0.24,-0.30); fish.rotation.z=0.35; fish.rotation.x=-0.2; fork.add(fish);
  const fish2=new THREE.Mesh(new THREE.ConeGeometry(0.032,0.17,6), RM.pouch);
  fish2.position.set(-0.07,0.22,-0.30); fish2.rotation.z=-0.45; fish2.rotation.x=0.15; fork.add(fish2);
  const refl=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.025,0.012),RM.reflector);
  refl.position.set(0,0.10,-0.402); fork.add(refl);
}
bikeFrame.add(rBlob(0.03,0.02,0.015,new THREE.MeshBasicMaterial({color:0xff3020}),0,0.62,0.42));

// 曲柄/牙盘
const crank=new THREE.Group(); crank.name='crank'; crank.position.copy(BB); riderLean.add(crank);
{
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.085,0.011,6,22),RM.metal);
  ring.rotation.y=Math.PI/2; ring.position.x=0.055; crank.add(ring);
  for(let i=0;i<14;i++){
    const a=i/14*TAU;
    const tooth=new THREE.Mesh(new THREE.BoxGeometry(0.010,0.014,0.010),RM.metal);
    tooth.position.set(0.055,Math.cos(a)*0.096,Math.sin(a)*0.096);
    crank.add(tooth);
  }
  for(const sx of [0.06,-0.06]){
    const dir=sx>0?1:-1;
    crank.add(rTube(new THREE.Vector3(sx,0,0), new THREE.Vector3(sx,0.17*dir,0),0.012,RM.metal,6));
  }
}
const pedals=[];
for(let i=0;i<2;i++){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.022,0.075),RM.grip); g.add(body);
  const refl=new THREE.Mesh(new THREE.BoxGeometry(0.010,0.026,0.048),RM.reflector);
  refl.position.x=(i===0?0.054:-0.054); g.add(refl);
  const spin=new THREE.Mesh(new THREE.CylinderGeometry(0.007,0.007,0.06,6),RM.metal);
  spin.rotation.z=Math.PI/2; spin.position.x=(i===0?-0.06:0.06); g.add(spin);
  riderLean.add(g); pedals.push(g);
}

// 鹈鹕 + 腿
const pelican=new THREE.Group(); riderLean.add(pelican);
pelican.add(rBlob(0.24,0.22,0.34,RM.feather,0,0.94,0.24));
pelican.add(rBlob(0.20,0.18,0.20,RM.feather2,0,0.90,0.02));
pelican.add(rBlob(0.15,0.13,0.16,RM.feather,0,0.84,0.02));
const tailG=new THREE.Group(); tailG.position.set(0,0.99,0.48); pelican.add(tailG);
tailG.add(rBlob(0.10,0.06,0.08,RM.feather2,0,0,0.02));
for(let i=-2;i<=2;i++){
  const tail=new THREE.Mesh(new THREE.ConeGeometry(0.036,0.24,5),RM.feather2);
  tail.position.set(i*0.042,0,0.08);
  tail.rotation.x=Math.PI/2-0.22;
  tail.rotation.z=i*0.13;
  tailG.add(tail);
}
const neck=new THREE.Group(); neck.position.set(0,1.02,0.04); pelican.add(neck);
for(let i=0;i<7;i++){
  const t=i/6;
  const r=0.118-0.032*t;
  neck.add(rBlob(r*0.92,r,r*0.92,RM.feather,0,0.02+t*0.24,-t*0.125));
}
const headG=new THREE.Group(); headG.name='head'; headG.position.set(0,0.30,-0.16); neck.add(headG);
headG.add(rBlob(0.105,0.095,0.11,RM.feather,0,0,0));
for(const sx of [-1,1]){
  headG.add(rBlob(0.019,0.021,0.019,RM.eye,sx*0.06,0.03,-0.02));
  headG.add(rBlob(0.006,0.007,0.006,RM.white,sx*0.064,0.037,-0.034));
}
for(let i=0;i<2;i++){
  const cr=new THREE.Mesh(new THREE.ConeGeometry(0.015,0.10,5),RM.feather2);
  cr.position.set(0,0.10,0.055+i*0.012); cr.rotation.x=0.55+i*0.18; headG.add(cr);
}
headG.add(rBlob(0.12,0.075,0.13,RM.frame,0,0.075,0.005));
headG.add(rBlob(0.125,0.018,0.135,RM.tip,0,0.045,0.005));
headG.add(rBlob(0.09,0.02,0.07,RM.frame,0,0.06,-0.10));
{
  const beak=new THREE.Mesh(new THREE.ConeGeometry(0.055,0.40,6),RM.beak);
  beak.rotation.x=-Math.PI/2-0.12;
  beak.position.set(0,-0.01,-0.24);
  headG.add(beak);
  headG.add(rBlob(0.06,0.055,0.17,RM.pouch,0,-0.07,-0.20));
}
// 手臂做成骨骼, 转向时跟着车把走
const arms=[];
for(const sx of [-1,1]){
  const upper=makeBone(0.045,0.034,RM.feather);
  const fore=makeBone(0.032,0.024,RM.feather);
  const hand=rBlob(0.042,0.034,0.048,RM.tip,0,0,0);
  const wing=rBlob(0.055,0.105,0.17,RM.feather2,sx*0.255,0.905,-0.005);
  wing.rotation.x=-0.15; wing.rotation.z=sx*0.08;
  const covert=rBlob(0.06,0.06,0.075,RM.feather,sx*0.21,0.99,0.055);
  pelican.add(upper,fore,hand,wing,covert);
  arms.push({sx,upper,fore,hand});
}
for(const sx of [-1,1]) for(let i=0;i<3;i++){
  const f=new THREE.Mesh(new THREE.ConeGeometry(0.032,0.17,5),RM.feather2);
  f.position.set(sx*(0.268+i*0.006),0.905-i*0.024,0.045+i*0.035);
  f.rotation.x=Math.PI/2+0.10; f.rotation.z=sx*(0.05+i*0.06);
  pelican.add(f);
}
const legs=[];
for(const sx of [1,-1]){
  const thigh=makeBone(0.034,0.026,RM.leg);
  const shin=makeBone(0.024,0.018,RM.leg);
  const knee=rBlob(0.035,0.035,0.035,RM.leg,0,0,0);
  const foot=new THREE.Group();
  for(let t=-1;t<=1;t++){
    const toe=new THREE.Mesh(new THREE.BoxGeometry(0.020,0.013,0.085),RM.leg);
    toe.position.set(t*0.026,-0.004,-0.040); toe.rotation.y=t*0.20; foot.add(toe);
  }
  const web=new THREE.Mesh(new THREE.BoxGeometry(0.070,0.007,0.045),RM.leg);
  web.position.set(0,-0.006,-0.030); foot.add(web);
  thigh.name='thigh'+(sx>0?'R':'L'); shin.name='shin'+(sx>0?'R':'L'); foot.name='foot'+(sx>0?'R':'L');
  const cuff=rBlob(0.052,0.075,0.062,RM.feather,sx*0.12,0.82,0.22);
  riderLean.add(thigh,shin,knee,foot,cuff);
  legs.push({ thigh, shin, knee, foot });
}

const Y_AXIS=new THREE.Vector3(0,1,0);
const riderState={ lean:0, pitch:0, wheel:0, wheelVel:0, crank:0, cad:0, v:0, accel:0 };
function updateRider(dt, car, k, v, animV){
  riderRoot.position.set(car.x, car.y, car.z);
  riderRoot.rotation.y=-car.th;
  // 侧倾: 向心加速度 a = v^2 * k, 像真车一样压弯
  const aLat=v*v*k;
  const targetLean=clamp(Math.atan2(aLat,9.81),-0.52,0.52);
  riderState.lean+=(targetLean-riderState.lean)*Math.min(1,dt*4.0);
  // 俯仰: 加减速时抬头/点头
  const dv=(v-riderState.v)/Math.max(dt,1e-3);
  riderState.v=v;
  riderState.accel+=(dv-riderState.accel)*Math.min(1,dt*3.0);
  const targetPitch=clamp(riderState.accel*0.012,-0.07,0.07);
  riderState.pitch+=(targetPitch-riderState.pitch)*Math.min(1,dt*4.0);
  riderLean.rotation.set(riderState.pitch,0,-riderState.lean);
  // 车轮: 带一点惯性, 暂停时慢慢停而不是瞬间定住
  const targetWheel=animV/0.33;
  riderState.wheelVel+=(targetWheel-riderState.wheelVel)*Math.min(1,dt*(animV>0.1?9:3));
  riderState.wheel-=riderState.wheelVel*dt;
  wheelR.rotation.x=riderState.wheel;
  wheelF.rotation.x=riderState.wheel;
  // 踏频: 随车速提高, 高速更快(约 160 rpm), 并做平滑
  const targetCad=animV>0.3?clamp(animV*2.4,1.2,17.0):0;
  riderState.cad+=(targetCad-riderState.cad)*Math.min(1,dt*(targetCad>riderState.cad?5.0:2.5));
  if(riderState.cad>0.02) riderState.crank-=riderState.cad*dt;
  crank.rotation.x=riderState.crank;
  const phi=riderState.crank;
  const bob=0.010*Math.sin(phi*2);
  // 车把/前轮: 方向盘 540° 对应转弯半径 10.8 m, 前轮角 = atan(轴距 / R)
  const delta=clamp(Math.atan(3.0*k),-0.32,0.32);
  fork.rotation.y=-delta;
  // 踏板 + 腿
  for(let i=0;i<2;i++){
    const s=i===0?1:-1;
    const a=phi+(s>0?0:Math.PI);
    const py=BB.y+0.17*Math.cos(a), pz=BB.z+0.17*Math.sin(a);
    pedals[i].position.set(s*0.12,py,pz);
    const hip=new THREE.Vector3(s*0.12,0.82,0.22);
    const foot=new THREE.Vector3(s*0.12,py+0.015,pz);
    const knee=solveLeg(hip,foot,0.36,0.36);
    const leg=legs[i];
    placeBone(leg.thigh,hip,knee);
    placeBone(leg.shin,knee,foot);
    leg.knee.position.copy(knee);
    leg.foot.position.set(s*0.12,py+0.012,pz);
  }
  // 手臂跟随车把: 转向时手仍握在把套上
  for(const arm of arms){
    const sx=arm.sx;
    const shoulder=new THREE.Vector3(sx*0.20,1.00,0.10);
    const grip=new THREE.Vector3(sx*0.23,0.12,0.02).applyAxisAngle(Y_AXIS,-delta).add(HEADT);
    grip.y-=bob;
    const elbow=shoulder.clone().lerp(grip,0.52);
    elbow.x=sx*0.30; elbow.y-=0.05; elbow.z+=0.03;
    placeBone(arm.upper,shoulder,elbow);
    placeBone(arm.fore,elbow,grip);
    arm.hand.position.copy(grip);
  }
  // 身体/头部: 踩踏起伏、颈部稳定、尾巴摆动
  pelican.position.y=bob;
  neck.rotation.z=riderState.lean*0.28;
  neck.rotation.x=0.02*Math.sin(phi*2+0.8);
  headG.rotation.y=-delta*0.65;
  headG.rotation.z=-riderState.lean*0.30;
  headG.rotation.x=0.025*Math.sin(phi*2+1.4);
  tailG.rotation.x=0.06*Math.sin(phi*2+0.4);
  tailG.rotation.y=0.04*Math.sin(phi);
}

/* ---- 雨 ---- */
const RAIN_N=900;
const rainGeo=new THREE.BufferGeometry();
const rainPos=new Float32Array(RAIN_N*2*3);
const rainDrops=[];
for(let i=0;i<RAIN_N;i++) rainDrops.push({ x:(Math.random()-0.5)*44, y:Math.random()*20, z:(Math.random()-0.5)*44 });
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos,3).setUsage(THREE.DynamicDrawUsage));
const rain=new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color:0x9fb4d8, transparent:true, opacity:0.35 }));
rain.frustumCulled=false;
scene.add(rain);

/* ============================================================
   时间 / 太阳 / 月亮 / 天气
   ============================================================ */
const LAT=35*Math.PI/180;
function sunPos(date){
  // 没有 GPS，按本机时区估算经度（每小时 15°），纬度取中纬度
  const LON=-date.getTimezoneOffset()/60*15;
  const start=new Date(date.getFullYear(),0,0);
  const doy=Math.floor((date-start)/86400000);
  const decl=23.44*Math.PI/180*Math.sin(TAU*(doy-81)/365);
  const utcH=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
  const solar=utcH+LON/15;
  const H=(solar-12)*15*Math.PI/180;
  const sinEl=Math.sin(LAT)*Math.sin(decl)+Math.cos(LAT)*Math.cos(decl)*Math.cos(H);
  const el=Math.asin(clamp(sinEl,-1,1));
  const cosAz=clamp((Math.sin(decl)-Math.sin(el)*Math.sin(LAT))/((Math.cos(el)*Math.cos(LAT))||1e-9),-1,1);
  let az=Math.acos(cosAz);
  if(Math.sin(H)>0) az=TAU-az;
  return { el, az };
}
function dirFromElAz(el,az){
  const ce=Math.cos(el);
  return new THREE.Vector3(Math.sin(az)*ce, Math.sin(el), -Math.cos(az)*ce);
}
const SKY_KEYS=[
  { el:-0.60, top:'#02040a', hor:'#070d1a', sun:'#000000', day:0 },
  { el:-0.18, top:'#071022', hor:'#16233d', sun:'#000000', day:0 },
  { el:-0.06, top:'#101a33', hor:'#4a3350', sun:'#7a4a30', day:0.05 },
  { el: 0.02, top:'#1d2a52', hor:'#d06a3c', sun:'#ff9a52', day:0.2 },
  { el: 0.10, top:'#274a7d', hor:'#f2a561', sun:'#ffb46b', day:0.45 },
  { el: 0.30, top:'#2a63a8', hor:'#9dc0e6', sun:'#fff1d6', day:0.85 },
  { el: 1.60, top:'#1f5ea8', hor:'#a9c9ea', sun:'#fff8ea', day:1 }
];
const C=(h)=>new THREE.Color(h);
function skyAt(el){
  let a=SKY_KEYS[0], b=SKY_KEYS[SKY_KEYS.length-1];
  for(let i=0;i<SKY_KEYS.length-1;i++){
    if(el>=SKY_KEYS[i].el&&el<=SKY_KEYS[i+1].el){ a=SKY_KEYS[i]; b=SKY_KEYS[i+1]; break; }
  }
  const f=clamp((el-a.el)/Math.max(1e-6,b.el-a.el),0,1);
  return {
    top:C(a.top).lerp(C(b.top),f),
    hor:C(a.hor).lerp(C(b.hor),f),
    sun:C(a.sun).lerp(C(b.sun),f),
    day:lerp(a.day,b.day,f)
  };
}
function autoWeather(dateMs){
  const day=Math.floor(dateMs/86400000);
  let h=(day*2654435761)>>>0;
  h^=h>>>15; h=Math.imul(h,2246822519)>>>0; h^=h>>>13;
  const m=h%100;
  return m<58?'clear':m<76?'cloudy':m<90?'fog':'rain';
}

/* ============================================================
   回放状态与 UI
   ============================================================ */
const replay={ t:0, playing:false, speed:10, lastTs:0, raf:null };
let sp=null;
let sessionIdx=0;
let weatherMode='auto';
let jamActive=false;
let lanePos=0;
let hostEl=null;
let active=false;

function replaySpan(){ return sp; }
function updateHUD(){
  const left=document.getElementById('r3dHudLeft');
  const right=document.getElementById('r3dHudRight');
  if(!sp){ if(left) left.innerHTML=''; if(right) right.innerHTML=''; return; }
  const smp=sampleAtTime(replay.t);
  const v=smp.v;
  const w=currentWeather(replay.t);
  const sun=sunPos(new Date(replay.t*1000));
  const icon=sun.el>0.02?'☀':(sun.el>-0.08?'🌇':'🌙');
  const wtxt=t3(w);
  const jamTxt=jamActive?' · '+t3('jam'):'';
  if(left) left.innerHTML=`${fmtClock(replay.t)} <small>${fmtDate(replay.t)}</small>`;
  if(right) right.innerHTML=`${icon} ${wtxt}${jamTxt}`;
  const spEl=document.getElementById('r3dSpeedVal'); if(spEl) spEl.textContent=String(Math.round(v));
  const gEl=document.getElementById('r3dGear'); if(gEl) gEl.textContent=smp.g||'–';
  const aEl=document.getElementById('r3dAcc'); if(aEl) aEl.style.width=clamp(smp.pe,0,100)+'%';
  const bEl=document.getElementById('r3dBrk'); if(bEl) bEl.style.width=clamp(smp.br,0,100)+'%';
  // 电机功率: 正=驱动, 负=能量回收; 以零为中心向两侧展开
  const pv=document.getElementById('r3dPwrVal');
  const pb=document.getElementById('r3dPwrBar');
  const pbox=document.getElementById('r3dPower');
  if(pv&&pb&&pbox){
    const kw=smp.mp||0;
    pv.textContent=(kw>=0?'+':'−')+Math.abs(kw).toFixed(1);
    pbox.classList.toggle('regen',kw<-0.05);
    const full=Math.max(30,sp.maxP||60);
    const w=clamp(Math.abs(kw)/full,0,1)*50;
    if(kw<0){ pb.style.left=(50-w)+'%'; pb.style.width=w+'%'; }
    else { pb.style.left='50%'; pb.style.width=w+'%'; }
  }
  // G 值: 横向/纵向加速度, 统一显示为 g
  const gl=document.getElementById('r3dGLat');
  const gn=document.getElementById('r3dGLon');
  const gd=document.getElementById('r3dGDot');
  if(gl&&gn&&gd){
    const f=TRACE.isG?1:(1/9.81);
    const aLat=(smp.la||0)*f, aLon=(smp.lo||0)*f;
    gl.textContent=(aLat>=0?'+':'−')+Math.abs(aLat).toFixed(2);
    gn.textContent=(aLon>=0?'+':'−')+Math.abs(aLon).toFixed(2);
    const R=20;
    const px=clamp(aLat/0.8,-1,1)*R;
    const py=clamp(-aLon/0.8,-1,1)*R;
    gd.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    const mag=Math.hypot(aLat,aLon);
    gd.style.background=mag>0.45?'#ff5a52':(mag>0.25?'#ff9f2e':'#7ee0c0');
  }
}

function currentWeather(t){
  if(weatherMode!=='auto') return weatherMode;
  return autoWeather(t*1000);
}

/* ---- 方向 / 天气影响光照 ---- */
function applyEnvironment(t){
  const { el, az }=sunPos(new Date(t*1000));
  const sunDir=dirFromElAz(el,az);
  const moonEl=clamp(-el*0.85+0.05,-0.2,1.2);
  const moonDir=dirFromElAz(moonEl, az+Math.PI);
  const weather=currentWeather(t);
  const cloudy=weather==='cloudy', foggy=weather==='fog', rainy=weather==='rain';
  const sky=skyAt(el);
  const day=sky.day;
  let hor=sky.hor.clone();
  if(cloudy) hor.lerp(C('#5b6472'), 0.45*day);
  if(foggy) hor.lerp(C('#7d8794'), 0.5*day);
  if(rainy) hor.lerp(C('#3c4654'), 0.5*day);
  const top=sky.top.clone();
  if(cloudy||rainy) top.lerp(hor, 0.35);
  skyUniforms.top.value.copy(top);
  skyUniforms.horizon.value.copy(hor);
  skyUniforms.sunDir.value.copy(sunDir);
  skyUniforms.moonDir.value.copy(moonDir);
  const sunDim=(cloudy?0.25:rainy?0.15:foggy?0.3:1);
  skyUniforms.sunColor.value.copy(sky.sun).multiplyScalar(sunDim);
  skyUniforms.moonColor.value.copy(C('#cfd8ff')).multiplyScalar(1-day);

  sunLight.position.copy(sunDir).multiplyScalar(300);
  sunLight.color.copy(sky.sun);
  sunLight.intensity=Math.max(0, Math.sin(el))*1.15*sunDim;
  moonLight.position.copy(moonDir).multiplyScalar(300);
  moonLight.intensity=(1-day)*0.22;
  hemi.color.copy(hor);
  hemi.groundColor.copy(C('#1a2118'));
  hemi.intensity=0.32+day*0.55;

  scene.fog.color.copy(hor);
  const fogNear=foggy?18:rainy?40:cloudy?70:90;
  const fogFar=foggy?140:rainy?210:cloudy?330:430;
  scene.fog.near=fogNear; scene.fog.far=fogFar;

  stars.material.opacity=clamp(1-day*1.4,0,1)*0.9;
  hills.traverse(o=>{ if(o.material) o.material.color.copy(C('#121c29')).multiplyScalar(0.3+0.7*day); });

  // 路面湿滑
  roadMat.roughness=rainy?0.45:0.93;
  roadMat.color.setScalar(rainy?0.75:1);
  for(const m of lineMats) m.color.setScalar(0.25+0.75*day);
  terrainMat.color.copy(C('#1b241b')).multiplyScalar(0.3+0.7*day);

  // 车灯:夜间(以及日出日落前后)自动开
  const night=clamp((0.03-el)/0.12,0,1);
  headL.intensity=night*1.7;
  headR.intensity=night*1.7;
  poolMat.opacity=night*0.55;

  return { sunDir, moonDir, el, az, day, night, weather };
}

/* ---- 每帧画面 ---- */
function updateScene(t, env){
  const dNow=distAtTime(TRACE.path, t);
  const car=pathAt(dNow);
  const speed=speedAtTime(t);
  // 追踪相机: 绕车体的球面轨道, 转弯时自动向弯外侧后方偏转
  {
    const kk=car.k||0;
    const vMps=speed/3.6;
    const targetYaw=clamp(kk*vMps*2.4, -0.42, 0.42);  // 航向滞后: 转弯时镜头留在弯外侧后方
    const cdt=Math.max(1e-3, env.dt||0.016);
    camCtl.yaw+=(targetYaw-camCtl.yaw)*Math.min(1, cdt*2.4);
    if(!camCtl.dragging){
      const decay=Math.exp(-cdt*1.7);                // 松手后缓慢回正
      camCtl.userYaw*=decay;
      camCtl.userPitch*=decay;
    }
    const yaw=camCtl.yaw+camCtl.userYaw;
    const pitch=clamp(CAM_PITCH+camCtl.userPitch, -0.12, 1.05);
    const anchorY=car.y+1.05;
    const behind=car.th+Math.PI/2+yaw;               // 0=正后方, 正=偏向车左侧
    const horiz=Math.cos(pitch)*camCtl.dist;
    const camX=car.x+Math.cos(behind)*horiz, camZ=car.z+Math.sin(behind)*horiz;
    let camY=anchorY+Math.sin(pitch)*camCtl.dist;
    const groundMin=terrainHeightAt(camX,camZ,dNow)+0.7;   // 环绕时不钻到地里
    if(camY<groundMin) camY=groundMin;
    camera.position.set(camX, camY, camZ);
    const lookX=car.x+Math.sin(car.th)*1.2, lookZ=car.z-Math.cos(car.th)*1.2;
    camera.lookAt(lookX, car.y+1.0, lookZ);
  }
  const speedMps=speed/3.6;
  updateRider(env.dt||0.016, car, car.k||0, speedMps, replay.playing?speedMps:0);

  // 换道:车道位置
  {
    let lp=0;
    for(const lc of TRACE.lcs){
      if(t>=lc.tm+1.2){ lp+=lc.dir; continue; }
      if(t>lc.tm-1.2){ const u=clamp((t-(lc.tm-1.2))/2.4,0,1); lp+=lc.dir*u*u*(3-2*u); }
      break;
    }
    lanePos=clamp(lp,0,1);
  }
  const laneShift=(0.5-lanePos)*3.5;   // 路中心相对车的横向偏移(右正)

  // 地形(高度场) / 路面 / 边线与分隔线
  updateTerrain(dNow, car);
  for(const st of STRIPS) updateStrip(st, dNow, laneShift);
  // 灯光光斑
  {
    const pos=poolGeo.attributes.position.array;
    const uv=poolGeo.attributes.uv.array;
    for(let i=0;i<POOLS;i++){
      const zz=4+i*(38/POOLS);
      const q=pathAt(dNow+zz);
      const nx=Math.cos(q.th), nz=Math.sin(q.th);
      const cxp=q.x-laneShift*nx, czp=q.z-laneShift*nz;
      const hw=1.6+zz*0.09;
      pos[i*6+0]=cxp-nx*hw; pos[i*6+1]=q.y+0.02; pos[i*6+2]=czp-nz*hw;
      pos[i*6+3]=cxp+nx*hw; pos[i*6+4]=q.y+0.02; pos[i*6+5]=czp+nz*hw;
      uv[i*4+0]=0; uv[i*4+1]=(zz-4)/38;
      uv[i*4+2]=1; uv[i*4+3]=(zz-4)/38;
    }
    poolGeo.attributes.position.needsUpdate=true;
    poolGeo.attributes.uv.needsUpdate=true;
  }
  // 堵车
  {
    const stop=TRACE.stops.find(s=>t>=s.t0&&t<s.t1);
    jamActive=!!(stop&&stop.jam);
    jamCars.forEach((car3,i)=>{
      car3.visible=jamActive;
      if(!jamActive) return;
      const q=pathAt(dNow+JAM_Z[i]);
      const off=((i%2)?0.35:-0.35)-laneShift;
      const nx=Math.cos(q.th), nz=Math.sin(q.th);
      car3.position.set(q.x+nx*off, q.y, q.z+nz*off);
      car3.rotation.y=-q.th;
    });
  }

  // 跟随相机的背景
  skyMesh.position.copy(camera.position);
  // 山脚压到地形之下, 避免山与地平线之间露出天空的细缝
  hills.position.set(camera.position.x, car.y-70, camera.position.z);
  stars.position.copy(camera.position);
  rain.position.set(camera.position.x, car.y, camera.position.z);

  // 雨
  rain.visible=env.weather==='rain';
  if(rain.visible){
    const arr=rainGeo.attributes.position.array;
    const dt=env.dt||0.016;
    for(let i=0;i<RAIN_N;i++){
      const dr=rainDrops[i];
      dr.y-=dt*16;
      if(dr.y<0){ dr.y=18; dr.x=(Math.random()-0.5)*44; dr.z=(Math.random()-0.5)*44; }
      const k=i*6;
      arr[k]=dr.x; arr[k+1]=dr.y; arr[k+2]=dr.z;
      arr[k+3]=dr.x; arr[k+4]=dr.y-0.7; arr[k+5]=dr.z;
    }
    rainGeo.attributes.position.needsUpdate=true;
  }
}

/* ---- 渲染循环 ---- */
let lastFrameTs=0;
let envInfo=null;
function frame(ts){
  requestAnimationFrame(frame);
  if(!active){ lastFrameTs=ts; return; }
  const dt=lastFrameTs?Math.min(0.1,(ts-lastFrameTs)/1000):0.016;
  lastFrameTs=ts;
  if(replay.playing&&sp){
    const stop=TRACE.stops.find(s=>replay.t>=s.t0&&replay.t<s.t1);
    let rate=replay.speed;
    if(stop){ const dur=Math.max(1,stop.t1-stop.t0); rate=Math.max(replay.speed, dur/10); }
    replay.t+=dt*rate;
    if(replay.t>=sp.b){ replay.t=sp.b; replay.playing=false; updatePlayBtn(); }
    syncSeek();
    updateHUD();
  }
  if(sp){
    envInfo=applyEnvironment(replay.t);
    envInfo.dt=dt;
    updateScene(replay.t, envInfo);
    if(ts-profileLastTs>66){ profileLastTs=ts; drawProfile3(); }
  }
  renderer.render(scene, camera);
}

function resize(){
  if(!stageEl) return;
  const w=stageEl.clientWidth||640, h=stageEl.clientHeight||360;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
  drawProfile3();
}
window.addEventListener('resize', resize);

const PROFILE_PAD={l:36,r:10,t:8,b:16};
let profileLastTs=0;
function drawProfile3(){
  const canvas=document.getElementById('r3dProfile');
  if(!canvas) return;
  const wrap=canvas.parentElement;
  const W=wrap.clientWidth, H=wrap.clientHeight;
  if(W<60||H<30) return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    canvas.style.width=W+'px'; canvas.style.height=H+'px';
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);
  if(!sp) return;
  const P=TRACE.path;
  if(!P||!P.length) return;
  const t0=sp.a, t1=Math.max(sp.a+1,sp.b);
  const {l:padL,r:padR,t:padT,b:padB}=PROFILE_PAD;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  let vmax=0;
  for(const e of P) if(e.v>vmax) vmax=e.v;
  vmax=Math.max(20,Math.ceil(vmax/10)*10);
  const X=t=>padL+(t-t0)/(t1-t0)*w;
  const Y=v=>padT+h-clamp(v/vmax,0,1)*h;
  const font='11px ui-monospace,SFMono-Regular,Menlo,monospace';
  ctx.font=font;
  ctx.textAlign='right'; ctx.textBaseline='middle';
  for(const v of [0, Math.round(vmax/2), vmax]){
    const y=Y(v);
    ctx.strokeStyle='rgba(255,255,255,.055)';
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+w,y); ctx.stroke();
    ctx.fillStyle='#6f7fa8'; ctx.fillText(String(v),padL-6,y);
  }
  // 面积 + 曲线
  ctx.beginPath(); ctx.moveTo(X(t0),Y(0));
  for(const e of P) ctx.lineTo(X(e.t),Y(e.v));
  ctx.lineTo(X(t1),Y(0)); ctx.closePath();
  const grad=ctx.createLinearGradient(0,padT,0,padT+h);
  grad.addColorStop(0,'rgba(94,168,255,.30)');
  grad.addColorStop(1,'rgba(94,168,255,.02)');
  ctx.fillStyle=grad; ctx.fill();
  ctx.beginPath();
  P.forEach((e,i)=>{ i?ctx.lineTo(X(e.t),Y(e.v)):ctx.moveTo(X(e.t),Y(e.v)); });
  ctx.strokeStyle='rgba(94,168,255,.45)'; ctx.lineWidth=1.2; ctx.stroke();
  // 已播放部分高亮
  ctx.save();
  ctx.beginPath(); ctx.rect(padL,padT,Math.max(0,X(replay.t)-padL),h); ctx.clip();
  ctx.beginPath();
  P.forEach((e,i)=>{ i?ctx.lineTo(X(e.t),Y(e.v)):ctx.moveTo(X(e.t),Y(e.v)); });
  ctx.strokeStyle='#5ea8ff'; ctx.lineWidth=1.8; ctx.stroke();
  ctx.restore();
  // 播放头
  const px=X(replay.t);
  ctx.strokeStyle='rgba(255,255,255,.65)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(px,padT); ctx.lineTo(px,padT+h); ctx.stroke();
  ctx.beginPath(); ctx.arc(px,Y(speedAtTime(replay.t)),3,0,Math.PI*2);
  ctx.fillStyle='#fff'; ctx.fill();
  ctx.fillStyle='#6f7fa8'; ctx.textBaseline='top';
  ctx.textAlign='left'; ctx.fillText(fmtClock(t0),padL,padT+h+4);
  ctx.textAlign='right'; ctx.fillText(fmtClock(t1),padL+w,padT+h+4);
}
function profileSeekAt(clientX){
  const canvas=document.getElementById('r3dProfile');
  if(!canvas||!sp) return;
  const rect=canvas.getBoundingClientRect();
  const {l:padL,r:padR}=PROFILE_PAD;
  const w=Math.max(1,rect.width-padL-padR);
  const f=clamp((clientX-rect.left-padL)/w,0,1);
  replay.t=sp.a+f*(sp.b-sp.a);
  syncSeek(); updateHUD(); drawProfile3();
}

function syncSeek(){
  if(!sp) return;
  const seek=document.getElementById('r3dSeek');
  if(seek) seek.value=String(Math.round(clamp((replay.t-sp.a)/Math.max(1,sp.b-sp.a),0,1)*1000));
  const clock=document.getElementById('r3dClock');
  if(clock) clock.textContent=`${fmtClock(replay.t)} · ${fmtDur(replay.t-sp.a)} / ${fmtDur(sp.b-sp.a)}`;
}
function updateStats(){
  const el=document.getElementById('r3dStats');
  if(!el||!sp) return;
  el.innerHTML=`<span>${t3('stats',{d:sp.distKm.toFixed(1), m:fmtDur(sp.movingS), v:Math.round(sp.maxSpeed)})}</span>`;
}

/* ---- 会话 ---- */
function computeSessions(){
  const rows=data.rows;
  data.driveSessions=[];
  let segStart=0;
  for(let i=1;i<=rows.length;i++){
    if(i===rows.length||rows[i].t-rows[i-1].t>data.gap){
      let fi=-1, li=-1;
      for(let k=segStart;k<i;k++){
        const v=rows[k].speed;
        if(v!==null&&v!==undefined&&v>=1){ if(fi<0) fi=k; li=k; }
      }
      if(fi>=0&&li>fi){
        let maxSpeed=0, movingS=0;
        for(let k=fi;k<=li;k++){
          const v=rows[k].speed;
          if(v!==null&&v!==undefined){ if(v>maxSpeed) maxSpeed=v; if(v>=1) movingS++; }
        }
        data.driveSessions.push({ a:rows[fi].t, b:rows[li].t, i0:fi, i1:li, maxSpeed, movingS });
      }
      segStart=i;
    }
  }
}
function refreshSessionList(){
  const sel=document.getElementById('r3dSel');
  if(!sel) return;
  sel.innerHTML=data.driveSessions.map((s,i)=>
    `<option value="${i}"${i===sessionIdx?' selected':''}>${t3('session',{t:fmtSession(s.a),d:fmtDur(s.b-s.a),v:Math.round(s.maxSpeed)})}</option>`
  ).join('');
  sel.value=String(sessionIdx);
}
function selectSession(idx){
  sp=data.driveSessions[idx];
  if(!sp) return;
  sessionIdx=idx;
  replayTrace(sp);
  replay.t=sp.a; replay.playing=false;
  buildProps();
  refreshSessionList(); syncSeek(); updateStats(); updateHUD(); updatePlayBtn(); drawProfile3();
}

/* ---- 播放控件 ---- */
function updatePlayBtn(){
  const btn=document.getElementById('r3dPlay');
  if(!btn) return;
  btn.textContent=replay.playing?'⏸':'▶';
  btn.title=replay.playing?t3('pause'):t3('play');
  btn.setAttribute('aria-label',btn.title);
}
function togglePlay(){
  if(!sp) return;
  if(replay.playing) replay.playing=false;
  else { if(replay.t>=sp.b-0.01) replay.t=sp.a; replay.playing=true; }
  updatePlayBtn();
}
function play(){ if(sp&&!replay.playing){ if(replay.t>=sp.b-0.01) replay.t=sp.a; replay.playing=true; updatePlayBtn(); } }
function pause(){ replay.playing=false; updatePlayBtn(); }

/* ---- 界面模板 ---- */
function template3(){
  const speeds=[1,2,5,10,20,50].map(v=>`<option value="${v}"${v===replay.speed?' selected':''}>${v}×</option>`).join('');
  return `
  <div class="r3d-tools">
    <select id="r3dSel" class="langsel"></select>
    <button class="btn" id="r3dPlay" type="button">▶</button>
    <select id="r3dSpeed" class="langsel">${speeds}</select>
    <select id="r3dWeather" class="langsel">
      <option value="auto" selected></option>
      <option value="clear"></option>
      <option value="cloudy"></option>
      <option value="fog"></option>
      <option value="rain"></option>
    </select>
    <span id="r3dClock" class="replay-clock"></span>
  </div>
  <div id="r3dStage">
    <div id="r3dHud">
      <div id="r3dHudLeft"></div>
      <div class="right" id="r3dHudRight"></div>
    </div>
    <div id="r3dHudBottom">
      <div class="hb-left">
        <div class="hb-speed"><span id="r3dSpeedVal">0</span><small>km/h</small></div>
        <div class="hb-gear" id="r3dGear">D</div>
      </div>
      <div class="hb-power" id="r3dPower">
        <div class="hb-power-val"><span id="r3dPwrVal">+0.0</span><small>kW</small></div>
        <div class="hb-power-label" data-r3d="motorPower"></div>
        <div class="pbar power"><i id="r3dPwrBar"></i></div>
      </div>
      <div class="hb-g" id="r3dG">
        <div class="hb-g-dial"><i id="r3dGDot"></i></div>
        <div class="hb-g-vals"><span id="r3dGLat">0.00</span><span class="sep">/</span><span id="r3dGLon">0.00</span><small>g</small></div>
        <div class="hb-power-label">G lat / long</div>
      </div>
      <div class="hb-pedals">
        <div class="pedal"><span data-r3d="accel"></span><div class="pbar"><i id="r3dAcc"></i></div></div>
        <div class="pedal"><span data-r3d="brake"></span><div class="pbar brake"><i id="r3dBrk"></i></div></div>
      </div>
    </div>
  </div>
  <div class="profile-wrap r3d-profile"><canvas id="r3dProfile"></canvas></div>
  <div class="replay-scrub"><input type="range" id="r3dSeek" min="0" max="1000" value="0" /></div>
  <div id="r3dStats" class="replay-stats"></div>
  <div class="r3d-note" data-r3d="note"></div>`;
}

function applyI18n3(root){
  root=root||document;
  root.querySelectorAll('[data-r3d]').forEach(el=>{ el.textContent=t3(el.dataset.r3d); });
  const autoOpt=root.querySelector('#r3dWeather option[value="auto"]');
  if(autoOpt) autoOpt.textContent=t3('weather')+': '+t3('auto');
  for(const v of ['clear','cloudy','fog','rain']){
    const o=root.querySelector(`#r3dWeather option[value="${v}"]`);
    if(o) o.textContent=t3(v);
  }
  const wsel=root.querySelector('#r3dWeather');
  if(wsel) wsel.value=weatherMode;
  if(sp){ refreshSessionList(); updateStats(); updateHUD(); syncSeek(); }
  updatePlayBtn();
}

function bindControls(host){
  const q=s=>host.querySelector(s);
  const sel=q('#r3dSel');
  if(sel) sel.addEventListener('change',e=>selectSession(Number(e.target.value)));
  const speed=q('#r3dSpeed');
  if(speed) speed.addEventListener('change',e=>{ replay.speed=Number(e.target.value); });
  const weather=q('#r3dWeather');
  if(weather) weather.addEventListener('change',e=>{ weatherMode=e.target.value; updateHUD(); });
  const playBtn=q('#r3dPlay');
  if(playBtn) playBtn.addEventListener('click',togglePlay);
  const seek=q('#r3dSeek');
  if(seek) seek.addEventListener('input',e=>{
    if(!sp) return;
    replay.t=sp.a+(Number(e.target.value)/1000)*(sp.b-sp.a);
    syncSeek(); updateHUD(); drawProfile3();
  });
  const prof=q('#r3dProfile');
  if(prof){
    let down=false;
    prof.addEventListener('pointerdown',e=>{ down=true; try{ prof.setPointerCapture(e.pointerId); }catch(_){} profileSeekAt(e.clientX); });
    prof.addEventListener('pointermove',e=>{ if(down) profileSeekAt(e.clientX); });
    const up=()=>{ down=false; };
    prof.addEventListener('pointerup',up);
    prof.addEventListener('pointercancel',up);
  }
}

/* ---- 挂载 / 数据入口 ---- */
function mount(host){
  if(!host) return;
  hostEl=host;
  // 只在新建模板时绑定控件，保证换新节点后监听不会丢
  if(!host.querySelector('#r3dStage')){
    host.innerHTML=template3();
    host.dataset.r3dBound='1';
    bindControls(host);
  }
  stageEl=host.querySelector('#r3dStage');
  if(stageEl&&renderer.domElement.parentNode!==stageEl) stageEl.appendChild(renderer.domElement);
  applyI18n3(host);
  resize();
}

function startSession(opts){
  if(!data.driveSessions.length){
    sp=null; refreshSessionList(); updateStats(); updateHUD(); updatePlayBtn();
    return false;
  }
  let idx=0;
  const start=opts&&opts.sessionStart;
  if(start!==undefined&&start!==null){
    let best=Infinity;
    data.driveSessions.forEach((s,i)=>{ const dd=Math.abs(s.a-start); if(dd<best){ best=dd; idx=i; } });
  } else {
    let best=-1;
    data.driveSessions.forEach((s,i)=>{ const dur=s.movingS||0; if(dur>best){ best=dur; idx=i; } });
  }
  selectSession(idx);
  return true;
}

function resetTrace(){
  TRACE.key=null; TRACE.path=[]; TRACE.stops=[]; TRACE.lcs=[]; TRACE.total=0;
  sp=null;
}
function initRows(rows, gap, gearMap, opts){
  resetTrace();
  data.rows=rows||[];
  data.gap=gap||180;
  data.gearMap=gearMap||new Map();
  detectMotorPower();
  computeSessions();
  return startSession(opts);
}

function initDatasets(list, opts){
  resetTrace();
  datasets.length=0;
  for(const d of list||[]) if(d&&d.rows&&d.rows.length) datasets.push(d);
  buildData();
  return startSession(opts);
}

function setLang(l){
  if(!I18N3D[l]) return;
  lang3d=l;
  applyI18n3(hostEl||document);
}
function setActive(on){
  active=!!on;
  if(active){ resize(); if(sp){ syncSeek(); updateStats(); updateHUD(); } }
  else replay.playing=false;
  updatePlayBtn();
}

/* ---- 独立页面: 文件导入 ---- */
function toast(msg){
  const el=document.getElementById('toast');
  if(!el) return;
  el.textContent=msg; el.classList.add('on');
  clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove('on'),2600);
}
function ingest(files){
  const arr=[...files].filter(f=>/\.csv$/i.test(f.name)||/csv|text\/plain/i.test(f.type));
  if(!arr.length){ toast(t3('choose')); return; }
  let left=arr.length;
  for(const f of arr){
    const rd=new FileReader();
    rd.onload=()=>{
      const rows=parseCSV(String(rd.result||''));
      if(rows.length){
        const header=Object.keys(rows[0]||{});
        const timeCol=findColIn(header,TIME_ALIASES,TIME_PATTERNS,new Set());
        if(timeCol){
          const type=fileType(f.name,header);
          const cols=buildColMap(type,header);
          const scales=detectScales(rows,cols);
          datasets.push({ type, name:f.name, rows, timeCol, cols, scales });
        }
      }
      if(--left===0) finishImport();
    };
    rd.readAsText(f);
  }
}
function finishImport(){
  if(!datasets.length){ toast(t3('noData')); return; }
  buildData();
  if(!data.driveSessions.length){ toast(t3('noDrive')); return; }
  const landing=document.getElementById('r3dLanding'); if(landing) landing.hidden=true;
  const app=document.getElementById('r3dApp'); if(app) app.hidden=false;
  mount(document.getElementById('r3dHost'));
  setActive(true);
  startSession(null);
}
function bindImport(){
  const ls=document.getElementById('langSel3');
  if(ls){
    ls.value=lang3d;
    ls.addEventListener('change',e=>{
      if(!I18N3D[e.target.value]) return;
      lang3d=e.target.value;
      try{ localStorage.setItem('xpeng.lang',lang3d); }catch(_){}
      applyI18n3(document);
    });
  }
  if(!document.getElementById('r3dLanding')) return;   // 集成模式: 数据由看板提供
  const fileInput=document.getElementById('fileInput');
  const pick=document.getElementById('r3dPick');
  if(pick&&fileInput) pick.addEventListener('click',()=>fileInput.click());
  if(fileInput) fileInput.addEventListener('change',()=>{ if(fileInput.files.length) ingest(fileInput.files); fileInput.value=''; });
  const drop=document.getElementById('r3dDrop');
  if(drop){
    drop.addEventListener('dragover',e=>{ e.preventDefault(); drop.classList.add('hover'); });
    drop.addEventListener('dragleave',()=>drop.classList.remove('hover'));
    drop.addEventListener('drop',e=>{ e.preventDefault(); drop.classList.remove('hover'); if(e.dataTransfer.files.length) ingest(e.dataTransfer.files); });
  }
}

/* ---- 对外接口 ---- */
window.Replay3D={
  mount, setLang, setActive, resize, applyI18n3,
  initRows, initDatasets,
  play, pause, togglePlay, selectSession, refreshSessionList,
  get data(){ return data; },
  get replay(){ return replay; },
  get span(){ return sp; },
  get sessionStart(){ return sp?sp.a:null; },
  get sessionIndex(){ return sessionIdx; },
  get loaded(){ return !!sp; }
};
window.__r3d={ data, replay, terrainGeo, terrainMesh, propGroup, riderRoot, riderState, camCtl, camera, get trace(){ return TRACE; }, get span(){ return sp; } };

bindImport();
applyI18n3(document);
requestAnimationFrame(frame);

})();
