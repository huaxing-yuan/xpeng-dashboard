(() => {
'use strict';

/* ================= 常量 ================= */
const GAP = 180; // 超过 3 分钟视为断档，不连线、不积分

const C = {
  speed:'#4cc9f0', longAcc:'#f9c74f', latAcc:'#f8961e', steer:'#90be6d',
  accPedal:'#43aa8b', brake:'#f94144', gear:'#7b8cff', odo:'#c77dff',
  soc:'#80ed99', range:'#57cc99', power:'#f9844a', charge:'#4cc9f0',
  volt:'#ffd166', curr:'#ef476f', tMax:'#ff6b6b', tMin:'#4dabf7',
  rpm:'#c77dff', torque:'#ff9e00',
  tpFL:'#4cc9f0', tpFR:'#f9c74f', tpRL:'#90be6d', tpRR:'#f8961e',
  dFL:'#ef476f', dFR:'#ffd166', dRL:'#06d6a0', dRR:'#118ab2', trunk:'#c77dff'
};

const FILES = { operation:[], energy:[], status:[] };

const data = {
  rows:[], min:0, max:0, gap:180, vins:new Set(), models:new Set(), sessions:[], driveSessions:[], chargeSessions:[], fileInfo:{}, gearMap:new Map()
};

const state = {
  tab:'dash', range:[0,0], charts:new Map(), built:false, drag:null, compress:true, replayView:'2d'
};

/* ================= 多语言 ================= */
const LOCALE = { zh:'zh-CN', en:'en-US', fr:'fr-FR' };
const I18N = {
  zh:{
    appTitle:'小鹏行车数据看板', metaWaiting:'等待导入数据…', importData:'导入新数据',
    landingTitle:'把行车数据拖进来',
    landingDesc:'选择或拖入车辆导出的三个 CSV：驾驶操作、三电能量、车身状态。数据只在你的浏览器本地解析，不会上传。',
    dropTitle:'拖拽 CSV 到这里', dropSub:'或点击下方按钮选择文件', pickFiles:'选择 CSV 文件',
    sampleBtn:'使用样例数据', sampleNote:'自动加载一段脱敏的示例行程：23.3 km，最高 94 km/h',
    sampleLoading:'正在加载样例…', sampleError:'样例加载失败：请确认 sample-data 目录存在，或直接导入 CSV。',
    hintName:'文件名包含 <code>operation</code> / <code>power_energy</code> / <code>status</code> 会自动识别，<br>主要看 <code>vin</code>、<code>timer</code> 等表头字段，不依赖文件名。',
    privacyTitle:'你的数据全在本地', privacyDesc:'不会上传到任何服务器，也不会离开你的浏览器。',
    downloadTitle:'还没有数据？', downloadDesc:'登录小鹏账户下载你的行车数据：',
    localTitle:'想离线使用？', localDesc:'把 index.html、styles.css、app.js、replay3d.html、replay3d.js、three.min.js 和 sample-data/ 放在同一文件夹，双击 index.html 即可本地打开，不需要服务器或联网。',
    timeRange:'时间范围', compressGaps:'压缩无数据空档',
    overviewHint:'在下方拖动选择时段 · 拖两端调整范围 · 拖中间平移 · 双击恢复全部；图表默认压缩无数据的长间隔',
    tabDash:'概览', tabDrive:'驾驶', tabEnergy:'能量', tabBody:'车身',
    kDist:'行驶里程', kDriveTime:'行驶时长', kAvgSpeed:'平均车速', kMaxSpeed:'最高车速',
    kNetEnergy:'驱动净能耗', kConsumption:'百公里电耗', kRegen:'回收电量', kCharged:'充电量',
    kSoc:'SOC', kRange:'剩余续航', kBattTemp:'电池温度', kCoverage:'数据覆盖',
    sTrips:'{n} 段行驶', sCoverage:'记录覆盖 {d}', sMovingOnly:'仅行驶时段',
    sDischarge:'放电 {a} · 回收 {b}', sNetPerDist:'净能耗 / 里程', sChargeSessions:'{d} · {n} 次',
    sSocChange:'变化 {v}%', sRangeChange:'变化 {v} km', sTempRange:'区间最高/最低', sSpan:'区间 {d}',
    tSpeed:'车速', sSpeed:'车速', tSocRange:'电量 / 续航', sSoc:'SOC', sRange:'续航',
    tPower:'电池功率 / 充电功率', sBattPower:'电池功率', sChgPower:'充电功率',
    tHist:'行驶车速分布', noteMoving:'仅统计行驶时段',
    tTemp:'电池温度', sTMax:'最高温度', sTMin:'最低温度',
    tAccel:'加速度', sLong:'纵向', sLat:'横向',
    tSteer:'方向盘转角', sSteer:'转角',
    tPedal:'踏板', sAccPedal:'油门 %', sBrake:'刹车',
    tGear:'挡位', sGear:'挡位', tOdo:'总里程', sOdo:'里程表',
    tVoltCurr:'电池电压 / 电流', sVolt:'电压', sCurr:'电流',
    tMotor:'电机转速 / 扭矩', sRpm:'转速', sTorque:'扭矩',
    tDoors:'车门状态（开启区间）', lFL:'左前门', lFR:'右前门', lRL:'左后门', lRR:'右后门',
    tTrunk:'尾门状态', lTrunk:'尾门',
    tTpms:'胎压', lTpFL:'左前', lTpFR:'右前', lTpRL:'左后', lTpRR:'右后',
    emptyRange:'当前时段无数据', hDuration:'行驶时长', open:'开启', closed:'关闭',
    all:'全部', drive:'行驶', charge:'充电', groupDate:'日期', groupTrip:'行程 / 充电', driveShort:'行驶',
    driveNote:'该时段几乎没有行驶记录（行驶 {d}）。车辆大部分时间处于停车或充电状态，所以驾驶图表接近空白。可以点“行程”里的按钮，或选择更长的时间范围。',
    rows:'行', files:'个文件', points:'个时间点', notImported:'未导入', missing:'缺少 {list}',
    vin:'VIN', model:'车型', merged:'合并结果', coverage:'覆盖',
    infoHint:'已自动过滤 255 / 1023 / 701.25 等无效哨兵值；里程用速度积分计算；相邻记录间隔超过断档阈值（默认 3 分钟，稀疏数据会自动放宽）视为断档，不连线、不计入统计。所有解析都在本地浏览器完成。',
    toastNoData:'没有解析到有效数据', toastChoose:'请选择 CSV 文件',
    toastUnrecognized:'无法识别：{name}', toastNoUsable:'没有识别出可用的数据文件',
    toastMissing:'缺少驾驶操作 / 三电能量文件', toastLoaded:'已载入 {n} 个文件',
    toastParse:'解析失败：{msg}', langName:'语言',
    typeOperation:'驾驶操作', typeEnergy:'三电能量', typeStatus:'车身状态',
    tabInsight:'洞察', tabReplay:'回放', replayFull:'全屏', tFingerprint:'驾驶指纹', tGg:'g-g 图（加速度）', tChargeCurve:'充电曲线',
    tEff:'能耗随车速', tHeat:'用车热力图', tSpread:'电芯温差', tBattHealth:'电池健康', sSpread:'温差', sGrade:'坡度',
    rSmooth:'平顺', rAccel:'加速', rBrake:'制动', rCorner:'过弯', rSpeed:'车速', rEco:'能效',
    ggNote:'横轴横向 · 纵轴纵向', chargeNote:'按 SOC 分箱的平均充电功率', effNote:'每 10 km/h 的平均能耗',
    heatNote:'按星期 × 小时统计行驶时间',
    battCapacity:'估算可用容量', battCapacitySub:'按充电区间 ΔkWh / ΔSOC 估算',
    battLoss:'充电损耗', battLossSub:'充电桩输入 vs 电池接收',
    battTempSpread:'最大电芯温差', battTempSpreadSub:'区间内最高温度 − 最低温度',
    battSessions:'充电会话', colStart:'开始', colDur:'时长', colSoc:'SOC', colKWh:'充入',
    colMaxKW:'峰值功率', colCap:'容量估算', battNoSessions:'当前区间没有充电记录',
    battEstimateNote:'容量是粗略估算，受温度、充电损耗和 SOC 显示精度影响。',
    tReplay:'行程回放', replaySession:'选择行程', replayPlay:'播放', replayPause:'暂停',
    replaySpeed:'倍速', replayEmpty:'当前没有可回放的行驶记录',
    replayStats:'里程 {d} · 行驶 {m} · 最高 {v} km/h', replayTime:'时间',
    replayView:'视图', replay3dLoading:'正在加载 3D…', replay3dError:'3D 加载失败，请刷新页面重试。',
    exportCSV:'导出 CSV', exportPNG:'导出图片', exportDone:'已导出', noData:'暂无数据'
  },
  en:{
    appTitle:'XPENG Driving Dashboard', metaWaiting:'Waiting for data…', importData:'Import data',
    landingTitle:'Drop your driving data here',
    landingDesc:'Choose or drop the three CSV files exported by your vehicle: driving, energy and body status. Data is parsed only in your browser and is never uploaded.',
    dropTitle:'Drag CSV files here', dropSub:'or use the button below', pickFiles:'Choose CSV files',
    sampleBtn:'Try sample data', sampleNote:'Auto-load a desensitized sample: 23.3 km, max 94 km/h',
    sampleLoading:'Loading sample…', sampleError:'Could not load the sample. Check the sample-data folder, or import your CSVs.',
    hintName:'File names containing <code>operation</code> / <code>power_energy</code> / <code>status</code> are detected automatically.<br>Detection uses headers such as <code>vin</code> and <code>timer</code>, not just the file name.',
    privacyTitle:'Your data stays local', privacyDesc:'Nothing is uploaded to any server and nothing leaves your browser.',
    downloadTitle:"Don't have your data yet?", downloadDesc:'Sign in to your XPENG account to download it:',
    localTitle:'Want to use it offline?', localDesc:'Keep index.html, styles.css, app.js, replay3d.html, replay3d.js, three.min.js and the sample-data folder in one folder, then double-click index.html. No server or internet connection is required.',
    timeRange:'Time range', compressGaps:'Compress gaps',
    overviewHint:'Drag to select a period · drag the handles to adjust · drag the middle to move · double-click to reset; long gaps are compressed by default',
    tabDash:'Overview', tabDrive:'Driving', tabEnergy:'Energy', tabBody:'Body',
    kDist:'Distance', kDriveTime:'Driving time', kAvgSpeed:'Average speed', kMaxSpeed:'Max speed',
    kNetEnergy:'Net energy', kConsumption:'Consumption', kRegen:'Regenerated', kCharged:'Charged',
    kSoc:'SOC', kRange:'Remaining range', kBattTemp:'Battery temperature', kCoverage:'Data coverage',
    sTrips:'{n} trips', sCoverage:'Covered {d}', sMovingOnly:'Moving time only',
    sDischarge:'Discharge {a} · Regen {b}', sNetPerDist:'Net energy / distance', sChargeSessions:'{d} · {n} sessions',
    sSocChange:'Change {v}%', sRangeChange:'Change {v} km', sTempRange:'Max / min in range', sSpan:'Span {d}',
    tSpeed:'Speed', sSpeed:'Speed', tSocRange:'SOC / Range', sSoc:'SOC', sRange:'Range',
    tPower:'Battery power / charging power', sBattPower:'Battery power', sChgPower:'Charging power',
    tHist:'Speed distribution', noteMoving:'Moving time only',
    tTemp:'Battery temperature', sTMax:'Max', sTMin:'Min',
    tAccel:'Acceleration', sLong:'Longitudinal', sLat:'Lateral',
    tSteer:'Steering angle', sSteer:'Angle',
    tPedal:'Pedals', sAccPedal:'Accelerator %', sBrake:'Brake',
    tGear:'Gear', sGear:'Gear', tOdo:'Odometer', sOdo:'Odometer',
    tVoltCurr:'Battery voltage / current', sVolt:'Voltage', sCurr:'Current',
    tMotor:'Motor speed / torque', sRpm:'Speed', sTorque:'Torque',
    tDoors:'Door status (open intervals)', lFL:'Front left', lFR:'Front right', lRL:'Rear left', lRR:'Rear right',
    tTrunk:'Trunk status', lTrunk:'Trunk',
    tTpms:'Tire pressure', lTpFL:'Front left', lTpFR:'Front right', lTpRL:'Rear left', lTpRR:'Rear right',
    emptyRange:'No data in this range', hDuration:'Moving time', open:'Open', closed:'Closed',
    all:'All', drive:'Drive', charge:'Charge', groupDate:'Date', groupTrip:'Trips / charging', driveShort:'driving',
    driveNote:'Almost no driving in this range ({d} moving). The vehicle was mostly parked or charging, so the driving charts look empty. Try a trip button or a wider time range.',
    rows:'rows', files:'files', points:'points', notImported:'not imported', missing:'Missing: {list}',
    vin:'VIN', model:'Model', merged:'Merged', coverage:'Coverage',
    infoHint:'Sentinel values such as 255 / 1023 / 701.25 are filtered out; distance is integrated from speed; gaps longer than the adaptive threshold (3 minutes by default, relaxed for sparse data) break the line and are excluded from statistics. All parsing happens locally in your browser.',
    toastNoData:'No valid data found', toastChoose:'Please choose CSV files',
    toastUnrecognized:'Could not recognize: {name}', toastNoUsable:'No usable data files recognized',
    toastMissing:'Missing driving / energy files', toastLoaded:'Loaded {n} files',
    toastParse:'Parse failed: {msg}', langName:'Language',
    typeOperation:'Driving', typeEnergy:'Energy', typeStatus:'Body status',
    tabInsight:'Insights', tabReplay:'Replay', replayFull:'Fullscreen', tFingerprint:'Driving fingerprint', tGg:'g-g diagram (acceleration)', tChargeCurve:'Charging curve',
    tEff:'Consumption by speed', tHeat:'Usage heatmap', tSpread:'Cell temperature spread', tBattHealth:'Battery health', sSpread:'Spread', sGrade:'Grade',
    rSmooth:'Smoothness', rAccel:'Acceleration', rBrake:'Braking', rCorner:'Cornering', rSpeed:'Speed', rEco:'Efficiency',
    ggNote:'X: lateral · Y: longitudinal', chargeNote:'Average charging power per SOC bin', effNote:'Average consumption per 10 km/h',
    heatNote:'Driving time by weekday × hour',
    battCapacity:'Estimated usable capacity', battCapacitySub:'From ΔkWh / ΔSOC during charging',
    battLoss:'Charging losses', battLossSub:'Charger input vs battery received',
    battTempSpread:'Max cell temperature spread', battTempSpreadSub:'Max − min temperature in range',
    battSessions:'Charging sessions', colStart:'Start', colDur:'Duration', colSoc:'SOC', colKWh:'Charged',
    colMaxKW:'Peak power', colCap:'Capacity est.', battNoSessions:'No charging records in this range',
    battEstimateNote:'Capacity is a rough estimate affected by temperature, charging losses and SOC display precision.',
    tReplay:'Trip replay', replaySession:'Choose a trip', replayPlay:'Play', replayPause:'Pause',
    replaySpeed:'Speed', replayEmpty:'No driving session to replay',
    replayStats:'{d} · {m} driving · max {v} km/h', replayTime:'Time',
    replayView:'View', replay3dLoading:'Loading 3D…', replay3dError:'3D failed to load. Refresh the page and try again.',
    exportCSV:'Export CSV', exportPNG:'Export image', exportDone:'Exported', noData:'No data'
  },
  fr:{
    appTitle:'Tableau de bord XPENG', metaWaiting:'En attente de données…', importData:'Importer des données',
    landingTitle:'Déposez vos données de conduite ici',
    landingDesc:"Sélectionnez ou déposez les trois fichiers CSV exportés par votre véhicule : conduite, énergie et carrosserie. Les données sont analysées uniquement dans votre navigateur et ne sont jamais envoyées.",
    dropTitle:'Glissez les fichiers CSV ici', dropSub:'ou utilisez le bouton ci-dessous', pickFiles:'Choisir des fichiers CSV',
    sampleBtn:"Essayer des données d'exemple", sampleNote:"Charge un trajet d'exemple anonymisé : 23,3 km, max 94 km/h",
    sampleLoading:"Chargement de l'exemple…", sampleError:"Impossible de charger l'exemple. Vérifiez le dossier sample-data, ou importez vos CSV.",
    hintName:"Les noms contenant <code>operation</code> / <code>power_energy</code> / <code>status</code> sont détectés automatiquement.<br>La détection utilise les en-têtes comme <code>vin</code> et <code>timer</code>, pas seulement le nom du fichier.",
    privacyTitle:'Vos données restent en local', privacyDesc:"Rien n'est envoyé à un serveur et rien ne quitte votre navigateur.",
    downloadTitle:'Pas encore de données ?', downloadDesc:'Connectez-vous à votre compte XPENG pour les télécharger :',
    localTitle:'Utiliser hors ligne ?', localDesc:"Placez index.html, styles.css, app.js, replay3d.html, replay3d.js, three.min.js et le dossier sample-data dans un même dossier, puis ouvrez index.html par double-clic. Aucun serveur ni connexion Internet n’est nécessaire.",
    timeRange:'Période', compressGaps:'Compresser les lacunes',
    overviewHint:"Faites glisser pour sélectionner une période · déplacez les poignées pour ajuster · faites glisser le milieu pour décaler · double-cliquez pour tout afficher ; les longues lacunes sont compressées par défaut",
    tabDash:"Vue d'ensemble", tabDrive:'Conduite', tabEnergy:'Énergie', tabBody:'Carrosserie',
    kDist:'Distance', kDriveTime:'Temps de conduite', kAvgSpeed:'Vitesse moyenne', kMaxSpeed:'Vitesse max',
    kNetEnergy:'Énergie nette', kConsumption:'Consommation', kRegen:'Énergie récupérée', kCharged:'Énergie chargée',
    kSoc:'SOC', kRange:'Autonomie restante', kBattTemp:'Température batterie', kCoverage:'Couverture des données',
    sTrips:'{n} trajets', sCoverage:'Couvert {d}', sMovingOnly:'En mouvement uniquement',
    sDischarge:'Décharge {a} · Récupération {b}', sNetPerDist:'Énergie nette / distance', sChargeSessions:'{d} · {n} sessions',
    sSocChange:'Variation {v} %', sRangeChange:'Variation {v} km', sTempRange:'Max / min sur la période', sSpan:'Période {d}',
    tSpeed:'Vitesse', sSpeed:'Vitesse', tSocRange:'SOC / Autonomie', sSoc:'SOC', sRange:'Autonomie',
    tPower:'Puissance batterie / charge', sBattPower:'Puissance batterie', sChgPower:'Puissance de charge',
    tHist:'Répartition des vitesses', noteMoving:'Temps en mouvement uniquement',
    tTemp:'Température batterie', sTMax:'Max', sTMin:'Min',
    tAccel:'Accélération', sLong:'Longitudinale', sLat:'Latérale',
    tSteer:'Angle de volant', sSteer:'Angle',
    tPedal:'Pédales', sAccPedal:'Accélérateur %', sBrake:'Frein',
    tGear:'Rapport', sGear:'Rapport', tOdo:'Compteur kilométrique', sOdo:'Compteur',
    tVoltCurr:'Tension / courant batterie', sVolt:'Tension', sCurr:'Courant',
    tMotor:'Régime / couple moteur', sRpm:'Régime', sTorque:'Couple',
    tDoors:"État des portes (intervalles d'ouverture)", lFL:'Avant gauche', lFR:'Avant droit', lRL:'Arrière gauche', lRR:'Arrière droit',
    tTrunk:'État du coffre', lTrunk:'Coffre',
    tTpms:'Pression des pneus', lTpFL:'Avant gauche', lTpFR:'Avant droit', lTpRL:'Arrière gauche', lTpRR:'Arrière droit',
    emptyRange:'Aucune donnée sur cette période', hDuration:'Temps en mouvement', open:'Ouvert', closed:'Fermé',
    all:'Tout', drive:'Trajet', charge:'Recharge', groupDate:'Date', groupTrip:'Trajets / recharge', driveShort:'conduite',
    driveNote:'Presque aucun roulage sur cette période ({d} en mouvement). Le véhicule était surtout stationné ou en charge, donc les graphiques de conduite semblent vides. Essayez un bouton de trajet ou une période plus large.',
    rows:'lignes', files:'fichiers', points:'points', notImported:'non importé', missing:'Manquant : {list}',
    vin:'VIN', model:'Modèle', merged:'Fusion', coverage:'Couverture',
    infoHint:"Les valeurs sentinelles comme 255 / 1023 / 701,25 sont filtrées ; la distance est intégrée à partir de la vitesse ; un intervalle supérieur au seuil adaptatif (3 minutes par défaut, élargi pour les données éparses) coupe la courbe et est exclu des statistiques. Toutes les analyses sont effectuées localement dans le navigateur.",
    toastNoData:"Aucune donnée valide n'a été trouvée", toastChoose:'Veuillez choisir des fichiers CSV',
    toastUnrecognized:'Fichier non reconnu : {name}', toastNoUsable:"Aucun fichier de données utilisable n'a été reconnu",
    toastMissing:'Fichiers conduite / énergie manquants', toastLoaded:'{n} fichiers chargés',
    toastParse:"Échec de l'analyse : {msg}", langName:'Langue',
    typeOperation:'Conduite', typeEnergy:'Énergie', typeStatus:'Carrosserie',
    tabInsight:'Analyses', tabReplay:'Relecture', replayFull:'Plein écran', tFingerprint:'Empreinte de conduite', tGg:'Diagramme g-g (accélération)', tChargeCurve:'Courbe de charge',
    tEff:'Consommation selon la vitesse', tHeat:'Carte d\'utilisation', tSpread:'Écart de température des cellules', tBattHealth:'Santé de la batterie', sSpread:'Écart', sGrade:'Pente',
    rSmooth:'Douceur', rAccel:'Accélération', rBrake:'Freinage', rCorner:'Virage', rSpeed:'Vitesse', rEco:'Efficacité',
    ggNote:'X : latéral · Y : longitudinal', chargeNote:'Puissance de charge moyenne par palier de SOC', effNote:'Consommation moyenne par 10 km/h',
    heatNote:'Temps de conduite par jour de la semaine × heure',
    battCapacity:'Capacité utile estimée', battCapacitySub:'D\'après ΔkWh / ΔSOC pendant la charge',
    battLoss:'Pertes de charge', battLossSub:'Entrée borne vs reçu batterie',
    battTempSpread:'Écart max de température', battTempSpreadSub:'Température max − min sur la période',
    battSessions:'Sessions de charge', colStart:'Début', colDur:'Durée', colSoc:'SOC', colKWh:'Chargé',
    colMaxKW:'Puissance max', colCap:'Capacité est.', battNoSessions:'Aucune charge sur cette période',
    battEstimateNote:'La capacité est une estimation approximative, sensible à la température, aux pertes et à la précision du SOC.',
    tReplay:'Relecture de trajet', replaySession:'Choisir un trajet', replayPlay:'Lecture', replayPause:'Pause',
    replaySpeed:'Vitesse', replayEmpty:'Aucune session de conduite à relire',
    replayStats:'{d} · {m} de conduite · max {v} km/h', replayTime:'Temps',
    replayView:'Vue', replay3dLoading:'Chargement de la 3D…', replay3dError:'Échec du chargement 3D. Rechargez la page.',
    exportCSV:'Exporter CSV', exportPNG:'Exporter l\'image', exportDone:'Exporté', noData:'Aucune donnée'
  },
};

function detectLang(){
  try{
    const saved=localStorage.getItem('xpeng.lang');
    if(saved && I18N[saved]) return saved;
  }catch(e){}
  return 'en';
}
let lang=detectLang();
function tr(key,vars){
  let s=(I18N[lang] && I18N[lang][key]!==undefined) ? I18N[lang][key] : I18N.zh[key];
  if(s===undefined) s=key;
  if(vars) for(const k in vars) s=s.split('{'+k+'}').join(String(vars[k]));
  return s;
}
function applyStaticI18n(){
  document.documentElement.lang = lang==='zh' ? 'zh-CN' : lang;
  document.title=tr('appTitle');
  document.querySelectorAll('[data-i18n]').forEach(el=>{ el.textContent=tr(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(el=>{ el.innerHTML=tr(el.dataset.i18nHtml); });
  const sel=document.getElementById('langSel');
  if(sel){ sel.value=lang; sel.setAttribute('aria-label', tr('langName')); }
}
function rebuildCharts(){
  const hidden=[];
  for(const [id,ch] of state.charts) for(const k of ch.hidden) hidden.push(id+'|'+k);
  state.charts.clear(); state.built=false;
  for(const p of ['dash','drive','energy','body','insight','replay']){
    const el=document.getElementById('page-'+p); if(el) el.innerHTML='';
  }
  buildCharts();
  for(const pair of hidden){
    const i=pair.indexOf('|');
    const ch=state.charts.get(pair.slice(0,i));
    if(ch) ch.hidden.add(pair.slice(i+1));
  }
  for(const ch of state.charts.values()){
    ch.card.querySelectorAll('.lg').forEach(b=>{
      if(b.dataset.key) b.classList.toggle('off', ch.hidden.has(b.dataset.key));
    });
  }
}
function setLang(l){
  if(!I18N[l] || l===lang) return;
  lang=l;
  try{ localStorage.setItem('xpeng.lang', l); }catch(e){}
  if(window.Replay3D) Replay3D.setLang(l);
  applyStaticI18n();
  if(data.rows.length){
    rebuildCharts();
    updateMeta(); updateFileChips(); renderDataInfo();
    buildQuickJumps(); updateRangeLabel();
    renderOverview(); renderActivePage();
  } else {
    updateFileChips();
  }
}


/* ================= 小工具 ================= */
const $ = s => document.querySelector(s);
const pad2 = n => String(n).padStart(2,'0');

function fmtFull(t){
  const d = new Date(t*1000);
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}
function fmtHM(t){
  const d = new Date(t*1000);
  return `${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function fmtSession(t){
  const d=new Date(t*1000);
  const day=d.toLocaleDateString(LOCALE[lang],{month:'2-digit',day:'2-digit'});
  return day+' '+pad2(d.getHours())+':'+pad2(d.getMinutes());
}
function fmtClock(t){
  const d=new Date(t*1000);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}
function fmtDay(t){
  const d = new Date(t*1000);
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}
function fmtInt(n){ return Number(n).toLocaleString(LOCALE[lang]); }
function fmtDec(v,d){ return Number(v.toFixed(d)).toLocaleString(LOCALE[lang], {maximumFractionDigits:d}); }
function fmtDur(sec){
  if(!isFinite(sec) || sec < 0) return '—';
  const s = Math.round(sec);
  if(lang==='zh'){
    if(s < 60) return `${s}秒`;
    const totalMin = Math.round(s/60);
    const d = Math.floor(totalMin/1440);
    const h = Math.floor(totalMin%1440/60);
    const m = totalMin%60;
    if(d > 0) return `${d}天${h}小时`;
    if(h > 0) return `${h}小时${m}分`;
    return `${m}分`;
  }
  if(lang==='fr'){
    if(s < 60) return `${s} s`;
    const totalMin = Math.round(s/60);
    const d = Math.floor(totalMin/1440);
    const h = Math.floor(totalMin%1440/60);
    const m = totalMin%60;
    if(d > 0) return `${d} j ${h} h`;
    if(h > 0) return `${h} h ${m} min`;
    return `${m} min`;
  }
  if(s < 60) return `${s}s`;
  const totalMin = Math.round(s/60);
  const d = Math.floor(totalMin/1440);
  const h = Math.floor(totalMin%1440/60);
  const m = totalMin%60;
  if(d > 0) return `${d}d ${h}h`;
  if(h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
function fmtVal(v){
  if(v === null || v === undefined || !isFinite(v)) return '—';
  const a = Math.abs(v);
  const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3;
  return Number(v.toFixed(d)).toLocaleString(LOCALE[lang], {maximumFractionDigits:d});
}
function fmtAxis(v, step){
  const a = Math.abs(v);
  if(step !== undefined && step > 0){
    if(step < 0.01) return fmtDec(v,3);
    if(step < 0.1) return fmtDec(v,2);
    if(step < 1) return fmtDec(v,1);
    if(step < 5) return fmtDec(v,1);
  }
  if(a >= 1e6) return (v/1e6).toFixed(1)+'M';
  if(a >= 1000) return fmtInt(v);
  if(a >= 100) return fmtInt(v);
  if(a >= 10) return fmtInt(v);
  if(a >= 1) return fmtDec(v,1);
  if(a === 0) return '0';
  return fmtDec(v,2);
}
function rgba(hex,a){
  const n = parseInt(hex.slice(1),16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}
function clamp(v,a,b){ return v<a?a:v>b?b:v; }

function lowerBound(rows,t){
  let lo=0, hi=rows.length;
  while(lo<hi){ const mid=(lo+hi)>>1; if(rows[mid].t < t) lo=mid+1; else hi=mid; }
  return lo;
}
function upperBound(rows,t){
  let lo=0, hi=rows.length;
  while(lo<hi){ const mid=(lo+hi)>>1; if(rows[mid].t <= t) lo=mid+1; else hi=mid; }
  return lo;
}
function nearestIndex(t){
  const rows=data.rows;
  if(!rows.length) return -1;
  let i=lowerBound(rows,t);
  if(i>=rows.length) return rows.length-1;
  if(i>0 && Math.abs(rows[i-1].t-t) < Math.abs(rows[i].t-t)) i--;
  return i;
}

function toast(msg){
  const el=$('#toast');
  el.textContent=msg; el.classList.add('on');
  clearTimeout(toast._t);
  toast._t=setTimeout(()=>el.classList.remove('on'),2600);
}
function showLoading(on){ $('#loading').classList.toggle('on', on); }

/* ================= CSV 解析 ================= */
function parseCSV(text){
  if(text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  // 自动识别分隔符（逗号 / 分号 / 制表符）
  const nl=text.indexOf('\n');
  const head=nl>=0 ? text.slice(0,nl) : text;
  let delim=',';
  const counts={ ',':(head.match(/,/g)||[]).length, ';':(head.match(/;/g)||[]).length, '\t':(head.match(/\t/g)||[]).length };
  for(const d of [';','\t']) if(counts[d]>counts[delim]) delim=d;
  const rows=[]; let row=[], field='', inQ=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(inQ){
      if(ch === '"'){
        if(text[i+1] === '"'){ field+='"'; i++; }
        else inQ=false;
      } else field+=ch;
    } else {
      if(ch === '"') inQ=true;
      else if(ch === delim){ row.push(field); field=''; }
      else if(ch === '\n'){ row.push(field); rows.push(row); row=[]; field=''; }
      else if(ch === '\r'){ /* skip */ }
      else field+=ch;
    }
  }
  if(field.length || row.length){ row.push(field); rows.push(row); }
  if(!rows.length) return [];
  const header=rows[0].map(h=>h.trim());
  const out=[];
  for(let i=1;i<rows.length;i++){
    const r=rows[i];
    if(r.length===1 && r[0]==='') continue;
    const o={};
    for(let j=0;j<header.length;j++) o[header[j]] = r[j] === undefined ? '' : r[j];
    out.push(o);
  }
  return out;
}

/* ================= 通用字段识别（兼容不同车型 / 不同表头） ================= */
const TIME_ALIASES=['timer','timestamp','time','ts','collect_time','collecttime','datetime','date_time','log_time','logtime','event_time','eventtime','gps_time','gpstime','record_time','recordtime'];
const TIME_PATTERNS=[/^timer$/i,/^time(stamp)?$/i,/time.?stamp/i,/^ts([(_].*)?$/i,/date.?time/i,/collect.?time/i,/log.?time/i,/event.?time/i,/record.?time/i,/^time$/i,/时间/i];
const VIN_ALIASES=['vin','vehicle_vin','veh_vin','vinnum','vin_code','vehicleidentificationnumber'];
const VIN_PATTERNS=[/(^|_)vin($|_)/i,/vehicle.*vin/i];
const MODEL_ALIASES=['vmodel','vehicle_model','vehmodel','model','cartype','car_type','vehicletype','vehicle_type'];
const MODEL_PATTERNS=[/(^|_)model($|_)/i,/car.?type/i];

function normKey(s){ return String(s||'').toLowerCase().replace(/[\s_\-./]/g,''); }
function findColIn(header, aliases, patterns, used){
  const map=new Map(header.map(h=>[normKey(h),h]));
  for(const a of aliases){
    const h=map.get(normKey(a));
    if(h && !used.has(h)) return h;
  }
  for(const p of patterns){
    for(const h of header){ if(!used.has(h) && p.test(h)) return h; }
  }
  return null;
}

const FIELD_ALIASES={
  operation:{
    speed:[['esp_vehspd','vehspd','vehicle_speed','vehiclespeed','gps_vehspd','can_vehspd','speed','veh_speed'],[/vehicle.*speed/i,/veh.*spd/i,/^speed$/i,/车速/]],
    longAcc:[['esp_vehlongaccel','vehlongaccel','long_accel','longitudinal_acceleration'],[/long.*acc/i,/accel.*long/i,/纵向/]],
    latAcc:[['esp_vehlateralaccel','vehlateralaccel','lat_accel','lateral_acceleration'],[/lat.*acc/i,/lateral.*acc/i,/横向/]],
    odo:[['cdcu_totalodometer','totalodometer','odometer','total_odo','odo','mileage'],[/odometer/i,/total.*odo/i,/^odo$/i,/里程/]],
    steerSpd:[['eps_steeringanglespd','steeringanglespeed','steering_angle_speed'],[/steer.*spd/i,/steer.*speed/i,/转角速度/]],
    steer:[['eps_steeringangle','steeringangle','steering_angle','steer_angle','steeringwheelangle'],[/steer.*angle/i,/steering.*angle/i,/方向盘.*角/i]],
    accPedal:[['ldcu_accpedalsig','accpedal','acc_pedal','acceleratorpedal','accelerator_pedal'],[/acc.*pedal/i,/accelerator/i,/油门/]],
    brake:[['ldcu_brkpedalst','brkpedalst','brakepedal','brake_pedal','brakestatus','brake_status'],[/brk.*pedal/i,/brake.*pedal/i,/brake.*status/i,/刹车/]],
    gear:[['ldcu_currentgearlev','currentgear','gear','gearposition','gear_position'],[/gear/i,/挡位/]]
  },
  energy:{
    rpm:[['ipur_actrotspd','ipuf_actrotspd','motor_speed','motorrpm','rotspd','rpm'],[/rot.*spd/i,/motor.*spd/i,/rpm/i,/转速/]],
    torque:[['ipur_acttorq','ipuf_acttorq','motor_torque','torque'],[/torq/i,/扭矩/]],
    rpmF:[['ipuf_actrotspd','motor_speed_front','rpm_front'],[/front.*rot.*spd/i,/rot.*spd.*front/i,/前电机.*转速/i]],
    torqueF:[['ipuf_acttorq','motor_torque_front','torque_front'],[/front.*torq/i,/torq.*front/i,/前电机.*扭矩/i]],
    volt:[['bms_battvolt','battvolt','battery_voltage','packvoltage','pack_voltage','hvvolt'],[/batt.*volt/i,/battery.*volt/i,/pack.*volt/i,/电压/]],
    curr:[['bms_battcurr','battcurr','battery_current','packcurrent','pack_current','hvcurrent'],[/batt.*curr/i,/battery.*curr/i,/pack.*curr/i,/电流/]],
    chrgPwr:[['ldcu_chrgpwr','chrgpwr','chargepower','charge_power','chargingpower','charging_power'],[/chg.*pwr/i,/charg.*power/i,/充电.*功率/i]],
    power:[['bms_battpwr','battpower','battery_power','packpower','pack_power'],[/batt.*pwr/i,/battery.*power/i]],
    soc:[['ldcu_bms_soc_disp','bms_soc','soc','stateofcharge','state_of_charge','battery_soc','batt_soc','battlevel'],[/soc/i,/state.*of.*charge/i,/battery.*level/i,/电量/]],
    tMax:[['bms_batttempmax_gb','bms_batttempmax','batttempmax','battery_temp_max','batt_temp_max'],[/temp.*max/i,/最高温度/]],
    tMin:[['bms_batttempmin_gb','bms_batttempmin','batttempmin','battery_temp_min','batt_temp_min'],[/temp.*min/i,/最低温度/]],
    range:[['ldcu_dstbatdisp_dynamic','dstbatdisp','remainingrange','remaining_range','range','battery_range','cruiserange'],[/dstbat/i,/remaining.*range/i,/^range$/i,/续航/]]
  },
  status:{
    dFL:[['ldcu_driverdoorajarst','driverdoorajarst','driver_door','frontleftdoor','fl_door'],[/driver.*door/i,/front.*left.*door/i,/左前门/]],
    dFR:[['rdcu_psngrdoorajarst','psngrdoorajarst','passengerdoor','frontrightdoor','fr_door'],[/passenger.*door/i,/front.*right.*door/i,/右前门/]],
    dRL:[['ldcu_rldoorajarst','rldoorajarst','rearleftdoor','rl_door'],[/rear.*left.*door/i,/左后门/]],
    dRR:[['rdcu_rrdoorajarst','rrdoorajarst','rearrightdoor','rr_door'],[/rear.*right.*door/i,/右后门/]],
    trunk:[['rdm_tropenersts','trunkopenersts','trunkstatus','trunk_status','tailgate','trunk'],[/trunk/i,/tailgate/i,/尾门/]],
    tpFL:[['ldcu_tpmsprfl','tpmsprfl','tirepressurefl','tyre_pressure_fl','tpms_fl'],[/tpms.*fl/i,/(tire|tyre).*(fl|front.*left)/i,/左前/]],
    tpFR:[['ldcu_tpmsprfr','tpmsprfr','tirepressurefr','tyre_pressure_fr','tpms_fr'],[/tpms.*fr/i,/(tire|tyre).*(fr|front.*right)/i,/右前/]],
    tpRL:[['ldcu_tpmsprrl','tpmsprrl','tirepressurerl','tyre_pressure_rl','tpms_rl'],[/tpms.*rl/i,/(tire|tyre).*(rl|rear.*left)/i,/左后/]],
    tpRR:[['ldcu_tpmsprrr','tpmsprrr','tirepressurerr','tyre_pressure_rr','tpms_rr'],[/tpms.*rr/i,/(tire|tyre).*(rr|rear.*right)/i,/右后/]]
  }
};
const RANGE={
  speed:[0,300], longAcc:[-30,30], latAcc:[-30,30], odo:[0,2e6],
  steer:[-1200,1200], steerSpd:[-2000,2000], accPedal:[0,100], brake:[0,100], gear:[0,10],
  rpm:[0,30000], torque:[-2000,2000], rpmF:[0,30000], torqueF:[-2000,2000], volt:[0,1e6], curr:[-1e6,1e6], chrgPwr:[0,1e6], power:[-1e6,1e6],
  soc:[0,100], tMax:[-60,150], tMin:[-60,150], range:[0,1500],
  dFL:[0,9], dFR:[0,9], dRL:[0,9], dRR:[0,9], trunk:[0,9],
  tpFL:[0,1000], tpFR:[0,1000], tpRL:[0,1000], tpRR:[0,1000]
};
const BIT={ operation:1, energy:2, status:4 };
const BAD={
  speed:[255], soc:[255], volt:[1023], curr:[1023], tMax:[215], tMin:[215], range:[1638.3],
  tpFL:[701.25], tpFR:[701.25], tpRL:[701.25], tpRR:[701.25]
};
const ALL_KEYS=Object.keys(RANGE);

function buildColMap(type, header){
  const defs=FIELD_ALIASES[type]||{};
  const used=new Set();
  const out={};
  for(const field of Object.keys(defs)){
    const d=defs[field];
    const col=findColIn(header, d[0]||[], d[1]||[], used);
    if(col){ out[field]=col; used.add(col); }
  }
  return out;
}

function detectScales(rows, cols){
  const samples={};
  const step=Math.max(1,Math.floor(rows.length/500));
  const keys=Object.keys(cols);
  for(let i=0;i<rows.length;i+=step){
    const src=rows[i];
    for(const key of keys){
      const raw=src[cols[key]];
      if(raw===undefined || raw===null) continue;
      const str=String(raw).trim();
      if(!str) continue;
      const n=Number(str);
      if(!Number.isFinite(n)) continue;
      const bad=BAD[key];
      if(bad && bad.some(b=>Math.abs(n-b)<1e-6)) continue;
      const r=RANGE[key];
      if(r && (n<r[0] || n>r[1])) continue;
      (samples[key] || (samples[key]=[])).push(n);
    }
  }
  const median=a=>{ const b=a.slice().sort((x,y)=>x-y); return b[b.length>>1]; };
  const maxOf=a=>a.reduce((m,v)=>v>m?v:m,-Infinity);
  const maxAbs=a=>a.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  const scales={};
  for(const key of Object.keys(samples)){
    const a=samples[key];
    if(key==='soc'){ if(maxOf(a)>0.2 && maxOf(a)<=1.05) scales.soc=100; }
    else if(key.indexOf('tp')===0){ const m=median(a); if(m<10) scales[key]=100; else if(m<60) scales[key]=6.89476; }
    else if(key==='volt'){ if(median(a)>5000) scales.volt=0.001; }
    else if(key==='curr'){ if(maxAbs(a)>5000) scales.curr=0.001; }
    else if(key==='chrgPwr' || key==='power'){ if(maxOf(a)>1000) scales[key]=0.001; }
  }
  return scales;
}

function analyzeFile(name, rows){
  if(!rows || !rows.length) return null;
  const header=Object.keys(rows[0]||{});
  if(!header.length) return null;
  const timeCol=findColIn(header,TIME_ALIASES,TIME_PATTERNS,new Set());
  if(!timeCol) return null;
  const vinCol=findColIn(header,VIN_ALIASES,VIN_PATTERNS,new Set());
  const modelCol=findColIn(header,MODEL_ALIASES,MODEL_PATTERNS,new Set());
  const types=[];
  for(const type of TYPES){
    const cols=buildColMap(type,header);
    if(Object.keys(cols).length) types.push({type,cols,scales:detectScales(rows,cols)});
  }
  if(!types.length) return null;
  return {name,rows,timeCol,vinCol,modelCol,types};
}

function toTime(raw){
  if(raw===null || raw===undefined) return NaN;
  const str=String(raw).trim();
  if(!str) return NaN;
  if(/^-?\d{10,19}(\.\d+)?$/.test(str)){
    let n=Number(str);
    if(n>=1e17) n/=1e9;
    else if(n>=1e14) n/=1e6;
    else if(n>=1e11) n/=1e3;
    return Math.round(n);
  }
  const iso=str.replace(' ','T');
  let d=new Date(iso);
  if(!isFinite(d.getTime()) && /^\d{2}\.\d{2}\.\d{4}/.test(str)){
    const m=str.match(/^(\d{2})\.(\d{2})\.(\d{4})(.*)$/);
    d=new Date(m[3]+'-'+m[2]+'-'+m[1]+(m[4]||''));
  }
  return isFinite(d.getTime()) ? Math.round(d.getTime()/1000) : NaN;
}

function readNum(src, col, key, row, scales){
  const raw=src[col];
  if(raw===undefined || raw===null){ row[key]=null; return; }
  const str=String(raw).trim();
  if(str==='' || str==='-' || str==='--' || /^n\/?a$/i.test(str) || /^null$/i.test(str)){ row[key]=null; return; }
  let n=Number(str);
  if(!Number.isFinite(n) && /^-?\d+,\d+$/.test(str)) n=Number(str.replace(',','.'));
  if(key==='gear') row.gearRaw=str.toUpperCase();
  if(!Number.isFinite(n) && key==='gear'){
    const g=str.toUpperCase();
    const map={P:0,R:1,N:2,D:3,S:4,E:5,B:6};
    if(g in map) n=map[g];
    else if(/^D\d+$/.test(g)) n=3;
    else if(/^[1-9]$/.test(g)) n=Number(g);
  }
  if(!Number.isFinite(n)){ row[key]=null; return; }
  const bad=BAD[key];
  if(bad && bad.some(b=>Math.abs(n-b)<1e-6)){ row[key]=null; return; }
  const sc=scales && scales[key];
  if(sc) n*=sc;
  const r=RANGE[key];
  row[key]=(!r || (n>=r[0] && n<=r[1])) ? n : null;
}

function computeGap(rows){
  if(rows.length<2) return 180;
  const ds=[];
  const step=Math.max(1,Math.floor(rows.length/8000));
  for(let i=step;i<rows.length;i+=step){
    const d=rows[i].t-rows[i-step].t;
    if(d>0 && d<=7200) ds.push(d/step);
  }
  if(!ds.length) return 180;
  ds.sort((a,b)=>a-b);
  const med=ds[ds.length>>1];
  return clamp(Math.round(Math.max(180, med*6)),180,1800);
}

function fillGaps(rows, limit){
  for(let i=1;i<rows.length;i++){
    if(rows[i].t-rows[i-1].t>limit) continue;
    for(const k of ALL_KEYS){
      if((rows[i][k]===null || rows[i][k]===undefined) && rows[i-1][k]!==null && rows[i-1][k]!==undefined){
        rows[i][k]=rows[i-1][k];
      }
    }
  }
}

function buildData(){
  const map=new Map();
  data.vins.clear(); data.models.clear();

  for(const type of TYPES){
    for(const f of FILES[type]){
      for(const src of f.rows){
        const tt=toTime(src[f.timeCol]);
        if(!Number.isFinite(tt) || tt<1e9) continue;
        let row=map.get(tt);
        if(!row){ row={ t:tt, mask:0 }; map.set(tt,row); }
        for(const [key,col] of Object.entries(f.cols)) readNum(src,col,key,row,f.scales);
        row.mask |= BIT[type];
        if(f.vinCol){
          const v=String(src[f.vinCol]===undefined||src[f.vinCol]===null?'':src[f.vinCol]).trim();
          if(v && v!=='null' && v!=='NULL') data.vins.add(v);
        }
        if(f.modelCol){
          const v=String(src[f.modelCol]===undefined||src[f.modelCol]===null?'':src[f.modelCol]).trim();
          if(v && v!=='null' && v!=='NULL') data.models.add(v);
        }
      }
    }
  }

  const rows=[...map.values()].sort((a,b)=>a.t-b.t);
  data.rows=rows;
  data.min=rows.length?rows[0].t:0;
  data.max=rows.length?rows[rows.length-1].t:0;
  data.gap=computeGap(rows);
  fillGaps(rows,data.gap);
  for(const r of rows){
    if(r.power===null || r.power===undefined){
      if(r.volt!==null && r.volt!==undefined && r.curr!==null && r.curr!==undefined){
        const p=r.volt*r.curr/1000;
        if(p>=-400 && p<=400) r.power=p;
      }
    }
    r.tSpread=(r.tMax!==null && r.tMax!==undefined && r.tMin!==null && r.tMin!==undefined)
      ? Math.max(0, r.tMax-r.tMin) : null;
  }
  // 挡位映射：优先使用原始字母；纯数字编码则按数据特征推断（出现最多的静止挡=P，最高车速挡=D）
  data.gearMap=new Map();
  {
    const stat=new Map();
    for(const r of rows){
      if(r.gear===null || r.gear===undefined) continue;
      const k=Math.round(r.gear);
      let x=stat.get(k);
      if(!x){ x={n:0,moving:0,vmax:0,letter:null}; stat.set(k,x); }
      x.n++;
      const v=r.speed;
      if(v!==null && v!==undefined){ if(v>=1) x.moving++; if(v>x.vmax) x.vmax=v; }
      if(r.gearRaw && /^[PRNDSEB]$/.test(r.gearRaw)) x.letter=r.gearRaw;
    }
    const entries=[...stat.entries()];
    if(entries.length){
      entries.sort((a,b)=>b[1].vmax-a[1].vmax);
      const d=entries[0];
      data.gearMap.set(d[0], d[1].letter||'D');
      const rest=entries.slice(1);
      const p=rest.filter(e=>e[1].moving===0).sort((a,b)=>b[1].n-a[1].n)[0] || rest[0];
      if(p) data.gearMap.set(p[0], p[1].letter||'P');
      const others=rest.filter(e=>e!==p);
      const rr=others.slice().sort((a,b)=>b[1].moving-a[1].moving)[0];
      if(rr && rr[1].moving>0) data.gearMap.set(rr[0], rr[1].letter||'R');
      for(const e of others){
        if(data.gearMap.has(e[0])) continue;
        data.gearMap.set(e[0], e[1].letter||'N');
      }
    }
  }
  data.fileInfo={};
  for(const k of TYPES){
    const list=FILES[k];
    if(list && list.length){
      data.fileInfo[k]={ names:list.map(f=>f.name), n:list.reduce((a,f)=>a+f.rows.length,0) };
    }
  }
  data.sessions=[];
  let sess=null, prevT=null;
  for(const r of rows){
    if(!sess || r.t-prevT>data.gap){ sess={a:r.t,b:r.t}; data.sessions.push(sess); }
    sess.b=r.t; prevT=r.t;
  }
  data.driveSessions=[]; data.chargeSessions=[];
  // 驾驶会话：连续记录段里有行驶的部分
  let segStart=0;
  for(let i=1;i<=rows.length;i++){
    if(i===rows.length || rows[i].t-rows[i-1].t>data.gap){
      let fi=-1, li=-1;
      for(let k=segStart;k<i;k++){
        const v=rows[k].speed;
        if(v!==null && v!==undefined && v>=1){ if(fi<0) fi=k; li=k; }
      }
      if(fi>=0 && li>fi) data.driveSessions.push(metricRange(rows,fi,li));
      segStart=i;
    }
  }
  // 充电会话：允许充电中途短暂“打盹”
  let cStart=-1, cLast=-1;
  const chgTol=Math.max(data.gap,900);
  const flushCharge=()=>{
    if(cStart>=0 && cLast>cStart) data.chargeSessions.push(metricRange(rows,cStart,cLast));
    cStart=-1; cLast=-1;
  };
  for(let i=0;i<rows.length;i++){
    const v=rows[i].chrgPwr;
    if(v===null || v===undefined || v<=0.5) continue;
    if(cStart<0) cStart=i;
    else if(rows[i].t-rows[cLast].t>chgTol) flushCharge(), cStart=i;
    cLast=i;
  }
  flushCharge();
}

function metricRange(rows,i0,i1){
  let distM=0,movingS=0,maxSpeed=0,netKWh=0,disKWh=0,regKWh=0,chgKWh=0,chgInKWh=0,battInKWh=0,maxKW=0;
  let socA=null,socB=null;
  for(let i=i0;i<=i1;i++){
    const r=rows[i];
    if(r.soc!==null && r.soc!==undefined){ if(socA===null) socA=r.soc; socB=r.soc; }
    if(i===i0) continue;
    const p=rows[i-1];
    const dt=r.t-p.t;
    if(dt<=0 || dt>(data.gap||GAP)) continue;
    const v0=p.speed, v1=r.speed;
    const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
           :(v0!==null&&v0!==undefined)?v0
           :(v1!==null&&v1!==undefined)?v1:null;
    if(vv!==null){
      distM+=vv/3.6*dt;
      if(vv>=1) movingS+=dt;
      if(vv>maxSpeed) maxSpeed=vv;
    }
    const pw=(p.power!==null&&p.power!==undefined&&r.power!==null&&r.power!==undefined)?(p.power+r.power)/2
           :(p.power!==null&&p.power!==undefined)?p.power
           :(r.power!==null&&r.power!==undefined)?r.power:null;
    if(pw!==null){
      netKWh+=pw*dt/3600;
      if(pw>0) disKWh+=pw*dt/3600; else regKWh+=-pw*dt/3600;
    }
    const cw=(p.chrgPwr!==null&&p.chrgPwr!==undefined&&r.chrgPwr!==null&&r.chrgPwr!==undefined)?(p.chrgPwr+r.chrgPwr)/2
           :(p.chrgPwr!==null&&p.chrgPwr!==undefined)?p.chrgPwr
           :(r.chrgPwr!==null&&r.chrgPwr!==undefined)?r.chrgPwr:null;
    if(cw!==null && cw>0.5){
      chgInKWh+=cw*dt/3600;
      if(cw>maxKW) maxKW=cw;
      if(pw!==null && pw<0){ battInKWh+=-pw*dt/3600; chgKWh+=-pw*dt/3600; }
      else chgKWh+=cw*dt/3600;
    }
  }
  return {a:rows[i0].t,b:rows[i1].t,i0,i1,distM,movingS,maxSpeed,netKWh,disKWh,regKWh,chgKWh,chgInKWh,battInKWh,maxKW,socA,socB};
}

/* ================= 时间刻度 ================= */
function niceNum(x, round){
  const exp=Math.floor(Math.log10(x));
  const f=x/Math.pow(10,exp);
  let nf;
  if(round){ nf = f<1.5?1 : f<3?2 : f<7?5 : 10; }
  else { nf = f<=1?1 : f<=2?2 : f<=5?5 : 10; }
  return nf*Math.pow(10,exp);
}
function axisTicks(min,max,count){
  if(!isFinite(min) || !isFinite(max)) return {ticks:[0,1]};
  if(max-min < 1e-9){ const d=Math.max(1,Math.abs(max)*0.1); min-=d; max+=d; }
  const step=niceNum((max-min)/(count||4), true);
  const start=Math.ceil(min/step)*step;
  const ticks=[];
  for(let k=0;;k++){
    const v=start+k*step;
    if(v>max+step*1e-6) break;
    ticks.push(Math.abs(v)<step*1e-9?0:v);
  }
  return {ticks,step};
}
const TSTEPS=[5,10,15,30,60,120,300,600,900,1800,3600,7200,10800,21600,43200,86400,172800,604800,1209600];
function timeTicks(t0,t1,count){
  const span=t1-t0;
  let step=TSTEPS[TSTEPS.length-1];
  for(const s of TSTEPS){ if(span/s <= count){ step=s; break; } }
  let start;
  if(step>=86400){
    const d=new Date(t0*1000); d.setHours(0,0,0,0);
    start=d.getTime()/1000;
    while(start < t0) start+=step;
  } else {
    start=Math.ceil(t0/step)*step;
  }
  const ticks=[];
  for(let t=start;t<=t1;t+=step) ticks.push(t);
  return {ticks,step};
}
function fmtTimeTick(t, span){
  const d=new Date(t*1000);
  if(span<=6*3600) return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if(span<=2*86400) return `${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return `${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}

/* ================= 图表配置 ================= */
function chartSpecs(){
  const socSeries=[
    {key:'soc',label:tr('sSoc'),unit:'%',color:C.soc},
    {key:'range',label:tr('sRange'),unit:'km',color:C.range,axis:'right'}
  ];
  return {
    dash:[
      {id:'d-speed', title:tr('tSpeed'), unit:'km/h', h:200, series:[{key:'speed',label:tr('sSpeed'),color:C.speed,area:true}]},
      {id:'d-soc', title:tr('tSocRange'), h:200, left:{min:0,max:100}, series:socSeries.map(s=>({...s}))},
      {id:'d-power', title:tr('tPower'), unit:'kW', h:200, series:[
        {key:'power',label:tr('sBattPower'),color:C.power,area:true},
        {key:'chrgPwr',label:tr('sChgPower'),color:C.charge}]},
      {id:'d-hist', type:'bar', title:tr('tHist'), h:200},
      {id:'d-temp', title:tr('tTemp'), unit:'°C', h:200, series:[
        {key:'tMax',label:tr('sTMax'),color:C.tMax},
        {key:'tMin',label:tr('sTMin'),color:C.tMin}]}
    ],
    drive:[
      {id:'v-speed', title:tr('tSpeed'), unit:'km/h', h:210, series:[{key:'speed',label:tr('sSpeed'),color:C.speed,area:true}]},
      {id:'v-accel', title:tr('tAccel'), unit:'m/s²', h:210, series:[
        {key:'longAcc',label:tr('sLong'),color:C.longAcc},
        {key:'latAcc',label:tr('sLat'),color:C.latAcc}]},
      {id:'v-steer', title:tr('tSteer'), unit:'°', h:210, series:[{key:'steer',label:tr('sSteer'),color:C.steer}]},
      {id:'v-pedal', title:tr('tPedal'), h:210, series:[
        {key:'accPedal',label:tr('sAccPedal'),color:C.accPedal,area:true},
        {key:'brake',label:tr('sBrake'),color:C.brake,axis:'right'}]},
      {id:'v-gear', title:tr('tGear'), h:170, left:{min:0,max:9}, series:[{key:'gear',label:tr('sGear'),color:C.gear,step:true}]},
      {id:'v-odo', title:tr('tOdo'), unit:'km', h:180, series:[{key:'odo',label:tr('sOdo'),color:C.odo,step:true}]}
    ],
    energy:[
      {id:'e-soc', title:tr('tSocRange'), h:210, left:{min:0,max:100}, series:socSeries.map(s=>({...s}))},
      {id:'e-volt', title:tr('tVoltCurr'), h:210, series:[
        {key:'volt',label:tr('sVolt'),unit:'V',color:C.volt},
        {key:'curr',label:tr('sCurr'),unit:'A',color:C.curr,axis:'right'}]},
      {id:'e-power', title:tr('tPower'), unit:'kW', h:210, series:[
        {key:'power',label:tr('sBattPower'),color:C.power,area:true},
        {key:'chrgPwr',label:tr('sChgPower'),color:C.charge}]},
      {id:'e-temp', title:tr('tTemp'), unit:'°C', h:210, series:[
        {key:'tMax',label:tr('sTMax'),color:C.tMax},
        {key:'tMin',label:tr('sTMin'),color:C.tMin}]},
      {id:'e-motor', title:tr('tMotor'), h:210, series:[
        {key:'rpm',label:tr('sRpm'),unit:'rpm',color:C.rpm,axis:'right'},
        {key:'torque',label:tr('sTorque'),unit:'N·m',color:C.torque}]}
    ],
    body:[
      {id:'b-doors', type:'bands', title:tr('tDoors'), h:190, lanes:[
        {key:'dFL',label:tr('lFL'),color:C.dFL},
        {key:'dFR',label:tr('lFR'),color:C.dFR},
        {key:'dRL',label:tr('lRL'),color:C.dRL},
        {key:'dRR',label:tr('lRR'),color:C.dRR}]},
      {id:'b-trunk', type:'bands', title:tr('tTrunk'), h:110, lanes:[{key:'trunk',label:tr('lTrunk'),color:C.trunk}]},
      {id:'b-tpms', title:tr('tTpms'), unit:'kPa', h:200, series:[
        {key:'tpFL',label:tr('lTpFL'),color:C.tpFL},
        {key:'tpFR',label:tr('lTpFR'),color:C.tpFR},
        {key:'tpRL',label:tr('lTpRL'),color:C.tpRL},
        {key:'tpRR',label:tr('lTpRR'),color:C.tpRR}]}
    ],
    insight:[
      {id:'i-radar', type:'radar', title:tr('tFingerprint'), h:280},
      {id:'i-gg', type:'gg', title:tr('tGg'), h:240},
      {id:'i-charge', type:'charge', title:tr('tChargeCurve'), unit:'kW', h:240},
      {id:'i-eff', type:'eff', title:tr('tEff'), unit:'Wh/km', h:240},
      {id:'i-heat', type:'heatmap', title:tr('tHeat'), h:235},
      {id:'i-spread', title:tr('tSpread'), unit:'°C', h:200, series:[
        {key:'tSpread',label:tr('sSpread'),color:'#ffd166'},
        {key:'tMax',label:tr('sTMax'),color:C.tMax},
        {key:'tMin',label:tr('sTMin'),color:C.tMin}]}
    ],
    replay:[]
  };
}

function makeCard(spec){
  const card=document.createElement('div');
  card.className='card'+(spec.wide?' wide':'');
  const head=document.createElement('div');
  head.className='card-head';
  const title=document.createElement('div');
  title.className='card-title';
  title.innerHTML=spec.title + (spec.unit?`<span class="unit">${spec.unit}</span>`:'');
  head.appendChild(title);

  const wrap=document.createElement('div');
  wrap.className='chart-wrap';
  wrap.style.height=(spec.h||200)+'px';
  const base=document.createElement('canvas'); base.className='base';
  const overlay=document.createElement('canvas'); overlay.className='overlay';
  const empty=document.createElement('div'); empty.className='empty'; empty.textContent=tr('emptyRange'); empty.hidden=true;
  wrap.append(base,overlay,empty);
  card.append(head,wrap);

  const ch={spec,card,base,overlay,empty,hidden:new Set(),geo:null};

  const items = spec.type==='bands' ? spec.lanes : (Array.isArray(spec.series)? spec.series : []);
  if(items.length){
    const legend=document.createElement('div'); legend.className='legend';
    for(const s of items){
      const b=document.createElement('button'); b.type='button'; b.className='lg'; b.dataset.key=s.key;
      b.innerHTML=`<i style="background:${s.color}"></i>${s.label}`;
      b.addEventListener('click',()=>{
        if(ch.hidden.has(s.key)) ch.hidden.delete(s.key); else ch.hidden.add(s.key);
        b.classList.toggle('off');
        renderChart(ch);
      });
      legend.appendChild(b);
    }
    head.appendChild(legend);
  }
  if(spec.type==='bar'){
    const note=document.createElement('span'); note.className='note'; note.textContent=tr('noteMoving');
    title.appendChild(note);
  }

  const dl=document.createElement('button');
  dl.type='button'; dl.className='dlbtn'; dl.title=tr('exportPNG'); dl.setAttribute('aria-label',tr('exportPNG'));
  dl.textContent='⬇ PNG';
  dl.addEventListener('click',()=>exportChartPNG(ch));
  head.appendChild(dl);

  overlay.addEventListener('pointermove',e=>onHover(ch,e));
  overlay.addEventListener('pointerleave',()=>clearOverlay(ch));

  state.charts.set(spec.id,ch);
  return card;
}

function downloadURL(url,name){
  const a=document.createElement('a');
  a.href=url; a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
}

function exportChartPNG(ch){
  const src=ch.base;
  if(!src.width || !src.height) return;
  const dpr=(ch.geo&&ch.geo.dpr)||Math.min(2,window.devicePixelRatio||1);
  const headH=Math.round(30*dpr);
  const out=document.createElement('canvas');
  out.width=src.width; out.height=src.height+headH;
  const c=out.getContext('2d');
  c.fillStyle='#0b1020'; c.fillRect(0,0,out.width,out.height);
  c.fillStyle='#e8eefc';
  c.font=`${Math.round(12*dpr)}px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif`;
  c.textBaseline='middle';
  c.fillText(ch.spec.title,12*dpr,headH/2);
  c.drawImage(src,0,headH);
  downloadURL(out.toDataURL('image/png'),'xpeng-'+ch.spec.id+'.png');
  toast(tr('exportDone'));
}

function csvEscape(v){
  const str=String(v===null||v===undefined?'':v);
  return /[",\n\r]/.test(str) ? '"'+str.replace(/"/g,'""')+'"' : str;
}

function buildCSV(){
  const [t0,t1]=state.range;
  const st=computeStats();
  const distKm=st.distM/1000;
  const L=[];
  const push=(...a)=>L.push(a.map(csvEscape).join(','));
  push('XPENG dashboard export');
  push('range_start',fmtFull(t0));
  push('range_end',fmtFull(t1));
  push('vin',[...data.vins].join(' '));
  push('model',[...data.models].join(' '));
  push('');
  push('metric','value','unit');
  push('distance',distKm.toFixed(2),'km');
  push('moving_time',Math.round(st.movingS),'s');
  push('span',Math.round(st.spanS),'s');
  push('data_coverage',Math.round(st.dataS),'s');
  push('avg_speed',st.movingS>0?(distKm/(st.movingS/3600)).toFixed(2):'','km/h');
  push('max_speed',st.maxSpeed.toFixed(1),'km/h');
  push('discharge',st.disKWh.toFixed(3),'kWh');
  push('regen',st.regKWh.toFixed(3),'kWh');
  push('net_energy',(st.disKWh-st.regKWh).toFixed(3),'kWh');
  push('charged',st.chgKWh.toFixed(3),'kWh');
  push('charge_time',Math.round(st.chgS),'s');
  push('soc_start',st.socStart===null?'':st.socStart,'%');
  push('soc_end',st.socEnd===null?'':st.socEnd,'%');
  push('range_start',st.rangeStart===null?'':st.rangeStart,'km');
  push('range_end',st.rangeEnd===null?'':st.rangeEnd,'km');
  push('battery_temp_max',isFinite(st.battTMax)?st.battTMax:'','C');
  push('battery_temp_min',isFinite(st.battTMin)?st.battTMin:'','C');
  push('');
  push('drive_sessions');
  push('start','end','duration_s','distance_km','moving_s','max_speed_kmh','net_kwh','regen_kwh','soc_start','soc_end');
  for(const se of sessionsIn(data.driveSessions)){
    push(fmtFull(se.a),fmtFull(se.b),Math.round(se.b-se.a),(se.distM/1000).toFixed(2),Math.round(se.movingS),
      se.maxSpeed.toFixed(1),se.netKWh.toFixed(3),se.regKWh.toFixed(3),
      se.socA===null?'':se.socA,se.socB===null?'':se.socB);
  }
  push('');
  push('charge_sessions');
  push('start','end','duration_s','soc_start','soc_end','battery_in_kwh','charger_in_kwh','max_kw','capacity_est_kwh');
  for(const se of sessionsIn(data.chargeSessions)){
    const dSoc=(se.socA!==null&&se.socB!==null)?se.socB-se.socA:null;
    const cap=(dSoc!==null&&dSoc>=5&&se.battInKWh>0.5)?(se.battInKWh/(dSoc/100)).toFixed(1):'';
    push(fmtFull(se.a),fmtFull(se.b),Math.round(se.b-se.a),
      se.socA===null?'':se.socA,se.socB===null?'':se.socB,
      se.battInKWh.toFixed(3),se.chgInKWh.toFixed(3),se.maxKW.toFixed(2),cap);
  }
  return '\ufeff'+L.join('\n');
}

function exportCSV(){
  if(!data.rows.length){ toast(tr('noData')); return; }
  const blob=new Blob([buildCSV()],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  downloadURL(url,'xpeng-export-'+fmtDay(state.range[0])+'.csv');
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  toast(tr('exportDone'));
}

function makeBatteryCard(){
  const card=document.createElement('div');
  card.className='card wide'; card.id='battCard';
  const head=document.createElement('div'); head.className='card-head';
  const title=document.createElement('div'); title.className='card-title'; title.textContent=tr('tBattHealth');
  head.appendChild(title); card.appendChild(head);
  const body=document.createElement('div'); body.id='battBody'; card.appendChild(body);
  return card;
}

function medianOf(a){
  if(!a.length) return null;
  const b=a.slice().sort((x,y)=>x-y);
  return b[b.length>>1];
}

function renderBatteryCard(){
  const el=document.getElementById('battBody');
  if(!el) return;
  const sessions=sessionsIn(data.chargeSessions).slice().sort((a,b)=>a.a-b.a);
  const caps=[], losses=[];
  for(const se of sessions){
    const dSoc=(se.socA!==null&&se.socA!==undefined&&se.socB!==null&&se.socB!==undefined)?se.socB-se.socA:null;
    if(dSoc!==null && dSoc>=5 && se.battInKWh>0.5){
      const cap=se.battInKWh/(dSoc/100);
      if(cap>10 && cap<250) caps.push(cap);
    }
    if(se.chgInKWh>0.5 && se.battInKWh>0.5) losses.push(1-se.battInKWh/se.chgInKWh);
  }
  const cap=medianOf(caps), loss=medianOf(losses);
  const {i0,i1}=rangeIdx();
  let spreadMax=-Infinity;
  for(let i=i0;i<i1;i++){
    const v=data.rows[i].tSpread;
    if(v!==null && v!==undefined && v>spreadMax) spreadMax=v;
  }
  if(!isFinite(spreadMax)) spreadMax=null;

  let html='<div class="batt-grid">';
  html+=`<div class="batt-stat"><div class="k">${tr('battCapacity')}</div><div class="v">${cap===null?'—':fmtVal(cap)}<small>kWh</small></div><div class="s">${tr('battCapacitySub')}</div></div>`;
  html+=`<div class="batt-stat"><div class="k">${tr('battLoss')}</div><div class="v">${loss===null?'—':fmtVal(loss*100)}<small>%</small></div><div class="s">${tr('battLossSub')}</div></div>`;
  html+=`<div class="batt-stat"><div class="k">${tr('battTempSpread')}</div><div class="v">${spreadMax===null?'—':fmtVal(spreadMax)}<small>°C</small></div><div class="s">${tr('battTempSpreadSub')}</div></div>`;
  html+='</div>';

  if(!sessions.length){
    html+=`<div class="hint">${tr('battNoSessions')}</div>`;
  } else {
    html+=`<div class="table-wrap"><table class="batt-table"><thead><tr>
      <th>${tr('colStart')}</th><th>${tr('colDur')}</th><th>${tr('colSoc')}</th>
      <th>${tr('colKWh')}</th><th>${tr('colMaxKW')}</th><th>${tr('colCap')}</th>
    </tr></thead><tbody>`;
    for(const se of sessions){
      const dSoc=(se.socA!==null&&se.socA!==undefined&&se.socB!==null&&se.socB!==undefined)?se.socB-se.socA:null;
      const c=(dSoc!==null && dSoc>=5 && se.battInKWh>0.5) ? se.battInKWh/(dSoc/100) : null;
      const socTxt=(se.socA!==null&&se.socB!==null)?`${fmtVal(se.socA)}% → ${fmtVal(se.socB)}%`:'—';
      html+=`<tr><td>${fmtSession(se.a)}</td><td>${fmtDur(se.b-se.a)}</td><td>${socTxt}</td>
        <td>${fmtVal(se.battInKWh)} kWh</td><td>${fmtVal(se.maxKW)} kW</td><td>${c===null?'—':fmtVal(c)+' kWh'}</td></tr>`;
    }
    html+='</tbody></table></div>';
  }
  html+=`<div class="hint" style="margin-top:8px">${tr('battEstimateNote')}</div>`;
  el.innerHTML=html;
}

const replay={idx:0, t:0, playing:false, speed:10, raf:null, span:null, canvas:null, curv:0, roadDist:0, gTrail:[], lastDraw:0};
let replayCache={key:null,pts:null,vmax:100,gmax:0.5};

function makeReplayCard(){
  const card=document.createElement('div');
  card.className='card wide'; card.id='replayCard';
  card.innerHTML=`
    <div class="card-head">
      <div class="card-title">${tr('tReplay')}</div>
      <div class="replay-tools">
        <div class="view-toggle" role="group" aria-label="${tr('replayView')}">
          <button class="btn on" id="view2d" type="button" aria-pressed="true">2D</button>
          <button class="btn" id="view3d" type="button" aria-pressed="false">3D</button>
        </div>
        <span class="tools-2d" id="replayTools2d">
          <select id="replaySel" class="langsel"></select>
          <button class="btn" id="replayPlay" type="button">▶</button>
          <select id="replaySpeed" class="langsel">
            ${[1,2,5,10,20,50].map(v=>`<option value="${v}"${v===replay.speed?' selected':''}>${v}×</option>`).join('')}
          </select>
          <span id="replayClock" class="replay-clock"></span>
        </span>
        <button class="btn" id="replayFull" type="button" title="${tr('replayFull')}" aria-label="${tr('replayFull')}">⛶</button>
      </div>
    </div>
    <div id="replay2d">
      <div class="cockpit-wrap" id="cockpitWrap"><canvas id="replayCanvas"></canvas></div>
      <div class="profile-wrap"><canvas id="replayProfile"></canvas></div>
      <div class="replay-scrub"><input type="range" id="replaySeek" min="0" max="1000" value="0" /></div>
      <div id="replayStats" class="replay-stats"></div>
    </div>
    <div id="r3dHost" hidden></div>
  `;
  // 视图按钮在卡片构建时就绑定，避免标签页切换瞬间点击失效
  card.querySelectorAll('#view2d, #view3d').forEach(b=>{
    b.dataset.bound='1';
    b.addEventListener('click',()=>setReplayView(b.id==='view3d'?'3d':'2d'));
  });
  return card;
}

function replayList(){ return data.driveSessions||[]; }
function replaySpan(){
  const list=replayList();
  if(!list.length) return null;
  replay.idx=clamp(replay.idx,0,list.length-1);
  return list[replay.idx];
}

function setupReplay(){
  const sel=document.getElementById('replaySel');
  if(!sel) return;
  bindReplayView();
  if(sel.dataset.bound==='1'){ updateReplayUI(); applyReplayView(); return; }
  sel.dataset.bound='1';
  const list=replayList();
  if(replay.span===null && list.length){
    let best=0;
    for(let i=0;i<list.length;i++) if(list[i].movingS > list[best].movingS) best=i;
    replay.idx=best;
  }
  sel.innerHTML=list.map((s,i)=>`<option value="${i}"${i===replay.idx?' selected':''}>${fmtSession(s.a)} · ${fmtDur(s.b-s.a)} · ${fmtVal(s.distM/1000)} km</option>`).join('');
  const span=replaySpan();
  if(span && replay.span!==span.a){ replay.t=span.a; replay.playing=false; replay.span=span.a; }
  replay.canvas=document.getElementById('replayCanvas');

  sel.addEventListener('change',e=>{
    pauseReplay();
    replay.idx=Number(e.target.value);
    const sp=replaySpan();
    replay.t=sp?sp.a:0; replay.span=sp?sp.a:null;
    replay.curv=0; replay.roadDist=0; replay.gTrail=[]; replay.lastDraw=0;
    drawReplay(); updateReplayUI();
  });
  document.getElementById('replayPlay').addEventListener('click',()=>{
    if(replay.playing) pauseReplay();
    else{
      const sp=replaySpan(); if(!sp) return;
      if(replay.t>=sp.b-0.01) replay.t=sp.a;
      replayLastTs=0;
      replay.playing=true;
      requestAnimationFrame(replayTick);
    }
    updateReplayUI();
  });
  document.getElementById('replaySpeed').addEventListener('change',e=>{ replay.speed=Number(e.target.value); });
  document.getElementById('replaySeek').addEventListener('input',e=>{
    const sp=replaySpan(); if(!sp) return;
    replay.t=sp.a+(Number(e.target.value)/1000)*(sp.b-sp.a);
    drawReplay(); updateReplayUI();
  });
  document.getElementById('replayFull').addEventListener('click',()=>{
    const el=document.getElementById('replayCard');
    if(!el) return;
    if(document.fullscreenElement) document.exitFullscreen();
    else if(el.requestFullscreen) el.requestFullscreen();
    setTimeout(()=>{ if(window.Replay3D) Replay3D.resize(); if(state.replayView!=='3d') drawReplay(); }, 80);
  });
  if(!replay.fsBound){
    replay.fsBound=true;
    document.addEventListener('fullscreenchange',()=>{
      if(state.tab!=='replay') return;
      if(state.replayView==='3d' && window.Replay3D) Replay3D.resize();
      else drawReplay();
    });
  }
  applyReplayView();
  if(state.replayView!=='3d') drawReplay();
  updateReplayUI();
}


/* ---- 2D / 3D 视图切换 ---- */
let r3dLoading=null;
function bindReplayView(){
  const v2=document.getElementById('view2d'), v3=document.getElementById('view3d');
  if(v2 && v2.dataset.bound!=='1'){ v2.dataset.bound='1'; v2.addEventListener('click',()=>setReplayView('2d')); }
  if(v3 && v3.dataset.bound!=='1'){ v3.dataset.bound='1'; v3.addEventListener('click',()=>setReplayView('3d')); }
}
function applyReplayView(){
  const is3d=state.replayView==='3d';
  const two=document.getElementById('replay2d');
  const three=document.getElementById('r3dHost');
  const tools=document.getElementById('replayTools2d');
  const b2=document.getElementById('view2d'), b3=document.getElementById('view3d');
  if(two) two.hidden=is3d;
  if(three) three.hidden=!is3d;
  if(tools) tools.style.display=is3d?'none':'contents';
  if(b2){ b2.classList.toggle('on',!is3d); b2.setAttribute('aria-pressed',String(!is3d)); }
  if(b3){ b3.classList.toggle('on',is3d); b3.setAttribute('aria-pressed',String(is3d)); }
}
function sync3DTo2D(){
  if(!window.Replay3D || !Replay3D.loaded) return;
  const span=replaySpan(); if(!span) return;
  if(Replay3D.sessionStart===span.a) return;
  let idx=0, best=Infinity;
  (Replay3D.data.driveSessions||[]).forEach((s,i)=>{ const dd=Math.abs(s.a-span.a); if(dd<best){ best=dd; idx=i; } });
  Replay3D.selectSession(idx);
}
function sync2DToStart(a){
  const list=replayList();
  if(!list.length || a===null || a===undefined) return;
  let idx=replay.idx, best=Infinity;
  list.forEach((s,i)=>{ const dd=Math.abs(s.a-a); if(dd<best){ best=dd; idx=i; } });
  const span=list[idx];
  if(idx===replay.idx && replay.span===span.a) return;
  pauseReplay();
  replay.idx=idx; replay.t=span.a; replay.span=span.a;
  replay.curv=0; replay.roadDist=0; replay.gTrail=[]; replay.lastDraw=0;
  const sel=document.getElementById('replaySel');
  if(sel) sel.value=String(idx);
  drawReplay(); updateReplayUI();
}
function setReplayView(mode){
  state.replayView=(mode==='3d')?'3d':'2d';
  applyReplayView();
  if(state.replayView==='3d'){
    pauseReplay();
    sync3DTo2D();
    activateReplay3D();
  } else {
    if(window.Replay3D){
      Replay3D.setActive(false);
      sync2DToStart(Replay3D.sessionStart);
    }
    drawReplay();
    // 布局刚恢复可见时尺寸可能还没算好，下一帧再画一次
    requestAnimationFrame(()=>{ if(state.replayView!=='3d' && state.tab==='replay') drawReplay(); });
  }
}
function loadScriptOnce(src){
  return new Promise((res,rej)=>{
    const el=document.createElement('script');
    el.src=src;
    el.onload=()=>res();
    el.onerror=()=>rej(new Error('Failed to load '+src));
    document.head.appendChild(el);
  });
}
function ensureReplay3D(){
  if(window.Replay3D) return Promise.resolve();
  if(!r3dLoading) r3dLoading=loadScriptOnce('three.min.js').then(()=>loadScriptOnce('replay3d.js'));
  return r3dLoading;
}
let r3dActivating=false;
function activateReplay3D(){
  const host=document.getElementById('r3dHost');
  if(!host) return;
  if(window.Replay3D && host.querySelector('#r3dStage')){
    Replay3D.setActive(true);
    Replay3D.resize();
    return;
  }
  if(r3dActivating) return;
  r3dActivating=true;
  host.innerHTML='<div class="r3d-loading"><div class="spinner"></div><span>'+tr('replay3dLoading')+'</span></div>';
  ensureReplay3D().then(()=>{
    r3dActivating=false;
    if(state.replayView!=='3d' || state.tab!=='replay') return;
    const h=document.getElementById('r3dHost');
    if(!h) return;
    if(h.querySelector('#r3dStage')){ Replay3D.setActive(true); Replay3D.resize(); return; }
    h.innerHTML='';
    Replay3D.mount(h);
    Replay3D.setLang(lang);
    if(!Replay3D.loaded || Replay3D.data.rows!==data.rows){
      const span=replaySpan();
      Replay3D.initRows(data.rows, data.gap, data.gearMap, { sessionStart: span?span.a:null });
    }
    Replay3D.setActive(true);
    Replay3D.resize();
  }).catch(err=>{
    r3dActivating=false;
    console.error(err);
    const h=document.getElementById('r3dHost');
    if(h) h.innerHTML='<div class="r3d-loading">'+tr('replay3dError')+'</div>';
  });
}

let replayLastTs=0;
function replayTick(ts){
  if(!replay.playing) return;
  const canvas=document.getElementById('replayCanvas');
  if(!canvas || canvas!==replay.canvas || !canvas.isConnected){ replay.playing=false; replayLastTs=0; return; }
  if(state.tab!=='replay'){ replay.playing=false; replayLastTs=0; updateReplayUI(); return; }
  if(!replayLastTs) replayLastTs=ts;
  const dt=(ts-replayLastTs)/1000; replayLastTs=ts;
  const sp=replaySpan(); if(!sp){ replay.playing=false; return; }
  const cache=replayTrace(sp);
  const stop=(cache.stops||[]).find(st=>replay.t>=st.t0 && replay.t<st.t1);
  replay.skipping=false;
  if(stop){
    // 长时间不行驶：最多播放 10 秒就跳过
    const dur=Math.max(1,stop.t1-stop.t0);
    const rate=Math.max(replay.speed, dur/10);
    if(rate>replay.speed*1.05) replay.skipping=true;
    replay.t=Math.min(stop.t1, replay.t+dt*rate);
  } else {
    replay.t+=dt*replay.speed;
  }
  if(replay.t>=sp.b){ replay.t=sp.b; replay.playing=false; }
  drawReplay(); updateReplayUI();
  if(replay.playing) replay.raf=requestAnimationFrame(replayTick);
  else replayLastTs=0;
}
function pauseReplay(){
  replay.playing=false;
  replay.skipping=false;
  replayLastTs=0;
  if(replay.raf) cancelAnimationFrame(replay.raf);
  replay.raf=null;
  updateReplayUI();
}
function updateReplayUI(){
  const btn=document.getElementById('replayPlay');
  const clock=document.getElementById('replayClock');
  const seek=document.getElementById('replaySeek');
  const stats=document.getElementById('replayStats');
  const sp=replaySpan();
  if(btn) btn.textContent=replay.playing?'⏸':'▶';
  const nowMs=performance.now();
  if(replay.playing && nowMs-(replay.lastUi||0)<90) return;
  replay.lastUi=nowMs;
  if(!sp){ if(clock) clock.textContent=''; if(stats) stats.textContent=tr('replayEmpty'); return; }
  if(clock) clock.textContent=`${replay.skipping?'⏩ ':''}${fmtClock(replay.t)} · ${fmtDur(Math.max(0,replay.t-sp.a))} / ${fmtDur(sp.b-sp.a)}`;
  if(seek) seek.value=String(Math.round(clamp((replay.t-sp.a)/Math.max(1,sp.b-sp.a),0,1)*1000));
  if(stats){
    stats.innerHTML=`<span>${tr('replayStats',{d:fmtVal(sp.distM/1000)+' km',m:fmtDur(sp.movingS),v:fmtVal(sp.maxSpeed)})}</span>
      <span>${tr('kRegen')}: ${fmtVal(sp.regKWh)} kWh</span>
      <span>${tr('kNetEnergy')}: ${fmtVal(sp.netKWh)} kWh</span>`;
  }
}

function replayTrace(sp){
  if(replayCache.key===sp.a) return replayCache;
  const rows=data.rows;
  const n=sp.i1-sp.i0+1;
  const stride=Math.max(1,Math.floor(n/700));
  const pts=[]; let gmax=0;
  for(let i=sp.i0;i<=sp.i1;i+=stride){
    const r=rows[i];
    const v=(r.speed===null||r.speed===undefined)?0:r.speed;
    pts.push([r.t,v]);
    if(r.latAcc!==null&&r.latAcc!==undefined) gmax=Math.max(gmax,Math.abs(r.latAcc));
    if(r.longAcc!==null&&r.longAcc!==undefined) gmax=Math.max(gmax,Math.abs(r.longAcc));
  }
  const isG=gmax<=2;
  // 按行驶距离记录真实曲率，用来画前方道路
  const path=[]; let d=0, sd=0, prev=null, pmax=0;
  for(let i=sp.i0;i<=sp.i1;i++){
    const r=rows[i];
    if(prev){
      const dt=r.t-prev.t;
      if(dt>0 && dt<=(data.gap||GAP)){
        const v0=prev.speed, v1=r.speed;
        const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
               :(v0!==null&&v0!==undefined)?v0
               :(v1!==null&&v1!==undefined)?v1:null;
        if(vv!==null && vv>=0){
          const dd=vv/3.6*dt;
          const gname=gearName(r.gear);
          d+=dd;
          sd+=(gname==='R'?-1:1)*dd;
          let slope=0;
          const a0=(prev.longAcc===null||prev.longAcc===undefined)?null:prev.longAcc;
          const a1=(r.longAcc===null||r.longAcc===undefined)?null:r.longAcc;
          const aRaw=(a0!==null&&a1!==null)?(a0+a1)/2:(a0!==null?a0:a1);
          const v0m=(prev.speed===null||prev.speed===undefined)?null:prev.speed;
          const v1m=(r.speed===null||r.speed===undefined)?null:r.speed;
          if(aRaw!==null && v0m!==null && v1m!==null){
            const acc=aRaw*(isG?9.81:1);
            const dvdt=((v1m-v0m)/3.6)/dt;
            slope=Math.asin(clamp((acc-dvdt)/9.81,-1,1));
          }
          const lat=(r.latAcc===null||r.latAcc===undefined)?null:r.latAcc;
          const steer=(r.steer===null||r.steer===undefined)?null:r.steer;
          const vMps=Math.max(1,vv/3.6);
          let k;
          if(steer!==null) k=clamp(-steer,-540,540)/540*(1/10.8);
          else if(lat!==null && vv>3) k=clamp(lat*(isG?9.81:1)/(vMps*vMps),-0.05,0.05);
          else k=0;
          path.push({t:r.t,d,sd,k,v:vv,g:gname,sl:slope,la:lat});
          if(r.power!==null && r.power!==undefined) pmax=Math.max(pmax,Math.abs(r.power));
        }
      }
    }
    prev=r;
  }
  const SW=8;
  const rawSl=path.map(e=>e.sl);
  for(let i=0;i<path.length;i++){
    let sum=0, cnt=0;
    for(let j=Math.max(0,i-SW);j<=Math.min(path.length-1,i+SW);j++){ sum+=rawSl[j]; cnt++; }
    path[i].grs=clamp(sum/cnt,-0.1,0.1);
  }
  const stops=[];
  let run=null;
  for(const e of path){
    if(e.v<1){
      if(!run) run={t0:e.t,d0:e.d,t1:e.t,d1:e.d,g:new Set()};
      else { run.t1=e.t; run.d1=e.d; }
      if(e.g) run.g.add(e.g);
    } else if(run){
      if(run.t1-run.t0>=4) stops.push(run);
      run=null;
    }
  }
  if(run && run.t1-run.t0>=4) stops.push(run);
  // 走走停停的拥堵：连续至少 3 次短停，期间速度一直不超过 30
  for(const st of stops) st.jam=false;
  for(let i=0;i<stops.length;){
    let j=i;
    while(j+1<stops.length){
      const a=stops[j], b=stops[j+1];
      if(a.g.has('R')||a.g.has('P')||b.g.has('R')||b.g.has('P')) break;
      let vmax=0;
      for(const e of path){ if(e.t>=a.t1 && e.t<=b.t0) vmax=Math.max(vmax,e.v); }
      if(b.t0-a.t1<=60 && b.d0-a.d1<=150 && b.d0-a.d1>=6 && vmax>=8 && vmax<=30) j++; else break;
    }
    if(j-i>=2) for(let k=i;k<=j;k++) stops[k].jam=true;
    i=Math.max(j,i+1);
  }
  // 换道：高速时短暂的横向 G 脉冲，方向看方向盘
  const lcs=[];
  {
    const gth=isG?0.10:1.0;
    let run=null;
    const close=()=>{
      if(run && run.t1-run.t0>=0.8 && run.t1-run.t0<=5){
        const tm=(run.t0+run.t1)/2, kMean=run.kSum/run.n;
        const dir=kMean>0.0004?-1:(kMean<-0.0004?1:0);   // 右转 → 去右车道
        if(dir) lcs.push({tm,dir});
      }
      run=null;
    };
    for(const e of path){
      if(e.v<45 || e.la===null || e.la===undefined){ close(); continue; }
      if(Math.abs(e.la)>=gth){
        if(run && e.t-run.t1<=2){ run.t1=e.t; run.kSum+=e.k; run.n++; }
        else { close(); run={t0:e.t,t1:e.t,kSum:e.k,n:1}; }
      } else if(run && e.t-run.t1>1.2) close();
    }
    close();
  }
  const hw=[];
  for(let i=1;i<path.length;i++){
    const v0=path[i-1].v, v1=path[i].v;
    if(v0<70 && v1>=70){
      let low=false;
      for(let j=i-1;j>=0 && path[j].t>path[i].t-30;j--){ if(path[j].v<50){ low=true; break; } }
      if(low) hw.push({type:'enter',d:path[i].d,t:path[i].t,side:-1});
    }
    if(v0>=70 && v1<60){
      let side=0;
      for(let j=i;j<path.length && path[j].t<path[i].t+30;j++){
        if(path[j].k>0.0015){ side=1; break; }
        if(path[j].k<-0.0015){ side=-1; break; }
      }
      hw.push({type:'exit',d:path[i].d,t:path[i].t,side:side||1});
    }
  }
  replayCache={key:sp.a,pts,vmax:Math.max(80,sp.maxSpeed),gmax,path,stops,pmax:Math.max(20,pmax),hw,lcs};
  return replayCache;
}

function distAtTime(path,t){
  if(!path.length) return 0;
  if(t<=path[0].t) return 0;
  if(t>=path[path.length-1].t) return path[path.length-1].d;
  let lo=0, hi=path.length-1;
  while(lo<hi){ const mid=(lo+hi)>>1; if(path[mid].t<t) lo=mid+1; else hi=mid; }
  const b=path[lo], a=path[lo-1]||b;
  const f=b.t===a.t?1:clamp((t-a.t)/(b.t-a.t),0,1);
  return a.d+(b.d-a.d)*f;
}

function gearName(v){
  if(v===null||v===undefined) return '';
  return data.gearMap.get(Math.round(v))||'';
}

function gradeAtDist(path,target){
  if(!path.length) return 0;
  if(target<=path[0].d) return path[0].grs||0;
  if(target>=path[path.length-1].d) return path[path.length-1].grs||0;
  let lo=0, hi=path.length-1;
  while(lo<hi){ const mid=(lo+hi)>>1; if(path[mid].d<target) lo=mid+1; else hi=mid; }
  const b=path[lo], a=path[lo-1]||b;
  const f=b.d===a.d?1:clamp((target-a.d)/(b.d-a.d),0,1);
  return (a.grs||0)+((b.grs||0)-(a.grs||0))*f;
}

function scrollAtTime(path,t){
  if(!path.length) return 0;
  if(t<=path[0].t) return 0;
  if(t>=path[path.length-1].t) return path[path.length-1].sd;
  let lo=0, hi=path.length-1;
  while(lo<hi){ const mid=(lo+hi)>>1; if(path[mid].t<t) lo=mid+1; else hi=mid; }
  const b=path[lo], a=path[lo-1]||b;
  const f=b.t===a.t?1:clamp((t-a.t)/(b.t-a.t),0,1);
  return a.sd+(b.sd-a.sd)*f;
}

function lerpVal(a,b,f){
  if(a===null||a===undefined) return b;
  if(b===null||b===undefined) return a;
  return a+(b-a)*f;
}

/* 1 Hz 数据在秒与秒之间线性插值，画面才不会一跳一跳 */
function sampleRow(t){
  const rows=data.rows;
  if(!rows.length) return null;
  let i=lowerBound(rows,t);
  if(i>=rows.length) i=rows.length-1;
  if(i>0 && Math.abs(rows[i-1].t-t)<=Math.abs(rows[i].t-t)) i--;
  const a=rows[i], b=rows[Math.min(i+1,rows.length-1)];
  const span=Math.max(1e-9,b.t-a.t);
  const f=clamp((t-a.t)/span,0,1);
  const o={t};
  for(const k of ['speed','steer','accPedal','brake','latAcc','longAcc','power','rpm','torque','soc','volt']) o[k]=lerpVal(a[k],b[k],f);
  o.gear=f<0.5?a.gear:b.gear;
  return o;
}

function curvAtDist(path,target,tRef){
  if(!path.length) return 0;
  if(target<=path[0].d) return path[0].k;
  if(target>=path[path.length-1].d) return path[path.length-1].k;
  let lo=0, hi=path.length-1;
  while(lo<hi){ const mid=(lo+hi)>>1; if(path[mid].d<target) lo=mid+1; else hi=mid; }
  const WIN=1.2;
  let sum=0, cnt=0, nearSum=0, nearCnt=0, best=1e9, bestK=path[lo].k;
  const take=i=>{
    const p=path[i];
    if(tRef===null || tRef===undefined){ sum+=p.k; cnt++; return; }
    const dt=Math.abs(p.t-tRef);
    if(dt<best){ best=dt; bestK=p.k; }
    if(dt<=1.5){ nearSum+=p.k; nearCnt++; }
  };
  for(let i=lo;i<path.length && path[i].d<=target+WIN;i++) take(i);
  for(let i=lo-1;i>=0 && path[i].d>=target-WIN;i--) take(i);
  if(tRef!==null && tRef!==undefined) return nearCnt?nearSum/nearCnt:bestK;
  return cnt?sum/cnt:path[lo].k;
}

function drawWheel(ctx,cx,cy,R,deg){
  const rot=clamp(deg,-540,540)*Math.PI/180;
  const rim=Math.max(6,R*0.16);
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(rot);

  ctx.beginPath(); ctx.arc(0,0,R+1,0,Math.PI*2);
  ctx.lineWidth=rim+4; ctx.strokeStyle='rgba(0,0,0,.5)'; ctx.stroke();

  const rg=ctx.createLinearGradient(0,-R,0,R);
  rg.addColorStop(0,'#43567e'); rg.addColorStop(.45,'#22304f'); rg.addColorStop(1,'#0e1628');
  ctx.beginPath(); ctx.arc(0,0,R,0,Math.PI*2);
  ctx.lineWidth=rim; ctx.strokeStyle=rg; ctx.stroke();

  ctx.beginPath(); ctx.arc(0,0,R-rim*0.34,Math.PI*1.05,Math.PI*1.95);
  ctx.lineWidth=rim*0.22; ctx.strokeStyle='rgba(150,180,230,.35)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0,0,R+rim*0.34,Math.PI*0.08,Math.PI*0.92);
  ctx.lineWidth=rim*0.18; ctx.strokeStyle='rgba(0,0,0,.4)'; ctx.stroke();

  ctx.beginPath(); ctx.arc(0,0,R,-Math.PI/2-0.07,-Math.PI/2+0.07);
  ctx.lineWidth=rim*0.5; ctx.strokeStyle='#5ea8ff'; ctx.stroke();

  const spoke=ang=>{
    ctx.save(); ctx.rotate(ang);
    const len=R*0.9, w0=R*0.105, w1=R*0.058;
    ctx.beginPath();
    ctx.moveTo(-w0,R*0.14); ctx.lineTo(w0,R*0.14); ctx.lineTo(w1,len); ctx.lineTo(-w1,len);
    ctx.closePath();
    const g=ctx.createLinearGradient(0,0,0,len);
    g.addColorStop(0,'#2e4064'); g.addColorStop(1,'#151f36');
    ctx.fillStyle=g; ctx.fill();
    ctx.strokeStyle='rgba(120,150,200,.18)'; ctx.lineWidth=1; ctx.stroke();
    ctx.restore();
  };
  spoke(0);
  spoke(Math.PI/2);
  spoke(-Math.PI/2);

  const hg=ctx.createRadialGradient(-R*0.05,-R*0.05,R*0.02,0,0,R*0.24);
  hg.addColorStop(0,'#3a4f78'); hg.addColorStop(1,'#0f182b');
  ctx.beginPath(); ctx.arc(0,0,R*0.21,0,Math.PI*2);
  ctx.fillStyle=hg; ctx.fill();
  ctx.strokeStyle='rgba(140,170,220,.28)'; ctx.lineWidth=1; ctx.stroke();
  ctx.beginPath(); ctx.arc(0,0,R*0.065,0,Math.PI*2);
  ctx.fillStyle='#5ea8ff'; ctx.fill();

  ctx.restore();
}

function roundRectPath(ctx,x,y,w,h,r){
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(x,y,w,h,r);
  else ctx.rect(x,y,w,h);
}

function drawPedalRow(ctx,x,y,w,label,v,color){
  ctx.font=CHART_FONT; ctx.textBaseline='middle';
  ctx.textAlign='left'; ctx.fillStyle='#8b9bc4';
  ctx.fillText(label,x,y);
  ctx.textAlign='right'; ctx.fillStyle='#6f7fa8';
  ctx.fillText(Math.round(v)+'%',x+64,y);
  const bx=x+72, bw=Math.max(24,w-72);
  ctx.fillStyle='rgba(255,255,255,.07)';
  roundRectPath(ctx,bx,y-3.5,bw,7,3.5); ctx.fill();
  if(v>0){
    ctx.fillStyle=color;
    roundRectPath(ctx,bx,y-3.5,Math.max(2,bw*v/100),7,3.5); ctx.fill();
  }
}

function drawPowerRow(ctx,x,y,w,kw,label,pmax){
  ctx.font=CHART_FONT; ctx.textBaseline='middle';
  ctx.textAlign='left'; ctx.fillStyle='#8b9bc4';
  ctx.fillText(label,x,y-13);
  const bx=x+72, bw=Math.max(24,w-72), mid=bx+bw/2;
  const val=(kw===null||kw===undefined)?0:kw;
  ctx.textAlign='right';
  ctx.fillStyle=val<0?'#3ddc84':(val>0?'#f9844a':'#6f7fa8');
  ctx.fillText((val>0?'+':'')+fmtVal(val)+' kW',x+w,y-13);
  ctx.fillStyle='rgba(255,255,255,.07)';
  roundRectPath(ctx,bx,y-4,bw,8,4); ctx.fill();
  const frac=clamp(Math.abs(val)/pmax,0,1);
  if(val<0){
    ctx.fillStyle='#3ddc84';
    roundRectPath(ctx,mid-bw/2*frac,y-4,Math.max(1,bw/2*frac),8,4); ctx.fill();
  } else if(val>0){
    ctx.fillStyle='#f9844a';
    roundRectPath(ctx,mid,y-4,Math.max(1,bw/2*frac),8,4); ctx.fill();
  }
  ctx.strokeStyle='rgba(255,255,255,.22)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(mid,y-7); ctx.lineTo(mid,y+7); ctx.stroke();
}

function drawG(ctx,cx,cy,R,lat,lon,unit,lim){
  ctx.strokeStyle='rgba(255,255,255,.10)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.arc(cx,cy,R,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx,cy,R*0.5,0,Math.PI*2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx-R,cy); ctx.lineTo(cx+R,cy);
  ctx.moveTo(cx,cy-R); ctx.lineTo(cx,cy+R); ctx.stroke();

  const trail=replay.gTrail||[];
  for(let i=0;i<trail.length;i++){
    const al=(i+1)/trail.length*0.5;
    ctx.beginPath();
    ctx.arc(cx+clamp(trail[i][0]/lim,-1,1)*R, cy+clamp(-trail[i][1]/lim,-1,1)*R, 2, 0, Math.PI*2);
    ctx.fillStyle=`rgba(249,199,79,${al})`; ctx.fill();
  }

  const px=cx+clamp(lat/lim,-1,1)*R, py=cy+clamp(-lon/lim,-1,1)*R;
  ctx.beginPath(); ctx.arc(px,py,5,0,Math.PI*2);
  ctx.fillStyle='#f9c74f'; ctx.fill();
  ctx.lineWidth=1.5; ctx.strokeStyle='#0b1020'; ctx.stroke();

  ctx.font=CHART_FONT; ctx.textAlign='center'; ctx.textBaseline='top';
  ctx.fillStyle='#8b9bc4'; ctx.fillText(unit,cx,cy+R+5);
  ctx.fillStyle='#e8eefc';
  ctx.fillText(fmtVal(Math.hypot(lat,lon))+' '+unit,cx,cy-R-16);
}

function relevantStop(stops,dNow,tNow){
  stops=stops.filter(st=>!(st.g && (st.g.has('R')||st.g.has('P'))));
  let best=null;
  for(const st of stops){
    if(tNow>=st.t0 && tNow<=st.t1){ if(!best||st.t0<best.t0) best=st; }
  }
  if(best) return best;
  for(const st of stops){
    if(tNow>st.t1 && tNow<=st.t1+8){ if(!best||st.t0<best.t0) best=st; }
  }
  if(best) return best;
  for(const st of stops){
    if(st.d0>=dNow-2 && st.d0-dNow<110){ if(!best||st.d0<best.d0) best=st; }
  }
  return best;
}

function drawRoadLight(ctx,px,groundY,scale,green){
  const poleH=2.0*scale, boxW=Math.max(5,0.36*scale), boxH=boxW*2.6;
  const topY=groundY-poleH-boxH;
  if(boxH<4 || topY>groundY-2 || px<0 || px>1e5) return;
  ctx.fillStyle='rgba(150,170,205,.6)';
  ctx.fillRect(px-Math.max(1,scale*0.035),groundY-poleH,Math.max(2,scale*0.07),poleH);
  ctx.fillStyle='rgba(10,15,26,.96)';
  roundRectPath(ctx,px-boxW/2,topY,boxW,boxH,boxW*0.2); ctx.fill();
  ctx.strokeStyle='rgba(150,170,205,.35)'; ctx.lineWidth=1; ctx.stroke();
  const r=boxW*0.3;
  const lamps=[['red','#ff3b3b'],['amber','#ffb020'],['green','#3ddc84']];
  lamps.forEach(([k,col],i)=>{
    const cy=topY+boxH*(i+0.5)/3;
    const on=(k==='green'&&green)||(k==='red'&&!green);
    if(on){
      const gl=ctx.createRadialGradient(px,cy,0.5,px,cy,r*3);
      gl.addColorStop(0,col); gl.addColorStop(.4,rgba(col,.5)); gl.addColorStop(1,rgba(col,0));
      ctx.beginPath(); ctx.arc(px,cy,r*2.8,0,Math.PI*2); ctx.fillStyle=gl; ctx.fill();
      ctx.beginPath(); ctx.arc(px,cy,r,0,Math.PI*2); ctx.fillStyle=col; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(px,cy,r,0,Math.PI*2);
      ctx.fillStyle='rgba(255,255,255,.05)'; ctx.fill();
    }
  });
}

function drawGate(ctx,xl,xr,groundY,scale,kind){
  const h=3.4*scale;
  const postW=Math.max(2,0.16*scale);
  const bh=Math.max(3,0.4*scale);
  if(xr-xl<4 || h<6) return;
  ctx.fillStyle=kind==='start'?'rgba(61,220,132,.85)':'rgba(160,180,215,.8)';
  ctx.fillRect(xl-postW/2,groundY-h,postW,h);
  ctx.fillRect(xr-postW/2,groundY-h,postW,h);
  if(kind==='start'){
    ctx.fillStyle='rgba(61,220,132,.9)';
    ctx.fillRect(xl,groundY-h-bh,xr-xl,bh);
    ctx.fillStyle='rgba(8,15,25,.85)';
    ctx.fillRect(xl,groundY-h-bh*0.28,xr-xl,bh*0.28);
  } else {
    const n=14, w=(xr-xl)/n;
    for(let i=0;i<n;i++){
      ctx.fillStyle=i%2?'#e8eefc':'#111a2c';
      ctx.fillRect(xl+i*w,groundY-h-bh,w,bh);
    }
  }
}

function drawCockpit(ctx,W,H,r,cache){
  const speed=(r.speed===null||r.speed===undefined)?0:r.speed;
  const steer=(r.steer===null||r.steer===undefined)?0:r.steer;
  const lat=(r.latAcc===null||r.latAcc===undefined)?0:r.latAcc;
  const lon=(r.longAcc===null||r.longAcc===undefined)?0:r.longAcc;
  const pedalRaw=(r.accPedal===null||r.accPedal===undefined)?0:r.accPedal;
  const brakeRaw=(r.brake===null||r.brake===undefined)?0:r.brake;
  const pedal=clamp(pedalRaw<=1?pedalRaw*100:pedalRaw,0,100);
  const brake=clamp(brakeRaw<=1?brakeRaw*100:brakeRaw,0,100);
  const power=(r.power===null||r.power===undefined)?null:r.power;
  const rpm=(r.rpm===null||r.rpm===undefined)?null:r.rpm;
  const torque=(r.torque===null||r.torque===undefined)?null:r.torque;
  const soc=(r.soc===null||r.soc===undefined)?null:r.soc;
  const volt=(r.volt===null||r.volt===undefined)?null:r.volt;
  const gname=gearName(r.gear);
  const isG=cache.gmax<=2;
  const gUnit=isG?'g':'m/s²';

  const path=cache.path||[];
  const dNow=distAtTime(path,replay.t);
  const gradeNow=gradeAtDist(path,dNow);
  const baseHorizon=H*0.36;
  // 上坡时视线抬高 → 地平线在画面中下移；下坡相反
  const pitchShift=clamp(gradeNow,-0.12,0.12)*H*1.9;
  replay.pitch=pitchShift;
  const horizon=baseHorizon+pitchShift;
  const camH=1.25, zNear=3.5;
  const laneHalf=1.75, laneShift=0;      // 车道 3.5 m, 车宽 2 m
  const f=(H-baseHorizon)*zNear/camH;
  const cx=W/2;

  let grad=ctx.createLinearGradient(0,0,0,horizon);
  grad.addColorStop(0,'#060a16'); grad.addColorStop(.65,'#0c1630'); grad.addColorStop(1,'#1b2f55');
  ctx.fillStyle=grad; ctx.fillRect(0,0,W,horizon);

  // 远山剪影：作为地平线上下移动的参照物
  ctx.beginPath();
  ctx.moveTo(0,horizon);
  for(let x=0;x<=W;x+=6){
    const hh=H*0.035*(0.55+0.45*Math.sin(x*0.0075+1.2))
            +H*0.020*(0.50+0.50*Math.sin(x*0.019+0.3));
    ctx.lineTo(x,horizon-hh);
  }
  ctx.lineTo(W,horizon); ctx.closePath();
  ctx.fillStyle='rgba(8,14,26,.62)'; ctx.fill();
  ctx.strokeStyle='rgba(150,180,230,.28)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(0,horizon); ctx.lineTo(W,horizon); ctx.stroke();

  grad=ctx.createLinearGradient(0,horizon,0,H);
  grad.addColorStop(0,'#0b1322'); grad.addColorStop(1,'#05080f');
  ctx.fillStyle=grad; ctx.fillRect(0,horizon,W,H-horizon);

  grad=ctx.createLinearGradient(0,horizon-26,0,horizon+16);
  grad.addColorStop(0,'rgba(94,168,255,0)'); grad.addColorStop(.6,'rgba(94,168,255,.14)'); grad.addColorStop(1,'rgba(94,168,255,0)');
  ctx.fillStyle=grad; ctx.fillRect(0,horizon-26,W,42);

  const scrollD=scrollAtTime(path,replay.t);
  replay.roadDist=dNow;
  replay.signedDist=scrollD;
  replay.curv=curvAtDist(path,dNow,replay.t);

  // 车身侧倾：G 越大，地平线倾斜越明显
  const roll=clamp(lat/(isG?0.35:3.5),-1,1)*0.045;
  ctx.save();
  ctx.translate(cx,horizon);
  ctx.rotate(roll);
  ctx.translate(-cx,-horizon);

  const segs=[];
  let z=1.6, x=0, theta=0, elev=0;
  while(z<170){
    const dz=Math.max(0.4,z*0.06);
    theta+=curvAtDist(path,dNow+z,replay.t+z/Math.max(2,(speed||0)/3.6))*dz;
    x+=Math.sin(theta)*dz;
    elev+=gradeAtDist(path,dNow+z)*1.6*dz;
    const scale=f/z;
    segs.push({z,x,theta,elev,scale,y:horizon+(camH-elev)*scale});
    z+=dz;
  }
  const roadC=s=>s.x-laneShift;

  // 车道位置：0=右车道，1=左车道，换道时平滑过渡
  let lanePos=0;
  for(const lc of (cache.lcs||[])){
    if(replay.t>=lc.tm+1.2){ lanePos+=lc.dir; continue; }
    if(replay.t>lc.tm-1.2){ const u=clamp((replay.t-(lc.tm-1.2))/2.4,0,1); lanePos+=lc.dir*u*u*(3-2*u); }
    break;
  }
  lanePos=clamp(lanePos,0,1);
  replay.lanePos=lanePos;

  // 双车道：高速时画成两条车道，匝道/低速时单车道
  let entryAhead=0, entryBehind=0, exitBehind=0;
  for(const ev of (cache.hw||[])){
    const ze=ev.d-scrollD;
    if(ev.type==='enter'){
      if(ze>0) entryAhead=Math.max(entryAhead,clamp(1-ze/60,0,1));
      else entryBehind=Math.max(entryBehind,clamp(1+ze/25,0,1));
    } else if(ze<0) exitBehind=Math.max(exitBehind,clamp(1+ze/25,0,1));
  }
  const laneA=clamp((speed-52)/18,0,1)*(1-entryAhead)*(1-entryBehind)*(1-exitBehind);
  replay.laneA=laneA;
  const laneOff=(0.5-lanePos)*3.5;         // 中心线相对我们的偏移（右正）
  // 我们始终在自己车道中央：另一条车道从旁边展开，而不是让车骑在线上
  const edgeL=s=>Math.min(-laneHalf, -laneOff-3.5*laneA);
  const edgeR=s=>Math.max(laneHalf, -laneOff+3.5*laneA);
  const centerAt=s=>-laneOff;

  // 中间虚线（双车道分隔线）
  if(laneA>0.03){
    for(let i=0;i<segs.length-1;i++){
      const a=segs[i], b=segs[i+1];
      const za=a.z+scrollD, zb=b.z+scrollD;
      if(Math.floor(za/6)===Math.floor(zb/6) || Math.floor(za/6)%2) continue;
      const wa=Math.max(0.6,0.09*a.scale), wb=Math.max(0.6,0.09*b.scale);
      const xa=cx+(roadC(a)+centerAt(a))*a.scale, xb=cx+(roadC(b)+centerAt(b))*b.scale;
      ctx.beginPath();
      ctx.moveTo(xa-wa,a.y); ctx.lineTo(xa+wa,a.y); ctx.lineTo(xb+wb,b.y); ctx.lineTo(xb-wb,b.y);
      ctx.closePath(); ctx.fillStyle='rgba(225,235,255,.5)'; ctx.fill();
    }
  }

  for(let i=0;i<segs.length-1;i++){
    const a=segs[i], b=segs[i+1];
    const za=a.z+scrollD, zb=b.z+scrollD;
    const fade=1-clamp(a.z/70,0,1);
    if(fade<=0.05) continue;
    if(Math.floor(za/8)!==Math.floor(zb/8)){
      ctx.beginPath();
      ctx.moveTo(cx+(roadC(a)+edgeL(a))*a.scale,a.y);
      ctx.lineTo(cx+(roadC(a)+edgeR(a))*a.scale,a.y);
      ctx.strokeStyle=`rgba(255,255,255,${0.05*fade})`; ctx.lineWidth=1; ctx.stroke();
    }
    if(a.z<45 && Math.floor(za/20)!==Math.floor(zb/20)){
      for(const side of [-1,1]){
        const px=cx+(roadC(a)+(side<0?edgeL(a):edgeR(a))+side*0.7)*a.scale;
        const ph=0.85*a.scale;
        ctx.fillStyle=`rgba(170,195,235,${0.45*fade})`;
        ctx.fillRect(px-1,a.y-ph,2,ph);
      }
    }
    if(a.z<34){
      const on=Math.floor(za/2.2)%2===0;
      const cw=Math.max(0.6,0.22*a.scale);
      const col=on?`rgba(230,57,70,${0.6*fade})`:`rgba(232,238,252,${0.5*fade})`;
      ctx.fillStyle=col;
      for(const side of [-1,1]){
        const px=cx+(roadC(a)+(side<0?edgeL(a):edgeR(a)))*a.scale;
        ctx.fillRect(px-cw/2, a.y-1.5, cw, 3);
      }
    }
  }

  for(const side of [-1,1]){
    for(const [z0,z1,lw,col] of [
      [0,45,7,'rgba(94,168,255,.10)'],
      [0,45,2,'rgba(230,240,255,.72)'],
      [45,90,2,'rgba(230,240,255,.4)'],
      [90,140,1.5,'rgba(230,240,255,.16)']
    ]){
      ctx.beginPath();
      let started=false;
      for(const s of segs){
        if(s.z<z0 || s.z>z1) continue;
        const px=cx+(roadC(s)+(side<0?edgeL(s):edgeR(s)))*s.scale;
        if(!started){ ctx.moveTo(px,s.y); started=true; } else ctx.lineTo(px,s.y);
      }
      if(started){ ctx.strokeStyle=col; ctx.lineWidth=lw; ctx.stroke(); }
    }
  }

  const drawRamp=ev=>{
    const ze=ev.d-scrollD;
    if(ze<-60 || ze>140) return;
    const enter=ev.type==='enter';
    // 主路始终画在我们旁边：驶入时在左，驶出时在转弯的另一侧
    const mside=enter?-1:-(ev.side||1);
    let vis=clamp(1-(Math.abs(ze)-60)/80,0,1);
    if(enter) vis*=1-entryBehind;
    if(vis<=0.02) return;
    const near=[], mid=[], far=[];
    for(const s of segs){
      const dzs=enter?ze-s.z:s.z-ze;      // 距离汇入/驶出点的远近
      if(!enter && dzs<0) continue;
      const off=clamp(dzs*0.22,0,enter?6.5:6.0);
      const xe=cx+(roadC(s)+mside*laneHalf)*s.scale;
      near.push({x:xe+mside*off*s.scale, y:s.y, xm:xe, off});
      mid.push({x:xe+mside*(off+3.5)*s.scale, y:s.y});
      far.push({x:xe+mside*(off+7.0)*s.scale, y:s.y});
    }
    if(near.length<2) return;
    const poly=pts=>{ ctx.beginPath(); pts.forEach((p,i)=> i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)); };
    ctx.save();
    ctx.globalAlpha=vis;
    // 主路路面：和我们脚下同一条路，只是从旁边并进来 / 分出去
    ctx.beginPath();
    near.forEach((p,i)=> i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
    for(let i=far.length-1;i>=0;i--) ctx.lineTo(far[i].x,far[i].y);
    ctx.closePath(); ctx.fillStyle=grad; ctx.fill();
    // 外侧边线与车道分隔线
    poly(far); ctx.strokeStyle='rgba(230,240,255,.34)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.setLineDash([6,7]);
    poly(mid); ctx.strokeStyle='rgba(230,240,255,.36)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.setLineDash([]);
    // 导流线（三角区斜纹）
    for(let i=2;i<near.length;i+=4){
      const p=near[i];
      if(p.off<0.4) continue;
      ctx.beginPath(); ctx.moveTo(p.xm,p.y); ctx.lineTo(p.x,p.y);
      ctx.strokeStyle='rgba(235,242,255,.20)'; ctx.lineWidth=1; ctx.stroke();
    }
    // 靠近我们的那条边线
    const nl=near.filter(p=>p.off>0.12);
    if(nl.length>=2){
      poly(nl); ctx.strokeStyle='rgba(94,168,255,.10)'; ctx.lineWidth=7; ctx.stroke();
      poly(nl); ctx.strokeStyle='rgba(235,242,255,.62)'; ctx.lineWidth=2; ctx.stroke();
    }
    ctx.restore();
  };

  const segAt=zz=>{
    for(let i=0;i<segs.length-1;i++){
      if(segs[i+1].z>=zz){
        const a=segs[i], b=segs[i+1];
        const f=clamp((zz-a.z)/Math.max(1e-9,b.z-a.z),0,1);
        return {x:a.x+(b.x-a.x)*f, scale:a.scale+(b.scale-a.scale)*f, y:a.y+(b.y-a.y)*f};
      }
    }
    return segs[segs.length-1];
  };

  // 高速并入 / 驶出
  for(const ev of (cache.hw||[])) drawRamp(ev);

  // 起点/终点门
  const dEnd=path.length?path[path.length-1].d:0;
  const gStart=15-scrollD;
  if(scrollD<15 && gStart>3){
    const g=segAt(gStart);
    drawGate(ctx,cx+(g.x-laneShift-laneHalf-0.5)*g.scale,cx+(g.x-laneShift+laneHalf+0.5)*g.scale,g.y,g.scale,'start');
  }
  const gEnd=dEnd-scrollD;
  if(gEnd>3 && gEnd<140){
    const g=segAt(gEnd);
    drawGate(ctx,cx+(g.x-laneShift-laneHalf-0.5)*g.scale,cx+(g.x-laneShift+laneHalf+0.5)*g.scale,g.y,g.scale,'finish');
  }

  // 堵车时画前方车流，代替红绿灯
  const drawJam=()=>{
    const stopped=speed<3;
    const zs=[8,12,17,23,31,42,56,74,96];
    for(let n=0;n<zs.length;n++){
      const zz=zs[n];
      const g=segAt(zz);
      const sc=g.scale;
      if(!sc) continue;
      const off=((n%3)-1)*0.32;
      const px=cx+(g.x-laneShift+off)*sc;
      const fade=clamp(1-zz/110,0,1);
      if(fade<=0.03) continue;
      const w=1.85*sc, h=1.45*sc;
      ctx.beginPath();
      ctx.moveTo(px-w*0.46, g.y);
      ctx.lineTo(px+w*0.46, g.y);
      ctx.lineTo(px+w*0.42, g.y-h*0.42);
      ctx.lineTo(px+w*0.30, g.y-h*0.95);
      ctx.lineTo(px-w*0.30, g.y-h*0.95);
      ctx.lineTo(px-w*0.42, g.y-h*0.42);
      ctx.closePath();
      ctx.fillStyle=`rgba(13,20,36,${0.62*fade})`; ctx.fill();
      ctx.strokeStyle=`rgba(190,210,240,${0.26*fade})`; ctx.lineWidth=Math.max(1,0.03*sc); ctx.stroke();
      const lamp=stopped?0.95:0.55;
      const lw=w*0.20, lh=Math.max(1.5,h*0.09), ly=g.y-h*0.55;
      if(stopped){
        ctx.save();
        ctx.shadowColor='rgba(255,60,60,.85)'; ctx.shadowBlur=Math.max(4,0.10*sc);
        ctx.fillStyle=`rgba(255,70,70,${lamp*fade})`;
        ctx.fillRect(px-w*0.36-lw/2, ly, lw, lh);
        ctx.fillRect(px+w*0.36-lw/2, ly, lw, lh);
        ctx.restore();
      } else {
        ctx.fillStyle=`rgba(255,90,80,${lamp*fade})`;
        ctx.fillRect(px-w*0.36-lw/2, ly, lw, lh);
        ctx.fillRect(px+w*0.36-lw/2, ly, lw, lh);
      }
    }
  };

  // 路口的红绿灯：停在灯前时红灯，踩油门起步时变绿
  const stop=(gname==='R'||gname==='P')?null:relevantStop(cache.stops||[],dNow,replay.t);
  if(stop && stop.jam){
    replay.light='off';
    drawJam();
  } else if(stop){
    const zl=stop.d0+14-scrollD;
    if(zl>4 && zl<120){
      const segL=segAt(zl);
      const px=cx+(segL.x-laneShift+laneHalf+0.9)*segL.scale;
      const green=(speed<1) ? pedal>3 : (replay.t>stop.t0 && replay.t<=stop.t1+8);
      replay.light=green?'green':(speed<1?'red':'off');
      drawRoadLight(ctx,px,segL.y,segL.scale,green);
    } else replay.light='off';
  } else replay.light='off';
  ctx.restore();

  // 地平线雾化：让远处路面融进背景，消除闪烁
  const haze=ctx.createLinearGradient(0,horizon-6,0,horizon+80);
  haze.addColorStop(0,'rgba(11,19,34,.55)');
  haze.addColorStop(1,'rgba(11,19,34,0)');
  ctx.fillStyle=haze; ctx.fillRect(0,horizon-6,W,70);

  // 动感模糊：向灭点方向叠加一层轻微缩放残影
  if(speed>4){
    ctx.save();
    ctx.beginPath(); ctx.rect(0,0,W,horizon+(H-horizon)*0.7); ctx.clip();
    ctx.globalAlpha=clamp(0.10+speed/900,0.10,0.26);
    ctx.translate(cx,horizon);
    ctx.scale(0.986,0.986);
    ctx.translate(-cx,-horizon);
    ctx.drawImage(ctx.canvas,0,0,ctx.canvas.width,ctx.canvas.height,0,0,W,H);
    ctx.restore();
  }

  // 暗角
  const vg=ctx.createRadialGradient(W/2,H*0.42,Math.min(W,H)*0.3,W/2,H*0.42,Math.max(W,H)*0.72);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.42)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);

  // 仪表台
  const dashTop=H-128;
  ctx.beginPath();
  ctx.moveTo(0,H); ctx.lineTo(0,dashTop+18);
  ctx.quadraticCurveTo(W*0.5,dashTop-30,W,dashTop+18);
  ctx.lineTo(W,H); ctx.closePath();
  grad=ctx.createLinearGradient(0,dashTop,0,H);
  grad.addColorStop(0,'rgba(19,28,48,.97)'); grad.addColorStop(1,'#080c16');
  ctx.fillStyle=grad; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0,dashTop+18);
  ctx.quadraticCurveTo(W*0.5,dashTop-30,W,dashTop+18);
  ctx.strokeStyle='rgba(120,150,200,.16)'; ctx.lineWidth=1; ctx.stroke();

  // 车速（正上方）：R 挡显示为负
  const signedSpeed=gname==='R'?-speed:speed;
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle='#e8eefc'; ctx.font='700 44px -apple-system,BlinkMacSystemFont,sans-serif';
  ctx.fillText(String(Math.round(signedSpeed)),W/2,34);
  ctx.font=CHART_FONT; ctx.fillStyle='#8b9bc4';
  ctx.fillText('km/h',W/2,62);

  // 右上角：电量与电压
  const bw=32, bh=13, bx=W-24-bw, by=22;
  ctx.strokeStyle=rgba('#9fb2dc',.6); ctx.lineWidth=1.2;
  roundRectPath(ctx,bx,by,bw,bh,3); ctx.stroke();
  ctx.fillStyle=rgba('#9fb2dc',.6);
  ctx.fillRect(bx+bw+2,by+bh*0.3,3,bh*0.4);
  const socPct=clamp(soc===null?0:soc,0,100);
  ctx.fillStyle=socPct>20?'#3ddc84':'#ff5b5b';
  if(socPct>0){
    roundRectPath(ctx,bx+2,by+2,Math.max(1,(bw-4)*socPct/100),bh-4,1.5); ctx.fill();
  }
  ctx.textAlign='right'; ctx.textBaseline='middle';
  ctx.font='700 20px -apple-system,BlinkMacSystemFont,sans-serif'; ctx.fillStyle='#e8eefc';
  ctx.fillText(soc===null?'—':Math.round(soc)+'%',bx-8,by+bh/2+1);
  ctx.font='11px -apple-system,sans-serif'; ctx.fillStyle='#8b9bc4';
  ctx.fillText(volt===null?'— V':Math.round(volt)+' V',W-24,by+bh+14);

  // 右侧中间：挡位选择
  const gears=['P','R','N','D'];
  const gcol=g=>g==='R'?'#ff5b5b':g==='P'?'#9fb2dc':g==='N'?'#ffb020':'#5ea8ff';
  let gx=W-24;
  const gy=H*0.44;
  ctx.textBaseline='middle'; ctx.textAlign='center';
  for(let i=gears.length-1;i>=0;i--){
    const g=gears[i], on=g===gname;
    const fs=on?30:15;
    ctx.font=(on?'700 ':'500 ')+fs+'px -apple-system,BlinkMacSystemFont,sans-serif';
    ctx.fillStyle=on?gcol(g):'rgba(160,180,215,.28)';
    ctx.fillText(g,gx-fs*0.4,gy);
    gx-=fs*0.9+18;
  }

  // 踏板 + 功率 / 扭矩
  const pw=Math.min(200,W*0.19);
  drawPedalRow(ctx,24,H-112,pw,tr('sAccPedal').replace(/\s*%$/,''),pedal,'#43aa8b');
  drawPedalRow(ctx,24,H-94,pw,tr('sBrake').replace(/\s*%$/,''),brake,'#f94144');
  drawPowerRow(ctx,24,H-64,pw,power,tr('sBattPower'),cache.pmax||40);
  ctx.font='12px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif'; ctx.fillStyle='#9fb0d6'; ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.fillText(`${tr('sTorque')} ${torque===null?'—':fmtVal(torque)} N·m · ${tr('sRpm')} ${rpm===null?'—':fmtVal(rpm)}`,24,H-38);
  const grade=gradeNow;
  const gpct=Math.tan(grade)*100;
  replay.grade=gpct;
  ctx.fillStyle=Math.abs(gpct)<0.3?'#6f7fa8':(gpct>0?'#f9c74f':'#4cc9f0');
  ctx.fillText(`${tr('sGrade')} ${Math.abs(gpct)<0.3?'0':(gpct>0?'↑':'↓')+' '+Math.abs(gpct).toFixed(1)}%`,24,H-18);

  // 方向盘
  drawWheel(ctx,W/2,H-58,Math.min(58,W*0.07),-steer*2);

  // G 值
  replay.gTrail=replay.gTrail||[];
  replay.gTrail.push([lat,lon]);
  if(replay.gTrail.length>26) replay.gTrail.shift();
  const lim=Math.max(0.2,Math.ceil(cache.gmax*10)/10);
  drawG(ctx,W-84,H-66,Math.min(44,W*0.06),lat,lon,gUnit,lim);
}

function drawReplayProfile(){
  const canvas=document.getElementById('replayProfile');
  if(!canvas) return;
  const wrap=canvas.parentElement;
  const W=wrap.clientWidth, H=wrap.clientHeight;
  if(W<60 || H<30) return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(W*dpr) || canvas.height!==Math.round(H*dpr)){
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    canvas.style.width=W+'px'; canvas.style.height=H+'px';
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);

  const sp=replaySpan();
  if(!sp) return;
  const cache=replayTrace(sp);
  const t0=sp.a, t1=Math.max(sp.a+1,sp.b);
  const padL=36, padR=10, padT=8, padB=16;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const vmax=cache.vmax;
  const X=t=>padL+(t-t0)/(t1-t0)*w;
  const Y=v=>padT+h-clamp(v/vmax,0,1)*h;

  ctx.font=CHART_FONT;
  ctx.textAlign='right'; ctx.textBaseline='middle';
  for(const v of [0, Math.round(vmax/2), Math.round(vmax)]){
    const y=Y(v);
    ctx.strokeStyle='rgba(255,255,255,.055)';
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+w,y); ctx.stroke();
    ctx.fillStyle='#6f7fa8'; ctx.fillText(String(v),padL-6,y);
  }

  ctx.beginPath();
  ctx.moveTo(X(t0),Y(0));
  for(const [t,v] of cache.pts) ctx.lineTo(X(t),Y(v));
  ctx.lineTo(X(t1),Y(0));
  ctx.closePath();
  let grad=ctx.createLinearGradient(0,padT,0,padT+h);
  grad.addColorStop(0,'rgba(94,168,255,.32)');
  grad.addColorStop(1,'rgba(94,168,255,.02)');
  ctx.fillStyle=grad; ctx.fill();

  ctx.beginPath();
  cache.pts.forEach(([t,v],i)=>{ i?ctx.lineTo(X(t),Y(v)):ctx.moveTo(X(t),Y(v)); });
  ctx.strokeStyle='rgba(94,168,255,.5)'; ctx.lineWidth=1.2; ctx.stroke();

  ctx.save();
  ctx.beginPath(); ctx.rect(padL,padT,Math.max(0,X(replay.t)-padL),h); ctx.clip();
  ctx.beginPath();
  cache.pts.forEach(([t,v],i)=>{ i?ctx.lineTo(X(t),Y(v)):ctx.moveTo(X(t),Y(v)); });
  ctx.strokeStyle='#5ea8ff'; ctx.lineWidth=1.8; ctx.stroke();
  ctx.restore();

  const px=X(replay.t);
  ctx.strokeStyle='rgba(255,255,255,.65)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(px,padT); ctx.lineTo(px,padT+h); ctx.stroke();
  const row=sampleRow(replay.t);
  const vNow=(row&&row.speed!==null&&row.speed!==undefined)?Math.max(0,row.speed):0;
  ctx.beginPath(); ctx.arc(px,Y(vNow),3,0,Math.PI*2);
  ctx.fillStyle='#fff'; ctx.fill();

  ctx.fillStyle='#6f7fa8'; ctx.textBaseline='top';
  ctx.textAlign='left'; ctx.fillText(fmtClock(t0),padL,padT+h+4);
  ctx.textAlign='right'; ctx.fillText(fmtClock(t1),padL+w,padT+h+4);
}

function drawReplay(){
  const canvas=document.getElementById('replayCanvas');
  if(!canvas) return;
  const wrap=canvas.parentElement;
  const W=wrap.clientWidth, H=wrap.clientHeight;
  if(W<80 || H<80) return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(W*dpr) || canvas.height!==Math.round(H*dpr)){
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    canvas.style.width=W+'px'; canvas.style.height=H+'px';
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);

  const sp=replaySpan();
  if(!sp){
    ctx.fillStyle='#070b14'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#6f7fa8'; ctx.font='12px -apple-system,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(tr('replayEmpty'),W/2,H/2);
    return;
  }
  const r=sampleRow(replay.t);
  if(!r) return;
  drawCockpit(ctx,W,H,r,replayTrace(sp));
  drawReplayProfile();
}

function buildCharts(){
  if(state.built) return;
  const specs=chartSpecs();
  for(const [page,list] of Object.entries(specs)){
    const host=document.getElementById('page-'+page);
    if(!host) continue;
    for(const spec of list){
      spec.page=page;
      host.appendChild(makeCard(spec));
    }
    if(page==='insight'){
      host.appendChild(makeBatteryCard());
    }
    if(page==='replay'){
      host.appendChild(makeReplayCard());
    }
    if(page==='drive'){
      const note=document.createElement('div');
      note.className='card wide page-note';
      note.id='driveNote'; note.hidden=true;
      host.insertBefore(note, host.firstChild);
    }
    if(page==='dash'){
      const info=document.createElement('div');
      info.className='card wide info-card';
      info.id='dataInfo';
      host.appendChild(info);
    }
  }
  state.built=true;
}

function setupCanvas(ch){
  const wrap=ch.base.parentElement;
  const W=wrap.clientWidth, H=wrap.clientHeight;
  if(W<24 || H<24) return null;
  const dpr=Math.min(2, window.devicePixelRatio||1);
  for(const c of [ch.base,ch.overlay]){
    c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);
    c.style.width=W+'px'; c.style.height=H+'px';
  }
  const ctx=ch.base.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(dpr,0,0,dpr,0,0);
  octx.clearRect(0,0,W,H);
  return {W,H,dpr,ctx,octx};
}

function padRange(mn,mx){
  if(!isFinite(mn)||!isFinite(mx)) return [0,1];
  if(mx-mn < 1e-9){ const d=Math.max(1,Math.abs(mx)*0.1); return [mn-d,mx+d]; }
  const p=(mx-mn)*0.08;
  return [mn-p,mx+p];
}

function renderChart(ch){
  if(!data.rows.length) return;
  const type=ch.spec.type||'line';
  if(type==='bar') renderBar(ch);
  else if(type==='bands') renderBands(ch);
  else if(type==='radar') renderRadar(ch);
  else if(type==='gg') renderGg(ch);
  else if(type==='charge') renderCharge(ch);
  else if(type==='eff') renderEff(ch);
  else if(type==='heatmap') renderHeat(ch);
  else renderLine(ch);
}

/* ================= 时间轴映射（可选压缩空档） ================= */
function fmtMapLabel(t,span){
  const d=new Date(t*1000);
  if(span>2*86400) return `${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
  if(span>8*3600) return `${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function buildXMap(t0,t1,w,padL){
  const rows=data.rows;
  const i0=lowerBound(rows,t0), i1=upperBound(rows,t1);
  const span=Math.max(1e-9,t1-t0);

  if(!state.compress || i1<=i0){
    const tt=timeTicks(t0,t1,6);
    return {
      X:t=>padL+(t-t0)/span*w,
      inverse:x=>t0+clamp((x-padL)/w,0,1)*span,
      ticks:tt.ticks.map(t=>({x:padL+(t-t0)/span*w,t,label:fmtTimeTick(t,span)})),
      gaps:[], compressed:false
    };
  }

  const sess=[];
  let a=null,b=null,prev=null;
  for(let i=i0;i<i1;i++){
    const t=rows[i].t;
    const lim=data.gap||GAP;
    if(prev!==null && t-prev>lim){ if(a!==null) sess.push({a,b}); a=t; }
    if(a===null) a=t;
    b=t; prev=t;
  }
  if(a!==null) sess.push({a,b});
  if(!sess.length){
    return {X:t=>padL, inverse:()=>t0, ticks:[], gaps:[], compressed:true};
  }

  const gapPx=sess.length>1?clamp(w*0.012,4,16):0;
  const avail=Math.max(1,w-gapPx*(sess.length-1));
  const durs=sess.map(x=>Math.max(1,x.b-x.a));
  const total=durs.reduce((x,y)=>x+y,0);
  // 每段至少保留一点宽度，短的行车段在大范围里也不会消失
  const minW=sess.length<=Math.floor(w/8)?3:1;
  const rest=Math.max(0,avail-minW*sess.length);
  const widths=durs.map(d=>minW+d/total*rest);

  let cx=padL;
  sess.forEach((x,i)=>{ x.x0=cx; x.x1=cx+widths[i]; cx+=widths[i]+gapPx; });
  const gaps=[];
  for(let i=0;i<sess.length-1;i++) gaps.push({x0:sess[i].x1,x1:sess[i+1].x0});

  const ticks=[]; let lastLabel=-1e9;
  for(const x of sess){
    const show=x.x0-lastLabel>=64;
    if(show) lastLabel=x.x0;
    ticks.push({x:x.x0,t:x.a,label:show?fmtMapLabel(x.a,span):null});
    if(x.x1-x.x0>110){
      const mid=(x.x0+x.x1)/2;
      if(mid-lastLabel>=64){
        ticks.push({x:mid,t:(x.a+x.b)/2,label:fmtMapLabel((x.a+x.b)/2,span)});
        lastLabel=mid;
      }
    }
  }

  const X=t=>{
    let lo=0,hi=sess.length-1;
    while(lo<hi){ const mid=(lo+hi)>>1; if(sess[mid].b<t) lo=mid+1; else hi=mid; }
    const x=sess[lo];
    if(t<=x.a) return x.x0;
    if(t>=x.b) return x.x1;
    return x.x0+(t-x.a)/Math.max(1e-9,x.b-x.a)*(x.x1-x.x0);
  };
  const inverse=x=>{
    for(const s2 of sess){
      if(x<=s2.x1+1e-6){
        if(x<s2.x0) return s2.a;
        return s2.a+(x-s2.x0)/Math.max(1e-9,s2.x1-s2.x0)*(s2.b-s2.a);
      }
    }
    return sess[sess.length-1].b;
  };
  return {X,inverse,ticks,gaps,compressed:true,sessions:sess};
}

/* ================= 折线图 ================= */
function renderLine(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const spec=ch.spec;

  const [t0,t1]=state.range;
  const i0=lowerBound(data.rows,t0);
  const i1=upperBound(data.rows,t1)-1;
  if(i1<=i0){ ch.empty.hidden=false; ch.geo=null; clearOverlay(ch); return; }
  ch.empty.hidden=true;

  const hasRight=spec.series.some(s=>s.axis==='right' && !ch.hidden.has(s.key));
  const padL=46, padR=hasRight?54:18, padT=16, padB=24;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);

  function extent(axis){
    let mn=Infinity,mx=-Infinity;
    const stride=Math.max(1,Math.floor((i1-i0+1)/4000));
    for(let i=i0;i<=i1;i+=stride){
      const r=data.rows[i];
      for(const s of spec.series){
        if(ch.hidden.has(s.key)) continue;
        const isRight=s.axis==='right';
        if(isRight !== (axis==='right')) continue;
        const v=r[s.key];
        if(v===null || v===undefined || !isFinite(v)) continue;
        if(v<mn) mn=v; if(v>mx) mx=v;
      }
    }
    if(mn===Infinity) return null;
    return [mn,mx];
  }

  let le=extent('left')||[0,1];
  if(spec.left){ if(spec.left.min!==undefined) le[0]=spec.left.min; if(spec.left.max!==undefined) le[1]=spec.left.max; }
  else le=padRange(le[0],le[1]);

  let re=null;
  if(hasRight){
    re=extent('right');
    if(re){
      if(spec.right){ if(spec.right.min!==undefined) re[0]=spec.right.min; if(spec.right.max!==undefined) re[1]=spec.right.max; }
      else re=padRange(re[0],re[1]);
    }
  }

  const map=buildXMap(t0,t1,w,padL);
  const X=map.X;
  const Y=(v,axis)=>{
    const e=(axis==='right'&&re)?re:le;
    return padT+h-(v-e[0])/(e[1]-e[0])*h;
  };

  const font='10px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';
  ctx.font=font;
  ctx.textBaseline='middle';

  // 横向网格 + 左轴
  const lt=axisTicks(le[0],le[1],4);
  ctx.textAlign='right'; ctx.fillStyle='#7b8bb4'; ctx.strokeStyle='rgba(255,255,255,.06)'; ctx.lineWidth=1;
  for(const v of lt.ticks){
    const y=Y(v,'left');
    if(y<padT-1||y>padT+h+1) continue;
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+w,y); ctx.stroke();
    ctx.fillText(fmtAxis(v,lt.step),padL-8,y);
  }
  // 右轴
  if(re){
    const rt=axisTicks(re[0],re[1],4);
    ctx.textAlign='left'; ctx.fillStyle='#8f7f5e';
    for(const v of rt.ticks){
      const y=Y(v,'right');
      if(y<padT-1||y>padT+h+1) continue;
      ctx.fillText(fmtAxis(v,rt.step),padL+w+8,y);
    }
  }
  // 时间轴（压缩模式下按连续记录段排布）
  for(const g2 of map.gaps){
    ctx.fillStyle='rgba(255,255,255,.02)';
    ctx.fillRect(g2.x0,padT,Math.max(1,g2.x1-g2.x0),h);
  }
  ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle='#6f7fa8';
  for(const tk of map.ticks){
    const x=tk.x;
    if(x<padL-1||x>padL+w+1) continue;
    ctx.strokeStyle='rgba(255,255,255,.04)';
    ctx.beginPath(); ctx.moveTo(x,padT); ctx.lineTo(x,padT+h); ctx.stroke();
    if(tk.label) ctx.fillText(tk.label,x,padT+h+7);
  }

  ctx.save();
  ctx.beginPath(); ctx.rect(padL,padT,w,h); ctx.clip();

  const maxPts=Math.max(360, Math.floor(w*1.5));
  const stride=Math.max(1,Math.floor((i1-i0+1)/maxPts));
  const idxs=[];
  for(let i=i0;i<i1;i+=stride) idxs.push(i);
  idxs.push(i1);
  const lim=data.gap||GAP;

  for(const s of spec.series){
    if(ch.hidden.has(s.key)) continue;
    const axis=s.axis==='right'?'right':'left';

    if(s.step){
      ctx.beginPath();
      let prevV=null, prevX=null, prevT=null;
      for(let i=i0;i<=i1;i++){
        const r=data.rows[i];
        if(prevT!==null && r.t-prevT>(data.gap||GAP) && prevV!==null){ ctx.lineTo(prevX,Y(prevV,axis)); prevV=null; }
        const v=r[s.key];
        if(v===null||v===undefined||!isFinite(v)){
          if(prevV!==null){ ctx.lineTo(prevX,Y(prevV,axis)); prevV=null; }
          prevT=r.t; continue;
        }
        const x=X(r.t);
        if(prevV===null){ ctx.moveTo(x,Y(v,axis)); }
        else if(v!==prevV){ ctx.lineTo(x,Y(prevV,axis)); ctx.lineTo(x,Y(v,axis)); }
        prevV=v; prevX=x; prevT=r.t;
      }
      if(prevV!==null) ctx.lineTo(prevX,Y(prevV,axis));
      ctx.strokeStyle=s.color; ctx.lineWidth=1.8; ctx.lineJoin='round'; ctx.stroke();
      continue;
    }

    const segs=[]; let seg=[]; let prevT=null;
    for(const i of idxs){
      const r=data.rows[i];
      const v=r[s.key];
      if(v===null||v===undefined||!isFinite(v) || (prevT!==null && r.t-prevT>lim)){
        if(seg.length){ segs.push(seg); seg=[]; }
        prevT=r.t; continue;
      }
      seg.push([X(r.t),Y(v,axis)]);
      prevT=r.t;
    }
    if(seg.length) segs.push(seg);

    if(s.area){
      for(const q of segs){
        if(q.length<2) continue;
        const grad=ctx.createLinearGradient(0,padT,0,padT+h);
        grad.addColorStop(0,rgba(s.color,.26));
        grad.addColorStop(1,rgba(s.color,.015));
        ctx.beginPath();
        ctx.moveTo(q[0][0],padT+h);
        for(const [x,y] of q) ctx.lineTo(x,y);
        ctx.lineTo(q[q.length-1][0],padT+h);
        ctx.closePath();
        ctx.fillStyle=grad; ctx.fill();
      }
    }
    ctx.strokeStyle=s.color; ctx.lineWidth=s.width||1.6; ctx.lineJoin='round'; ctx.lineCap='round';
    for(const q of segs){
      if(q.length<2) continue;
      ctx.beginPath();
      for(let k=0;k<q.length;k++){ if(k) ctx.lineTo(q[k][0],q[k][1]); else ctx.moveTo(q[k][0],q[k][1]); }
      ctx.stroke();
    }
  }
  ctx.restore();

  ch.geo={kind:'line',padL,padR,padT,padB,w,h,t0,t1,le,re,dpr:m.dpr,W,H,map};
}

/* ================= 柱状图（车速分布） ================= */
function renderBar(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const [t0,t1]=state.range;
  const i0=lowerBound(data.rows,t0), i1=upperBound(data.rows,t1)-1;
  if(i1<=i0){ ch.empty.hidden=false; ch.geo=null; clearOverlay(ch); return; }

  const BINS=24, STEP=5;
  const weights=new Array(BINS).fill(0);
  let total=0;
  for(let i=i0+1;i<=i1;i++){
    const a=data.rows[i-1], b=data.rows[i];
    const dt=b.t-a.t;
    if(dt<=0 || dt>(data.gap||GAP)) continue;
    const v=a.speed;
    if(v===null||v===undefined || v<1) continue;
    const k=Math.min(BINS-1, Math.floor(v/STEP));
    weights[k]+=dt; total+=dt;
  }
  if(total<=0){ ch.empty.hidden=false; ch.geo=null; clearOverlay(ch); return; }
  ch.empty.hidden=true;

  const padL=42,padR=16,padT=14,padB=24;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const pcts=weights.map(x=>x/total*100);
  const maxPct=Math.max(...pcts);
  const yt=axisTicks(0, maxPct*1.1, 4);
  const ymax=yt.ticks.length? yt.ticks[yt.ticks.length-1] : 1;
  const Y=v=>padT+h-(v/ymax)*h;

  const font='10px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';
  ctx.font=font; ctx.textBaseline='middle';

  ctx.textAlign='right'; ctx.fillStyle='#7b8bb4'; ctx.strokeStyle='rgba(255,255,255,.06)'; ctx.lineWidth=1;
  for(const v of yt.ticks){
    const y=Y(v);
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+w,y); ctx.stroke();
    ctx.fillText(fmtAxis(v,yt.step)+'%',padL-8,y);
  }

  const bw=w/BINS;
  for(let k=0;k<BINS;k++){
    const x=padL+k*bw+1.5;
    const bh=(pcts[k]/ymax)*h;
    if(bh<=0) continue;
    const hue=200-k*4;
    const grad=ctx.createLinearGradient(0,padT+h-bh,0,padT+h);
    grad.addColorStop(0,`hsla(${hue},85%,64%,.95)`);
    grad.addColorStop(1,`hsla(${hue},85%,50%,.35)`);
    ctx.fillStyle=grad;
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(x,padT+h-bh,Math.max(1,bw-3),bh,[3,3,0,0]);
    else ctx.rect(x,padT+h-bh,Math.max(1,bw-3),bh);
    ctx.fill();
  }

  ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle='#6f7fa8';
  const maxKm=BINS*STEP;
  for(let v=0;v<=maxKm;v+=STEP*6){
    const x=padL+(v/STEP)*bw;
    if(x>padL+w+1) continue;
    ctx.fillText(v+'',x,padT+h+7);
  }

  ch.geo={kind:'bar',padL,padR,padT,padB,w,h,t0,t1,BINS,STEP,weights,total,pcts,ymax,dpr:m.dpr,W,H};
}

/* ================= 状态带（车门/尾门） ================= */
function renderBands(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const spec=ch.spec;
  const lanes=spec.lanes;

  const [t0,t1]=state.range;
  const i0=lowerBound(data.rows,t0), i1=upperBound(data.rows,t1)-1;
  if(i1<=i0){ ch.empty.hidden=false; ch.geo=null; clearOverlay(ch); return; }
  ch.empty.hidden=true;

  const padL=70,padR=16,padT=8,padB=22;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const map=buildXMap(t0,t1,w,padL);
  const X=map.X;
  const laneH=h/lanes.length;

  const font='10px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';
  ctx.font=font;

  // 时间网格（压缩模式下按连续记录段排布）
  for(const g2 of map.gaps){
    ctx.fillStyle='rgba(255,255,255,.02)';
    ctx.fillRect(g2.x0,padT,Math.max(1,g2.x1-g2.x0),h);
  }
  ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle='#6f7fa8';
  for(const tk of map.ticks){
    const x=tk.x;
    if(x<padL-1||x>padL+w+1) continue;
    ctx.strokeStyle='rgba(255,255,255,.045)';
    ctx.beginPath(); ctx.moveTo(x,padT); ctx.lineTo(x,padT+h); ctx.stroke();
    if(tk.label) ctx.fillText(tk.label,x,padT+h+6);
  }

  lanes.forEach((lane,li)=>{
    const top=padT+li*laneH;
    const mid=top+laneH/2;
    const visible=!ch.hidden.has(lane.key);
    // 背景
    ctx.fillStyle=li%2?'rgba(255,255,255,.018)':'rgba(255,255,255,.035)';
    ctx.fillRect(padL,top+1,w,laneH-2);
    // 标签
    ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=visible?'#b9c8ea':'#4d5a7c';
    ctx.fillText(lane.label,8,mid);
    if(!visible){ return; }

    let start=null, prevT=null;
    const drawSeg=(a,b)=>{
      const x=Math.max(padL,X(a)), x2=Math.min(padL+w,X(b));
      if(x2-x<0.3) return;
      const wpx=Math.max(2.2,x2-x);
      ctx.fillStyle=rgba(lane.color,.9);
      ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(x,top+laneH*0.22,wpx,laneH*0.56,4);
      else ctx.rect(x,top+laneH*0.22,wpx,laneH*0.56);
      ctx.fill();
    };
    for(let i=i0;i<=i1;i++){
      const r=data.rows[i];
      if(prevT!==null && r.t-prevT>(data.gap||GAP) && start!==null){ drawSeg(start,prevT); start=null; }
      const v=r[lane.key];
      const act = v!==null && v!==undefined && v>0;
      if(act && start===null) start=r.t;
      if(!act && start!==null){ drawSeg(start,r.t); start=null; }
      prevT=r.t;
    }
    if(start!==null) drawSeg(start,prevT);
  });

  ch.geo={kind:'bands',padL,padR,padT,padB,w,h,t0,t1,lanes,dpr:m.dpr,W,H,laneH,map};
}

/* ================= 洞察：辅助计算 ================= */
const CHART_FONT='10px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';

function rangeIdx(){
  const [t0,t1]=state.range;
  const rows=data.rows;
  return {t0,t1,i0:lowerBound(rows,t0),i1:upperBound(rows,t1)};
}
function pctOf(arr,p){
  if(!arr.length) return 0;
  const a=arr.slice().sort((x,y)=>x-y);
  return a[Math.min(a.length-1,Math.max(0,Math.round((a.length-1)*p)))];
}
function sessionsIn(list){
  if(!list) return [];
  const [t0,t1]=state.range;
  return list.filter(x=>x.b>=t0 && x.a<=t1);
}
function emptyChart(ch){ ch.empty.hidden=false; ch.geo=null; clearOverlay(ch); }

function insightScores(){
  const st=computeStats();
  const {i0,i1}=rangeIdx();
  const rows=data.rows;
  const stride=Math.max(1,Math.floor((i1-i0)/5000));
  const longs=[], lats=[], mspd=[];
  let jerk=0, jn=0, prevA=null, prevT=null, hard=0;
  for(let i=i0;i<i1;i+=stride){
    const r=rows[i];
    if(r.longAcc!==null && r.longAcc!==undefined){
      longs.push(Math.abs(r.longAcc));
      if(prevA!==null){
        const dt=r.t-prevT;
        if(dt>0 && dt<=(data.gap||GAP)){ jerk+=Math.abs(r.longAcc-prevA)/dt; jn++; }
      }
      prevA=r.longAcc; prevT=r.t;
      if(r.longAcc<-0.25) hard++;
    } else prevA=null;
    if(r.latAcc!==null && r.latAcc!==undefined) lats.push(Math.abs(r.latAcc));
    if(r.speed!==null && r.speed!==undefined && r.speed>=1) mspd.push(r.speed);
  }
  const avgJerk=jn?jerk/jn:0;
  const pLong=pctOf(longs,.95), pLat=pctOf(lats,.95), pSpd=pctOf(mspd,.95);
  const distKm=st.distM/1000;
  const whkm=distKm>0.05 ? (st.disKWh-st.regKWh)*1000/distKm : null;
  const hardPerMin=st.movingS>60 ? hard*stride*60/st.movingS : 0;
  return [
    {key:'rSmooth', label:tr('rSmooth'), v:clamp(100-avgJerk*1200,0,100)},
    {key:'rAccel',  label:tr('rAccel'),  v:clamp(pLong/0.3*100,0,100)},
    {key:'rBrake',  label:tr('rBrake'),  v:clamp(100-hardPerMin*100,0,100)},
    {key:'rCorner', label:tr('rCorner'), v:clamp(pLat/0.25*100,0,100)},
    {key:'rSpeed',  label:tr('rSpeed'),  v:clamp(pSpd/110*100,0,100)},
    {key:'rEco',    label:tr('rEco'),    v:whkm===null?0:clamp(100-(whkm-120)/1.8,0,100)}
  ];
}

/* ================= 雷达图（驾驶指纹） ================= */
function renderRadar(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const axes=insightScores();
  ch.empty.hidden=true;
  const cx=W/2, cy=H/2+4;
  const R=Math.max(30,Math.min(W,H)/2-46);
  const n=axes.length;
  const ang=i=>-Math.PI/2 + i*2*Math.PI/n;

  for(let k=1;k<=4;k++){
    ctx.beginPath();
    for(let i=0;i<n;i++){
      const a=ang(i), x=cx+Math.cos(a)*R*k/4, y=cy+Math.sin(a)*R*k/4;
      i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.closePath();
    ctx.strokeStyle='rgba(255,255,255,'+(k===4?0.13:0.05)+')';
    ctx.lineWidth=1; ctx.stroke();
  }

  ctx.font=CHART_FONT;
  for(let i=0;i<n;i++){
    const a=ang(i);
    ctx.strokeStyle='rgba(255,255,255,.06)';
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R); ctx.stroke();
    const lx=cx+Math.cos(a)*(R+15), ly=cy+Math.sin(a)*(R+15);
    ctx.fillStyle='#aebce0';
    ctx.textAlign=Math.abs(Math.cos(a))<0.25?'center':(Math.cos(a)>0?'left':'right');
    ctx.textBaseline='middle';
    ctx.fillText(axes[i].label,lx,ly);
  }

  ctx.beginPath();
  for(let i=0;i<n;i++){
    const a=ang(i), rad=R*axes[i].v/100;
    const x=cx+Math.cos(a)*rad, y=cy+Math.sin(a)*rad;
    i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  }
  ctx.closePath();
  ctx.fillStyle='rgba(94,168,255,.18)'; ctx.fill();
  ctx.strokeStyle='#5ea8ff'; ctx.lineWidth=1.8; ctx.stroke();
  for(let i=0;i<n;i++){
    const a=ang(i), rad=R*axes[i].v/100;
    ctx.beginPath(); ctx.arc(cx+Math.cos(a)*rad, cy+Math.sin(a)*rad, 2.6, 0, Math.PI*2);
    ctx.fillStyle='#5ea8ff'; ctx.fill();
  }

  ch.geo={kind:'radar',cx,cy,R,n,axes,ang,dpr:m.dpr,W,H};
}

/* ================= g-g 图 ================= */
function renderGg(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const {i0,i1}=rangeIdx();
  const rows=data.rows;
  const stride=Math.max(1,Math.floor((i1-i0)/4000));
  const pts=[]; let maxA=0;
  for(let i=i0;i<i1;i+=stride){
    const r=rows[i];
    if(r.latAcc===null||r.latAcc===undefined||r.longAcc===null||r.longAcc===undefined) continue;
    pts.push([r.latAcc,r.longAcc,r.speed]);
    maxA=Math.max(maxA,Math.abs(r.latAcc),Math.abs(r.longAcc));
  }
  if(!pts.length){ emptyChart(ch); return; }
  ch.empty.hidden=true;

  const padL=40,padR=14,padT=12,padB=22;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const lim=Math.max(0.2,Math.ceil(maxA*10)/10);
  const cx=padL+w/2, cy=padT+h/2;
  const sx=w/2/lim, sy=h/2/lim;

  ctx.font=CHART_FONT; ctx.lineWidth=1;
  for(let k=1;k<=2;k++){
    ctx.beginPath();
    ctx.ellipse(cx,cy,w/2*k/2,h/2*k/2,0,0,Math.PI*2);
    ctx.strokeStyle='rgba(255,255,255,.06)'; ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,255,255,.14)';
  ctx.beginPath(); ctx.moveTo(padL,cy); ctx.lineTo(padL+w,cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx,padT); ctx.lineTo(cx,padT+h); ctx.stroke();
  ctx.fillStyle='#6f7fa8'; ctx.textAlign='center'; ctx.textBaseline='top';
  ctx.fillText(fmtVal(-lim),padL,cy+3); ctx.fillText(fmtVal(lim),padL+w,cy+3);
  ctx.textAlign='right'; ctx.textBaseline='middle';
  ctx.fillText(fmtVal(lim),cx-4,padT+2); ctx.fillText(fmtVal(-lim),cx-4,padT+h-2);

  for(const [la,lo,sp] of pts){
    const x=cx+la*sx, y=cy-lo*sy;
    if(x<padL||x>padL+w||y<padT||y>padT+h) continue;
    const v=sp===null||sp===undefined?0:sp;
    const hue=210-clamp(v/110,0,1)*180;
    ctx.fillStyle=`hsla(${hue},85%,62%,.5)`;
    ctx.beginPath(); ctx.arc(x,y,1.7,0,Math.PI*2); ctx.fill();
  }
  const unit = lim<=2 ? 'g' : 'm/s²';
  ch.geo={kind:'gg',padL,padT,w,h,cx,cy,sx,sy,lim,pts,unit,dpr:m.dpr,W,H};
}

/* ================= 充电曲线 ================= */
function renderCharge(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const sessions=sessionsIn(data.chargeSessions);
  const sums=new Array(101).fill(0), counts=new Array(101).fill(0);
  const lines=[]; let maxKW=1;
  for(const se of sessions){
    let line=[]; let lastSoc=-10;
    for(let i=se.i0;i<=se.i1;i++){
      const r=data.rows[i];
      if(r.chrgPwr===null||r.chrgPwr===undefined||r.soc===null||r.soc===undefined) continue;
      const soc=clamp(r.soc,0,100);
      const k=Math.round(soc);
      sums[k]+=r.chrgPwr; counts[k]++;
      if(r.chrgPwr>maxKW) maxKW=r.chrgPwr;
      if(soc-lastSoc>=1){ line.push([soc,r.chrgPwr]); lastSoc=soc; }
    }
    if(line.length>1) lines.push(line);
  }
  if(!sessions.length || !lines.length){ emptyChart(ch); return; }
  ch.empty.hidden=true;

  const padL=44,padR=16,padT=14,padB=24;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const yMax=Math.max(1,maxKW*1.15);
  const X=v=>padL+v/100*w;
  const Y=v=>padT+h-v/yMax*h;

  const yt=axisTicks(0,yMax,4);
  ctx.font=CHART_FONT; ctx.textAlign='right'; ctx.textBaseline='middle';
  ctx.fillStyle='#7b8bb4'; ctx.strokeStyle='rgba(255,255,255,.06)';
  for(const v of yt.ticks){
    const y=Y(v);
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+w,y); ctx.stroke();
    ctx.fillText(fmtVal(v),padL-8,y);
  }
  ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle='#6f7fa8';
  for(let v=0;v<=100;v+=20){
    ctx.fillText(v+'%',X(v),padT+h+7);
    ctx.strokeStyle='rgba(255,255,255,.04)';
    ctx.beginPath(); ctx.moveTo(X(v),padT); ctx.lineTo(X(v),padT+h); ctx.stroke();
  }

  ctx.save(); ctx.beginPath(); ctx.rect(padL,padT,w,h); ctx.clip();
  for(const line of lines){
    ctx.beginPath();
    line.forEach(([soc,kw],i)=>{ i?ctx.lineTo(X(soc),Y(kw)):ctx.moveTo(X(soc),Y(kw)); });
    ctx.strokeStyle='rgba(76,201,240,.28)'; ctx.lineWidth=1.2; ctx.stroke();
  }
  ctx.beginPath();
  let started=false;
  for(let k=0;k<=100;k++){
    if(!counts[k]) continue;
    const v=sums[k]/counts[k];
    if(!started){ ctx.moveTo(X(k),Y(v)); started=true; } else ctx.lineTo(X(k),Y(v));
  }
  if(started){ ctx.strokeStyle='#4cc9f0'; ctx.lineWidth=2.2; ctx.lineJoin='round'; ctx.stroke(); }
  ctx.restore();

  ch.geo={kind:'charge',padL,padT,w,h,X,Y,yMax,bins:sums.map((v,i)=>counts[i]?v/counts[i]:null),counts,sessions:lines.length,dpr:m.dpr,W,H};
}

/* ================= 能耗随车速 ================= */
function renderEff(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const {i0,i1}=rangeIdx();
  const rows=data.rows;
  const BIN=10, N=16;
  const bins=Array.from({length:N},()=>({dist:0,energy:0}));
  for(let i=i0+1;i<i1;i++){
    const p=rows[i-1], r=rows[i];
    const dt=r.t-p.t;
    if(dt<=0 || dt>(data.gap||GAP)) continue;
    const cp=p.chrgPwr, cr=r.chrgPwr;
    if((cp!==null&&cp!==undefined&&cp>0.5) || (cr!==null&&cr!==undefined&&cr>0.5)) continue;
    const v0=p.speed, v1=r.speed;
    const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
           :(v0!==null&&v0!==undefined)?v0
           :(v1!==null&&v1!==undefined)?v1:null;
    if(vv===null || vv<5) continue;
    const pw=(p.power!==null&&p.power!==undefined&&r.power!==null&&r.power!==undefined)?(p.power+r.power)/2
           :(p.power!==null&&p.power!==undefined)?p.power
           :(r.power!==null&&r.power!==undefined)?r.power:null;
    if(pw===null) continue;
    const k=Math.min(N-1,Math.floor(vv/BIN));
    bins[k].dist+=vv/3.6*dt;
    bins[k].energy+=pw*dt/3600;
  }
  const pts=[];
  bins.forEach((b,i)=>{
    if(b.dist>30) pts.push({v:i*BIN+BIN/2, whkm:b.energy*1e6/b.dist, dist:b.dist});
  });
  if(!pts.length){ emptyChart(ch); return; }
  ch.empty.hidden=true;

  const padL=46,padR=16,padT=14,padB=24;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  let mn=Infinity,mx=-Infinity;
  for(const p of pts){ mn=Math.min(mn,p.whkm); mx=Math.max(mx,p.whkm); }
  if(mx-mn<20){ mn-=10; mx+=10; }
  const xMax=Math.max(60,...pts.map(p=>p.v))*1.15;
  const [y0,y1]=padRange(mn,mx);
  const X=v=>padL+v/xMax*w;
  const Y=v=>padT+h-(v-y0)/(y1-y0)*h;

  const yt=axisTicks(y0,y1,4);
  ctx.font=CHART_FONT; ctx.textAlign='right'; ctx.textBaseline='middle';
  ctx.fillStyle='#7b8bb4'; ctx.strokeStyle='rgba(255,255,255,.06)';
  for(const v of yt.ticks){
    const y=Y(v);
    if(y<padT-1||y>padT+h+1) continue;
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+w,y); ctx.stroke();
    ctx.fillText(fmtAxis(v,yt.step),padL-8,y);
  }
  ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle='#6f7fa8';
  for(let v=0;v<=xMax;v+=20){
    ctx.fillText(v+'',X(v),padT+h+7);
    ctx.strokeStyle='rgba(255,255,255,.04)';
    ctx.beginPath(); ctx.moveTo(X(v),padT); ctx.lineTo(X(v),padT+h); ctx.stroke();
  }

  const bw=Math.max(3,Math.min(26, w/N-4));
  for(const p of pts){
    const x=X(p.v), y=Y(p.whkm);
    const bh=padT+h-y;
    const grad=ctx.createLinearGradient(0,y,0,padT+h);
    grad.addColorStop(0,'rgba(249,199,79,.95)');
    grad.addColorStop(1,'rgba(249,199,79,.25)');
    ctx.fillStyle=grad;
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(x-bw/2,y,bw,Math.max(1,bh),[3,3,0,0]);
    else ctx.rect(x-bw/2,y,bw,Math.max(1,bh));
    ctx.fill();
  }
  ctx.beginPath();
  pts.forEach((p,i)=>{ i?ctx.lineTo(X(p.v),Y(p.whkm)):ctx.moveTo(X(p.v),Y(p.whkm)); });
  ctx.strokeStyle='rgba(249,199,79,.9)'; ctx.lineWidth=1.6; ctx.stroke();
  for(const p of pts){
    ctx.beginPath(); ctx.arc(X(p.v),Y(p.whkm),2.4,0,Math.PI*2);
    ctx.fillStyle='#f9c74f'; ctx.fill();
  }

  ch.geo={kind:'eff',padL,padT,w,h,X,Y,pts,y0,y1,xMax,dpr:m.dpr,W,H};
}

/* ================= 用车热力图 ================= */
function renderHeat(ch){
  const m=setupCanvas(ch); if(!m) return;
  const {W,H,ctx}=m;
  const {i0,i1}=rangeIdx();
  const rows=data.rows;
  const cells=Array.from({length:7},()=>new Array(24).fill(0));
  for(let i=i0+1;i<i1;i++){
    const p=rows[i-1], r=rows[i];
    const dt=r.t-p.t;
    if(dt<=0 || dt>(data.gap||GAP)) continue;
    const v0=p.speed, v1=r.speed;
    const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
           :(v0!==null&&v0!==undefined)?v0
           :(v1!==null&&v1!==undefined)?v1:null;
    if(vv===null || vv<1) continue;
    const d=new Date(p.t*1000);
    const dow=(d.getDay()+6)%7;
    cells[dow][d.getHours()]+=dt;
  }
  const max=Math.max(0,...cells.map(r=>Math.max(...r)));
  ch.empty.hidden=true;

  const padL=40,padR=10,padT=10,padB=20;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const cw=w/24, chh=h/7;
  const base=new Date(2024,0,1);
  ctx.font=CHART_FONT; ctx.textBaseline='middle';
  for(let d=0;d<7;d++){
    const dt=new Date(base.getTime()+d*86400000);
    ctx.fillStyle='#7b8bb4'; ctx.textAlign='right';
    ctx.fillText(dt.toLocaleDateString(LOCALE[lang],{weekday:'short'}),padL-6,padT+chh*d+chh/2);
    for(let hr=0;hr<24;hr++){
      const v=cells[d][hr];
      const q=max>0?v/max:0;
      let fill='rgba(255,255,255,.03)';
      if(v>0){
        const hue=205-160*q;
        fill=`hsla(${hue},80%,${28+34*q}%,${.35+.55*q})`;
      }
      ctx.fillStyle=fill;
      ctx.fillRect(padL+hr*cw+0.5,padT+d*chh+0.5,Math.max(1,cw-1),Math.max(1,chh-1));
    }
  }
  ctx.fillStyle='#6f7fa8'; ctx.textAlign='center'; ctx.textBaseline='top';
  for(let hr=0;hr<24;hr+=3) ctx.fillText(pad2(hr)+':00',padL+hr*cw+cw/2,padT+h+5);

  ch.geo={kind:'heat',padL,padT,cw,chh,cells,max,dpr:m.dpr,W,H};
}

/* ================= 悬浮提示 ================= */
const tipEl=document.getElementById('tip');

function hideTip(){ tipEl.style.display='none'; }

function clearOverlay(ch){
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(1,0,0,1,0,0);
  octx.clearRect(0,0,ch.overlay.width,ch.overlay.height);
  hideTip();
}

function placeTip(clientX,clientY,html){
  tipEl.innerHTML=html;
  tipEl.style.display='block';
  const vw=window.innerWidth, vh=window.innerHeight;
  let left=clientX+14, top=clientY+14;
  const tw=tipEl.offsetWidth, th=tipEl.offsetHeight;
  if(left+tw > vw-8) left=clientX-tw-14;
  if(top+th > vh-8) top=clientY-th-14;
  if(left<8) left=8;
  if(top<8) top=8;
  tipEl.style.left=left+'px';
  tipEl.style.top=top+'px';
}

function angDiff(a,b){
  let d=(a-b)%(Math.PI*2);
  if(d>Math.PI) d-=Math.PI*2;
  if(d<-Math.PI) d+=Math.PI*2;
  return Math.abs(d);
}
function hoverRadar(ch,g,x,y,e){
  const dx=x-g.cx, dy=y-g.cy;
  if(Math.hypot(dx,dy)>g.R+26){ clearOverlay(ch); return; }
  const a0=Math.atan2(dy,dx);
  let best=0, bd=1e9;
  for(let i=0;i<g.n;i++){ const d=angDiff(a0,g.ang(i)); if(d<bd){ bd=d; best=i; } }
  const ax=g.axes[best];
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(g.dpr,0,0,g.dpr,0,0);
  octx.clearRect(0,0,g.W,g.H);
  const a=g.ang(best), r=g.R*ax.v/100;
  octx.beginPath(); octx.arc(g.cx+Math.cos(a)*r,g.cy+Math.sin(a)*r,5,0,Math.PI*2);
  octx.fillStyle='#5ea8ff'; octx.fill();
  octx.lineWidth=1.5; octx.strokeStyle='#0b1020'; octx.stroke();
  placeTip(e.clientX,e.clientY,`<div class="tt">${tr('tFingerprint')}</div><div class="tr"><i style="background:#5ea8ff"></i><span>${ax.label}</span><b>${Math.round(ax.v)} / 100</b></div>`);
}
function hoverGg(ch,g,x,y,e){
  if(x<g.padL||x>g.padL+g.w||y<g.padT||y>g.padT+g.h){ clearOverlay(ch); return; }
  let best=null, bd=1e9;
  for(const p of g.pts){
    const px=g.cx+p[0]*g.sx, py=g.cy-p[1]*g.sy;
    const d=(px-x)*(px-x)+(py-y)*(py-y);
    if(d<bd){ bd=d; best=p; }
  }
  if(!best || bd>18*18){ clearOverlay(ch); return; }
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(g.dpr,0,0,g.dpr,0,0);
  octx.clearRect(0,0,g.W,g.H);
  const px=g.cx+best[0]*g.sx, py=g.cy-best[1]*g.sy;
  octx.beginPath(); octx.arc(px,py,5,0,Math.PI*2);
  octx.fillStyle='#fff'; octx.fill();
  octx.lineWidth=1.5; octx.strokeStyle='#0b1020'; octx.stroke();
  placeTip(e.clientX,e.clientY,`<div class="tt">${tr('tGg')}</div>
    <div class="tr"><i style="background:#4cc9f0"></i><span>${tr('sLat')}</span><b>${fmtVal(best[0])} ${g.unit}</b></div>
    <div class="tr"><i style="background:#f9c74f"></i><span>${tr('sLong')}</span><b>${fmtVal(best[1])} ${g.unit}</b></div>
    <div class="tr"><i style="background:#90be6d"></i><span>${tr('sSpeed')}</span><b>${best[2]===null||best[2]===undefined?'—':fmtVal(best[2])} km/h</b></div>`);
}
function hoverCharge(ch,g,x,y,e){
  if(x<g.padL||x>g.padL+g.w||y<g.padT||y>g.padT+g.h){ clearOverlay(ch); return; }
  const soc=clamp(Math.round((x-g.padL)/g.w*100),0,100);
  const v=g.bins[soc];
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(g.dpr,0,0,g.dpr,0,0);
  octx.clearRect(0,0,g.W,g.H);
  octx.strokeStyle='rgba(255,255,255,.35)'; octx.setLineDash([4,4]);
  octx.beginPath(); octx.moveTo(g.X(soc),g.padT); octx.lineTo(g.X(soc),g.padT+g.h); octx.stroke();
  octx.setLineDash([]);
  if(v!==null){
    octx.beginPath(); octx.arc(g.X(soc),g.Y(v),4,0,Math.PI*2);
    octx.fillStyle='#4cc9f0'; octx.fill();
  }
  placeTip(e.clientX,e.clientY,`<div class="tt">${tr('tChargeCurve')}</div>
    <div class="tr"><i style="background:#4cc9f0"></i><span>SOC ${soc}%</span><b>${v===null?'—':fmtVal(v)+' kW'}</b></div>
    <div class="tr"><i style="background:transparent"></i><span>${tr('battSessions')}</span><b>${g.sessions}</b></div>`);
}
function hoverEff(ch,g,x,y,e){
  if(x<g.padL||x>g.padL+g.w||y<g.padT||y>g.padT+g.h){ clearOverlay(ch); return; }
  const v=(x-g.padL)/g.w*g.xMax;
  let best=null, bd=1e9;
  for(const p of g.pts){ const d=Math.abs(p.v-v); if(d<bd){ bd=d; best=p; } }
  if(!best || bd>10){ clearOverlay(ch); return; }
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(g.dpr,0,0,g.dpr,0,0);
  octx.clearRect(0,0,g.W,g.H);
  const px=g.X(best.v), py=g.Y(best.whkm);
  octx.strokeStyle='rgba(255,255,255,.3)'; octx.setLineDash([4,4]);
  octx.beginPath(); octx.moveTo(px,g.padT); octx.lineTo(px,g.padT+g.h); octx.stroke();
  octx.setLineDash([]);
  octx.beginPath(); octx.arc(px,py,4.5,0,Math.PI*2);
  octx.fillStyle='#f9c74f'; octx.fill();
  placeTip(e.clientX,e.clientY,`<div class="tt">${tr('tEff')}</div>
    <div class="tr"><i style="background:#f9c74f"></i><span>${Math.round(best.v-5)}–${Math.round(best.v+5)} km/h</span><b>${Math.round(best.whkm)} Wh/km</b></div>
    <div class="tr"><i style="background:transparent"></i><span>${tr('kDist')}</span><b>${fmtVal(best.dist/1000)} km</b></div>`);
}
function hoverHeat(ch,g,x,y,e){
  if(x<g.padL||x>g.padL+g.cw*24||y<g.padT||y>g.padT+g.chh*7){ clearOverlay(ch); return; }
  const col=clamp(Math.floor((x-g.padL)/g.cw),0,23);
  const row=clamp(Math.floor((y-g.padT)/g.chh),0,6);
  const v=g.cells[row][col];
  const octx=ch.overlay.getContext('2d');
  octx.setTransform(g.dpr,0,0,g.dpr,0,0);
  octx.clearRect(0,0,g.W,g.H);
  octx.strokeStyle='#fff'; octx.lineWidth=1.5;
  octx.strokeRect(g.padL+col*g.cw+0.5,g.padT+row*g.chh+0.5,Math.max(1,g.cw-1),Math.max(1,g.chh-1));
  const dt=new Date(2024,0,1+row);
  const wd=dt.toLocaleDateString(LOCALE[lang],{weekday:'long'});
  placeTip(e.clientX,e.clientY,`<div class="tt">${tr('tHeat')}</div>
    <div class="tr"><i style="background:#5ea8ff"></i><span>${wd} ${pad2(col)}:00–${pad2(col)}:59</span><b>${v>0?fmtDur(v):'—'}</b></div>`);
}
function onHover(ch,e){
  const g=ch.geo;
  if(!g || !data.rows.length) return;
  const rect=ch.overlay.getBoundingClientRect();
  const x=e.clientX-rect.left, y=e.clientY-rect.top;
  if(g.kind==='radar') return hoverRadar(ch,g,x,y,e);
  if(g.kind==='gg') return hoverGg(ch,g,x,y,e);
  if(g.kind==='charge') return hoverCharge(ch,g,x,y,e);
  if(g.kind==='eff') return hoverEff(ch,g,x,y,e);
  if(g.kind==='heat') return hoverHeat(ch,g,x,y,e);
  if(x<g.padL || x>g.padL+g.w || y<g.padT || y>g.padT+g.h){ clearOverlay(ch); return; }

  const octx=ch.overlay.getContext('2d');
  const dpr=g.dpr;
  octx.setTransform(dpr,0,0,dpr,0,0);
  octx.clearRect(0,0,g.W,g.H);

  const t=g.map ? g.map.inverse(x) : g.t0+(x-g.padL)/g.w*(g.t1-g.t0);
  const idx=nearestIndex(t);
  const r=data.rows[idx];
  if(!r || r.t<g.t0 || r.t>g.t1){ clearOverlay(ch); return; }

  const px=g.map ? g.map.X(r.t) : g.padL+(r.t-g.t0)/(g.t1-g.t0)*g.w;
  octx.strokeStyle='rgba(255,255,255,.35)';
  octx.setLineDash([4,4]);
  octx.beginPath(); octx.moveTo(px,g.padT); octx.lineTo(px,g.padT+g.h); octx.stroke();
  octx.setLineDash([]);

  let html=`<div class="tt">${fmtFull(r.t)}</div>`;

  if(g.kind==='line'){
    const Y=(v,axis)=>{
      const e=(axis==='right'&&g.re)?g.re:g.le;
      return g.padT+g.h-(v-e[0])/(e[1]-e[0])*g.h;
    };
    for(const s of ch.spec.series){
      if(ch.hidden.has(s.key)) continue;
      const v=r[s.key];
      const has=v!==null&&v!==undefined&&isFinite(v);
      if(has){
        const axis=s.axis==='right'?'right':'left';
        const cy=Y(v,axis);
        octx.beginPath(); octx.arc(px,cy,3.4,0,Math.PI*2);
        octx.fillStyle=s.color; octx.fill();
        octx.lineWidth=1.5; octx.strokeStyle='#0b1020'; octx.stroke();
      }
      html+=`<div class="tr"><i style="background:${s.color}"></i><span>${s.label}</span><b>${has?fmtVal(v):'—'}${s.unit?' '+s.unit:''}</b></div>`;
    }
  } else if(g.kind==='bar'){
    const bi=clamp(Math.floor((x-g.padL)/g.w*g.BINS),0,g.BINS-1);
    const pct=g.pcts[bi], sec=g.weights[bi];
    const a=bi*g.STEP, b=a+g.STEP;
    html+=`<div class="tr"><i style="background:#4cc9f0"></i><span>${a}–${b} km/h</span><b>${pct.toFixed(1)}%</b></div>`;
    html+=`<div class="tr"><i style="background:transparent"></i><span>${tr('hDuration')}</span><b>${fmtDur(sec)}</b></div>`;
  } else if(g.kind==='bands'){
    for(const lane of ch.spec.lanes){
      if(ch.hidden.has(lane.key)) continue;
      const v=r[lane.key];
      const on=v!==null&&v!==undefined&&v>0;
      html+=`<div class="tr"><i style="background:${lane.color}"></i><span>${lane.label}</span><b>${on?tr('open'):tr('closed')}</b></div>`;
    }
  }
  placeTip(e.clientX,e.clientY,html);
}

/* ================= 区间统计 ================= */
function computeStats(){
  const [t0,t1]=state.range;
  const rows=data.rows;
  const i0=lowerBound(rows,t0), i1=upperBound(rows,t1)-1;
  const s={
    n:0, spanS:Math.max(0,t1-t0), dataS:0, distM:0, movingS:0, maxSpeed:0,
    disKWh:0, regKWh:0, chgKWh:0, chgS:0, idleKWh:0,
    socStart:null, socEnd:null, rangeStart:null, rangeEnd:null,
    battTMax:-Infinity, battTMin:Infinity,
    chargeSessions:0, moveSessions:0
  };
  if(i1<i0) return s;
  s.n=i1-i0+1;
  let prev=null, lastChg=null, lastMove=null;
  for(let i=i0;i<=i1;i++){
    const r=rows[i];
    if(prev){
      const dt=r.t-prev.t;
      if(dt>0 && dt<=(data.gap||GAP)){
        s.dataS+=dt;
        const v0=prev.speed, v1=r.speed;
        const vv = (v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined) ? (v0+v1)/2
                 : (v0!==null&&v0!==undefined) ? v0
                 : (v1!==null&&v1!==undefined) ? v1 : null;
        if(vv!==null){
          s.distM += vv/3.6*dt;
          if(vv>=1) s.movingS+=dt;
          if(vv>s.maxSpeed) s.maxSpeed=vv;
        }
        const p0=prev.power, p1=r.power;
        const pp = (p0!==null&&p0!==undefined&&p1!==null&&p1!==undefined) ? (p0+p1)/2
                 : (p0!==null&&p0!==undefined) ? p0
                 : (p1!==null&&p1!==undefined) ? p1 : null;
        if(pp!==null){
          const charging=((prev.chrgPwr!==null&&prev.chrgPwr!==undefined&&prev.chrgPwr>0.5) ||
                          (r.chrgPwr!==null&&r.chrgPwr!==undefined&&r.chrgPwr>0.5));
          const moving=(vv!==null&&vv>=1);
          if(charging){
            s.chgS+=dt;
            if(pp<0) s.chgKWh += -pp*dt/3600;
          } else if(pp>0){
            if(moving) s.disKWh += pp*dt/3600; else s.idleKWh += pp*dt/3600;
          } else if(moving){
            s.regKWh += -pp*dt/3600;
          }
        }
      }
    }
    if(r.soc!==null&&r.soc!==undefined){ if(s.socStart===null)s.socStart=r.soc; s.socEnd=r.soc; }
    if(r.range!==null&&r.range!==undefined){ if(s.rangeStart===null)s.rangeStart=r.range; s.rangeEnd=r.range; }
    if(r.tMax!==null&&r.tMax!==undefined&&r.tMax>s.battTMax) s.battTMax=r.tMax;
    if(r.tMin!==null&&r.tMin!==undefined&&r.tMin<s.battTMin) s.battTMin=r.tMin;
    if(r.chrgPwr!==null&&r.chrgPwr!==undefined&&r.chrgPwr>0.5){
      if(lastChg===null || r.t-lastChg>180) s.chargeSessions++;
      lastChg=r.t;
    }
    if(r.speed!==null&&r.speed!==undefined&&r.speed>=1){
      if(lastMove===null || r.t-lastMove>180) s.moveSessions++;
      lastMove=r.t;
    }
    prev=r;
  }
  return s;
}

function kpiHTML(k,v,u,sub){
  return `<div class="kpi"><div class="k">${k}</div><div class="v">${v}${u?`<small>${u}</small>`:''}</div>${sub?`<div class="s">${sub}</div>`:''}</div>`;
}

function renderKPIs(){
  if(!data.rows.length){ $('#kpis').innerHTML=''; return; }
  const s=computeStats();
  const distKm=s.distM/1000;
  const net=s.disKWh-s.regKWh;
  const eff=distKm>0.02 ? net*1000/distKm : null;
  const avg=s.movingS>0 ? distKm/(s.movingS/3600) : null;
  const socTxt=(s.socStart!==null&&s.socEnd!==null) ? `${fmtVal(s.socStart)}% → ${fmtVal(s.socEnd)}%` : '—';
  const socSub=(s.socStart!==null&&s.socEnd!==null) ? tr('sSocChange',{v:fmtVal(s.socEnd-s.socStart)}) : '';
  const rangeTxt=(s.rangeStart!==null&&s.rangeEnd!==null) ? `${fmtVal(s.rangeStart)} → ${fmtVal(s.rangeEnd)}` : '—';
  const rangeSub=(s.rangeStart!==null&&s.rangeEnd!==null) ? tr('sRangeChange',{v:fmtVal(s.rangeEnd-s.rangeStart)}) : '';
  const tempTxt=isFinite(s.battTMin)&&isFinite(s.battTMax) ? `${fmtVal(s.battTMin)}–${fmtVal(s.battTMax)}` : '—';

  const items=[
    kpiHTML(tr('kDist'), fmtVal(distKm), 'km', tr('sTrips',{n:s.moveSessions})),
    kpiHTML(tr('kDriveTime'), fmtDur(s.movingS), '', tr('sCoverage',{d:fmtDur(s.dataS)})),
    kpiHTML(tr('kAvgSpeed'), avg===null?'—':fmtVal(avg), 'km/h', tr('sMovingOnly')),
    kpiHTML(tr('kMaxSpeed'), s.maxSpeed>0?fmtVal(s.maxSpeed):'—', 'km/h', ''),
    kpiHTML(tr('kNetEnergy'), fmtVal(net), 'kWh', tr('sDischarge',{a:fmtVal(s.disKWh),b:fmtVal(s.regKWh)})),
    kpiHTML(tr('kConsumption'), eff===null?'—':Math.round(eff), 'Wh/km', tr('sNetPerDist')),
    kpiHTML(tr('kRegen'), fmtVal(s.regKWh), 'kWh', ''),
    kpiHTML(tr('kCharged'), fmtVal(s.chgKWh), 'kWh', tr('sChargeSessions',{d:fmtDur(s.chgS),n:s.chargeSessions})),
    kpiHTML(tr('kSoc'), socTxt, '', socSub),
    kpiHTML(tr('kRange'), rangeTxt, 'km', rangeSub),
    kpiHTML(tr('kBattTemp'), tempTxt, '°C', tr('sTempRange')),
    kpiHTML(tr('kCoverage'), fmtDur(s.dataS), '', tr('sSpan',{d:fmtDur(s.spanS)}))
  ];
  $('#kpis').innerHTML=items.join('');
}

/* ================= 概览时间条 ================= */
const ov=$('#overview');
let ovGeo=null;

function timeAtPx(x){
  const g=ovGeo; if(!g) return data.min;
  return g.t0 + clamp((x-g.padL)/g.w,0,1)*(g.t1-g.t0);
}
function pxAtTime(t){
  const g=ovGeo; if(!g) return 0;
  return g.padL + (t-g.t0)/(g.t1-g.t0)*g.w;
}

function renderOverview(){
  if(!data.rows.length) return;
  const wrap=ov.parentElement;
  const W=wrap.clientWidth, H=wrap.clientHeight;
  if(W<24 || H<24) return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  ov.width=Math.round(W*dpr); ov.height=Math.round(H*dpr);
  ov.style.width=W+'px'; ov.style.height=H+'px';
  const ctx=ov.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);

  const padL=8,padR=8,padT=6,padB=16;
  const w=Math.max(1,W-padL-padR), h=Math.max(1,H-padT-padB);
  const t0=data.min,t1=data.max;
  const X=t=>padL+(t-t0)/(t1-t0)*w;

  ctx.fillStyle='#0a1226'; ctx.fillRect(0,0,W,H);

  for(const s of data.sessions){
    ctx.fillStyle='rgba(94,168,255,.075)';
    ctx.fillRect(X(s.a),padT,Math.max(1,X(s.b)-X(s.a)),h);
  }

  let vmax=10;
  const stride=Math.max(1,Math.floor(data.rows.length/(w*2)));
  for(let i=0;i<data.rows.length;i+=stride){
    const v=data.rows[i].speed;
    if(v!==null&&v!==undefined&&v>vmax) vmax=v;
  }
  vmax*=1.12;
  const Y=v=>padT+h-(v/vmax)*h;

  ctx.beginPath();
  let started=false, prevT=null;
  for(let i=0;i<data.rows.length;i+=stride){
    const r=data.rows[i];
    if(r.speed===null||r.speed===undefined || (prevT!==null && r.t-prevT>(data.gap||GAP))){ started=false; prevT=r.t; continue; }
    const x=X(r.t), y=Y(r.speed);
    if(!started){ ctx.moveTo(x,y); started=true; } else ctx.lineTo(x,y);
    prevT=r.t;
  }
  ctx.strokeStyle='rgba(76,201,240,.85)'; ctx.lineWidth=1.2; ctx.stroke();

  ctx.strokeStyle='rgba(255,255,255,.08)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(padL,padT+h); ctx.lineTo(padL+w,padT+h); ctx.stroke();

  // 选区
  const [a,b]=state.range;
  const xa=clamp(X(a),padL,padL+w), xb=clamp(X(b),padL,padL+w);
  ctx.fillStyle='rgba(4,8,18,.62)';
  ctx.fillRect(padL,padT,Math.max(0,xa-padL),h);
  ctx.fillRect(xb,padT,Math.max(0,padL+w-xb),h);
  ctx.strokeStyle='#5ea8ff'; ctx.lineWidth=1.4;
  ctx.strokeRect(xa+0.5,padT+0.5,Math.max(1,xb-xa-1),h-1);
  ctx.fillStyle='#5ea8ff';
  for(const x of [xa,xb]){
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(x-3,padT+h/2-12,6,24,3);
    else ctx.rect(x-3,padT+h/2-12,6,24);
    ctx.fill();
  }

  ctx.font='9.5px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';
  ctx.fillStyle='#5f6f96'; ctx.textBaseline='top'; ctx.textAlign='left';
  ctx.fillText(fmtHM(data.min),padL,padT+h+3);
  ctx.textAlign='right';
  ctx.fillText(fmtHM(data.max),padL+w,padT+h+3);

  ovGeo={padL,padR,padT,padB,w,h,t0,t1,dpr,W,H};
}

ov.addEventListener('pointerdown',e=>{
  if(!ovGeo) return;
  const rect=ov.getBoundingClientRect();
  const x=e.clientX-rect.left;
  const g=ovGeo;
  const [a,b]=state.range;
  const xa=pxAtTime(a), xb=pxAtTime(b);
  let mode;
  if(Math.abs(x-xa)<=9) mode='l';
  else if(Math.abs(x-xb)<=9) mode='r';
  else if(x>xa&&x<xb) mode='move';
  else mode='new';
  state.drag={mode,x0:x,range:[a,b],anchorT:timeAtPx(x),moved:false};
  ov.setPointerCapture(e.pointerId);
});

ov.addEventListener('pointermove',e=>{
  const d=state.drag;
  if(!d || !ovGeo) return;
  const rect=ov.getBoundingClientRect();
  const x=e.clientX-rect.left;
  if(!d.moved && Math.abs(x-d.x0)<3) return;
  d.moved=true;
  const t=timeAtPx(x);
  const [a0,b0]=d.range;
  if(d.mode==='new'){
    let a=Math.min(d.anchorT,t), b=Math.max(d.anchorT,t);
    if(b-a<30){ if(t>=d.anchorT) b=a+30; else a=b-30; }
    setRange(a,b);
  } else if(d.mode==='l'){
    setRange(Math.min(t,b0-30),b0);
  } else if(d.mode==='r'){
    setRange(a0,Math.max(t,a0+30));
  } else if(d.mode==='move'){
    const dt=t-d.anchorT;
    let a=a0+dt, b=b0+dt;
    if(a<data.min){ b+=data.min-a; a=data.min; }
    if(b>data.max){ a-=b-data.max; b=data.max; }
    setRange(a,b);
  }
});

window.addEventListener('pointerup',()=>{ state.drag=null; });
ov.addEventListener('dblclick',()=>{ if(data.rows.length){ state.range=[data.min,data.max]; scheduleRender(); } });

let rafPending=false;
function scheduleRender(){
  if(rafPending) return;
  rafPending=true;
  requestAnimationFrame(()=>{
    rafPending=false;
    renderOverview();
    updateRangeLabel();
    renderActivePage();
  });
}

function setRange(a,b){
  if(!data.rows.length) return;
  const minSpan=30;
  a=clamp(a,data.min,data.max);
  b=clamp(b,data.min,data.max);
  if(b-a<minSpan){
    if(b+minSpan<=data.max) b=a+minSpan;
    else { b=data.max; a=Math.max(data.min,b-minSpan); }
  }
  state.range=[a,b];
  scheduleRender();
}

function movingInRange(a,b){
  const rows=data.rows;
  const i0=lowerBound(rows,a), i1=upperBound(rows,b)-1;
  let mv=0;
  for(let i=i0;i<i1;i++){
    const dt=rows[i+1].t-rows[i].t;
    if(dt<=0 || dt>(data.gap||GAP)) continue;
    const v0=rows[i].speed, v1=rows[i+1].speed;
    const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
           :(v0!==null&&v0!==undefined)?v0
           :(v1!==null&&v1!==undefined)?v1:null;
    if(vv!==null && vv>=1) mv+=dt;
  }
  return mv;
}

function updateRangeLabel(){
  const [a,b]=state.range;
  const el=$('#rangeText');
  if(!el) return;
  const mv=movingInRange(a,b);
  const extra=mv>=1 ? `<span class="muted"> · ${tr('driveShort')} ${fmtDur(mv)}</span>` : '';
  el.innerHTML=`${fmtFull(a)}<span class="arrow">→</span>${fmtFull(b)}<span class="muted"> · ${fmtDur(b-a)}</span>${extra}`;
}

/* ================= 快捷时段 ================= */
function buildQuickJumps(){
  const box=$('#quickJumps');
  box.innerHTML='';
  if(!data.rows.length) return;

  function group(label){
    const g=document.createElement('div');
    g.className='qgroup';
    if(label){
      const l=document.createElement('span');
      l.className='glabel'; l.textContent=label;
      g.appendChild(l);
    }
    box.appendChild(g);
    return g;
  }
  function add(host,label,a,b,extraClass){
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='qbtn'+(extraClass?' '+extraClass:'');
    btn.textContent=label;
    btn.addEventListener('click',()=>setRange(a,b));
    host.appendChild(btn);
    return btn;
  }

  add(group(''),tr('all'),data.min,data.max);

  // 按天：标出当天真正行驶了多久，避免“选了整天但驾驶页是空的”的困惑
  const gDay=group(tr('groupDate'));
  const days=new Map();
  for(const r of data.rows){
    const d=fmtDay(r.t);
    if(!days.has(d)) days.set(d,{a:r.t,b:r.t,moveS:0,prev:null});
    const x=days.get(d);
    x.b=r.t;
    if(x.prev){
      const dt=r.t-x.prev.t;
      if(dt>0 && dt<=(data.gap||GAP)){
        const v0=x.prev.speed, v1=r.speed;
        const vv=(v0!==null&&v0!==undefined&&v1!==null&&v1!==undefined)?(v0+v1)/2
               :(v0!==null&&v0!==undefined)?v0
               :(v1!==null&&v1!==undefined)?v1:null;
        if(vv!==null && vv>=1) x.moveS+=dt;
      }
    }
    x.prev=r;
  }
  for(const [d,span] of days){
    const dt=new Date(d+'T00:00:00');
    const day=dt.toLocaleDateString(LOCALE[lang],{month:'2-digit',day:'2-digit'});
    if(span.moveS>=1) add(gDay,`${day} · 🚗 ${fmtDur(span.moveS)}`,span.a,span.b);
    else add(gDay,day,span.a,span.b,'dim');
  }

  const gTrip=group(tr('groupTrip'));
  const sessions=[]; let cur=null, prev=null;
  for(const r of data.rows){
    if(!cur || r.t-prev.t>(data.gap||GAP)){ cur={a:r.t,b:r.t,rows:[]}; sessions.push(cur); }
    cur.b=r.t; cur.rows.push(r); prev=r;
  }
  let driveCount=0, chgCount=0;
  for(const s of sessions){
    if(s.rows.length<20) continue;
    let moving=false, charging=false;
    for(const r of s.rows){
      if(r.speed!==null&&r.speed!==undefined&&r.speed>=1) moving=true;
      if(r.chrgPwr!==null&&r.chrgPwr!==undefined&&r.chrgPwr>0.5) charging=true;
      if(moving&&charging) break;
    }
    if(charging && chgCount<8){ add(gTrip,'⚡ '+fmtSession(s.a),s.a,s.b); chgCount++; }
    else if(moving && driveCount<10){ add(gTrip,'🚗 '+fmtSession(s.a),s.a,s.b); driveCount++; }
  }
}

/* ================= 页面渲染 ================= */
function renderActivePage(){
  if(!data.rows.length) return;
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+state.tab));
  const kp=$('#kpis');
  kp.hidden = state.tab!=='dash';
  if(state.tab==='dash') renderKPIs();
  if(state.tab==='insight') renderBatteryCard();
  if(state.tab==='replay'){ setupReplay(); if(state.replayView==='3d') activateReplay3D(); else drawReplay(); }
  else { pauseReplay(); if(window.Replay3D) Replay3D.setActive(false); }
  updateDriveNote();
  for(const ch of state.charts.values()){
    if(ch.spec.page===state.tab) renderChart(ch);
  }
}

$('#compressToggle').addEventListener('change',e=>{
  state.compress=e.target.checked;
  renderActivePage();
});

$('#tabs').addEventListener('click',e=>{
  const btn=e.target.closest('button[data-tab]');
  if(!btn) return;
  state.tab=btn.dataset.tab;
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b===btn));
  requestAnimationFrame(renderActivePage);
});

let resizeT=null;
window.addEventListener('resize',()=>{
  clearTimeout(resizeT);
  resizeT=setTimeout(()=>{ renderOverview(); renderActivePage(); },120);
});

/* ================= 元信息 / 文件状态 ================= */
const TYPES=['operation','energy','status'];
const TYPE_KEY={operation:'typeOperation',energy:'typeEnergy',status:'typeStatus'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function updateMeta(){
  if(!data.rows.length) return;
  const bits=[];
  if(data.vins.size) bits.push([...data.vins].join(', '));
  if(data.models.size) bits.push([...data.models].join(', '));
  bits.push(`${fmtInt(data.rows.length)} ${tr('points')}`);
  bits.push(`${fmtSession(data.min)} → ${fmtSession(data.max)}`);
  const missing=TYPES.filter(k=>!data.fileInfo[k]);
  if(missing.length) bits.push(tr('missing',{list:missing.map(k=>tr(TYPE_KEY[k])).join(' / ')}));
  $('#metaLine').textContent=bits.join('  ·  ');
}

function updateFileChips(){
  const box=$('#fileChips');
  if(!box) return;
  box.innerHTML=TYPES.map(k=>{
    const list=FILES[k];
    if(list && list.length){
      const n=list.reduce((a,f)=>a+f.rows.length,0);
      const extra=list.length>1?` / ${list.length} ${tr('files')}`:'';
      return `<span class="chip ok">${tr(TYPE_KEY[k])} · ${fmtInt(n)} ${tr('rows')}${extra}</span>`;
    }
    return `<span class="chip bad">${tr(TYPE_KEY[k])} · ${tr('notImported')}</span>`;
  }).join('');
}

function renderDataInfo(){
  const el=document.getElementById('dataInfo');
  if(!el) return;
  const f=data.fileInfo;
  const fileLine=TYPES.map(k=>{
    return f[k]
      ? `<b>${tr(TYPE_KEY[k])}</b> ${fmtInt(f[k].n)} ${tr('rows')} <code>${f[k].names.map(esc).join('</code>, <code>')}</code>`
      : `<b>${tr(TYPE_KEY[k])}</b> ${tr('notImported')}`;
  }).join('<br>');
  el.innerHTML=`
    <div><b>${tr('vin')}</b> ${data.vins.size?[...data.vins].map(esc).join(', '):'—'} &nbsp;·&nbsp; <b>${tr('model')}</b> ${data.models.size?[...data.models].map(esc).join(', '):'—'}</div>
    <div>${fileLine}</div>
    <div><b>${tr('merged')}</b> ${fmtInt(data.rows.length)} ${tr('points')} · <b>${tr('coverage')}</b> ${fmtFull(data.min)} → ${fmtFull(data.max)}</div>
    <div class="hint" style="margin-top:6px">${tr('infoHint')}</div>
  `;
}

/* ================= 重新构建 ================= */
function rebuild(){
  buildData();
  if(!data.rows.length){ toast(tr('toastNoData')); return; }
  state.range=[data.min,data.max];
  buildCharts();
  updateMeta();
  updateFileChips();
  renderDataInfo();
  $('#landing').hidden=true;
  $('#app').hidden=false;
  buildQuickJumps();
  state.tab='dash';
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab==='dash'));
  requestAnimationFrame(()=>{
    renderOverview();
    updateRangeLabel();
    renderActivePage();
  });
}

function updateDriveNote(){
  const el=document.getElementById('driveNote');
  if(!el) return;
  if(!data.rows.length){ el.hidden=true; return; }
  const st=computeStats();
  if(st.movingS<60){
    el.hidden=false;
    el.innerHTML=tr('driveNote',{d:fmtDur(st.movingS)});
  } else {
    el.hidden=true;
  }
}

/* ================= 文件导入 ================= */
function addDataset(type,name,rows,meta){
  const list=FILES[type];
  const entry={name,rows,...(meta||{})};
  const i=list.findIndex(d=>d.name===name);
  if(i>=0) list[i]=entry; else list.push(entry);
}

async function handleFileList(list){
  const files=[...list].filter(f=>/\.csv$/i.test(f.name) || f.type==='text/csv');
  if(!files.length){ toast(tr('toastChoose')); return; }
  showLoading(true);
  let added=0;
  try{
    for(const f of files){
      const text=await f.text();
      const rows=parseCSV(text);
      const info=analyzeFile(f.name,rows);
      if(!info){ toast(tr('toastUnrecognized',{name:f.name})); continue; }
      for(const t of info.types){
        addDataset(t.type,f.name,rows,{timeCol:info.timeCol,vinCol:info.vinCol,modelCol:info.modelCol,cols:t.cols,scales:t.scales});
        added++;
      }
    }
    if(!added){ toast(tr('toastNoUsable')); return; }
    if(!FILES.operation.length && !FILES.energy.length){ toast(tr('toastMissing')); }
    rebuild();
    if(added) toast(tr('toastLoaded',{n:added}));
  }catch(err){
    console.error(err);
    toast(tr('toastParse',{msg:(err && err.message ? err.message : err)}));
  }finally{
    showLoading(false);
    $('#fileInput').value='';
  }
}

/* 样例数据：按需加载打包脚本，file:// 离线也能用 */
function loadSampleBundle(){
  if(window.__XPENG_SAMPLE_DATA && window.__XPENG_SAMPLE_DATA.files) return Promise.resolve(window.__XPENG_SAMPLE_DATA);
  return new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='sample-data/sample-bundle.js';
    s.async=true;
    s.onload=()=>{
      if(window.__XPENG_SAMPLE_DATA && window.__XPENG_SAMPLE_DATA.files) resolve(window.__XPENG_SAMPLE_DATA);
      else reject(new Error('Sample bundle did not initialize'));
    };
    s.onerror=()=>reject(new Error('Failed to load sample bundle'));
    document.head.appendChild(s);
  });
}

$('#langSel').addEventListener('change',e=>setLang(e.target.value));

$('#exportBtn').addEventListener('click',exportCSV);
$('#openBtn').addEventListener('click',()=>$('#fileInput').click());
$('#pickBtn').addEventListener('click',()=>$('#fileInput').click());
$('#fileInput').addEventListener('change',e=>handleFileList(e.target.files));

const sampleBtn=$('#sampleBtn');
if(sampleBtn) sampleBtn.addEventListener('click', async ()=>{
  if(sampleBtn.disabled) return;
  sampleBtn.disabled=true;
  sampleBtn.textContent=tr('sampleLoading');
  try{
    const bundle=await loadSampleBundle();
    const files=bundle.files.map(f=>new File([f.text], f.name, {type:'text/csv'}));
    await handleFileList(files);
  }catch(err){
    console.error(err);
    toast(tr('sampleError'));
  }finally{
    sampleBtn.disabled=false;
    sampleBtn.textContent=tr('sampleBtn');
  }
});

['dragenter','dragover'].forEach(ev=>{
  window.addEventListener(ev,e=>{
    e.preventDefault();
    const d=$('#drop'); if(d) d.classList.add('hover');
  });
});
['dragleave','drop'].forEach(ev=>{
  window.addEventListener(ev,e=>{
    e.preventDefault();
    const d=$('#drop'); if(d) d.classList.remove('hover');
  });
});
window.addEventListener('drop',e=>{
  if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length){
    handleFileList(e.dataTransfer.files);
  }
});

/* ================= 对外测试 / 自动化接口 ================= */
window.__xpeng={
  state, data, FILES, I18N, gearName, replayTrace,
  get lang(){ return lang; },
  setLang,
  async loadTexts(arr){
    for(const item of arr){
      const rows=parseCSV(item.text);
      const info=analyzeFile(item.name,rows);
      if(!info) continue;
      for(const t of info.types){
        addDataset(t.type,item.name,rows,{timeCol:info.timeCol,vinCol:info.vinCol,modelCol:info.modelCol,cols:t.cols,scales:t.scales});
      }
    }
    rebuild();
    return data.rows.length;
  },
  stats:computeStats,
  scores:insightScores,
  sample:sampleRow,
  replay,
  csv:buildCSV,
  setRange
};

/* ================= 初始化 ================= */
applyStaticI18n();
updateFileChips();

})();
