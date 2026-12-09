# XPENG Driving Dashboard

**Languages:** [English](#english) · [Français](#français) · [中文](#中文)

## English

A front-end-only dashboard for driving-data exports, with a **Chinese / English / French** interface (English by default). No build step: plain HTML, CSS and JavaScript.

Open `index.html`, drop in the CSV files exported by your vehicle, and explore. No server, no install, no internet connection needed. Everything is parsed locally in your browser and **never uploaded anywhere**. No data handy? Click **Try sample data** to load a desensitized one-day sample (23.3 km, max 94 km/h).

## Features

- **Automatic CSV detection**: driving, energy and body-status files. Several files can be imported at once and are merged by timestamp.
- **Three chart pages plus an overview**:
  - Overview: distance, driving time, average/max speed, net energy, consumption per 100 km, regenerated energy, charged energy, SOC, range, battery temperature, data coverage.
  - Driving: speed, acceleration, steering angle, pedals, gear, odometer.
  - Energy: SOC/range, voltage/current, battery/charging power, battery temperature, motor speed/torque.
  - Body: door and trunk open intervals, four tire pressures.
- **Draggable time-range bar**: drag a new selection, drag either handle, drag the middle to move, double-click to reset. Quick buttons for days, trips and charging sessions.
- **Compress gaps**: when only a few hours are recorded over several days, long gaps are compressed by default so the charts stay readable. Turn it off for a true time axis.
- **Hover crosshair with values**; click a legend item to hide/show a series.
- **Automatic data cleaning**: sentinel values such as `255`, `1023`, `701.25`, `1638.3` and `215` are filtered out; distance is integrated from speed; gaps longer than an adaptive threshold (3 minutes by default, relaxed for sparse data) break the line and are excluded from statistics.
- **Built for more than one model**: columns are detected from headers, not hard-coded names.
- **Insights page**: driving-fingerprint radar, g-g diagram, charging curve, consumption by speed, weekday × hour usage heatmap, cell-temperature spread and a battery-health card (estimated usable capacity, charging losses, charging-session table).
- **3D replay**: switch the Replay tab from **2D** to **3D**. The same trip is rendered in a Three.js scene: road, guardrails, terrain and trees are generated from the recorded trajectory; the sun and moon follow the replay time in your local timezone; weather is stable per date (or chosen manually) and low beams switch on at night. A pelican cyclist leans into corners, turns the handlebar with the steering wheel and pedals with speed. The camera trails the car and swings to the outside of bends — drag to orbit, scroll to zoom. The 3D view follows the dashboard language and ships with a local copy of Three.js, so it works offline.
- **Replay tab**: a cockpit-style forward view. The road is rebuilt from the recorded trajectory (lateral g-force + speed), so it bends like the real drive, with a synchronized speed gauge, steering wheel, accelerator/brake percentages, g-meter and a speed profile of the whole trip. A traffic light turns amber while braking, red when stopped and green before pulling away. Pick any driving session, play/pause, seek, and choose 1×–50× speed (fullscreen supported).
- **Export**: download any chart as PNG, or the current range metrics, driving sessions and charging sessions as CSV.

## Supported data

- Time column: `timer`, `timestamp`, `time`, `collect_time`, `ts`, etc. Seconds, milliseconds, microseconds or nanoseconds, as well as ISO / `YYYY-MM-DD HH:mm:ss` text timestamps.
- Vehicle info: `vin`, `vmodel` (optional).
- Common field names are matched, for example `esp_vehspd` or `vehicle_speed`, `bms_battvolt` or `battery_voltage`, `ldcu_bms_soc_disp` or `soc`, `ldcu_tpmsprfl` or `tire pressure FL`.
- Comma, semicolon and tab delimiters are supported, as are decimal commas.
- Units are normalized when possible: SOC `0.46 → 46%`, tire pressure psi/bar → kPa, voltage mV → V, power W → kW.
- Same-name files replace each other; different files are merged and de-duplicated by `vin + timestamp`.

## Usage

### Locally

1. Download the folder: `index.html`, `styles.css`, `app.js`, `replay3d.html`, `replay3d.js`, `three.min.js` and `sample-data/` (the last is only needed for the built-in sample).
2. Double-click `index.html` to open it in a browser.
3. Drop in the CSV files, click "Choose CSV files", or click "Try sample data".
4. Open the Replay tab and use the **2D / 3D** switch to change the view.

You can also host it on any static server or GitHub Pages.

### Get your data

Sign in to your XPENG account and download your driving data: <https://www.xpeng.com/data-act/my-data>

### GitHub Pages

1. Repository Settings → Pages.
2. Source: `Deploy from a branch`, branch `main`, folder `/ (root)`.
3. Open `https://<username>.github.io/xpeng-dashboard/`.

## Privacy

- All parsing, statistics and drawing happen in the browser. There is no backend and no request uploads data.
- This repository includes one desensitized sample in `sample-data/` (VIN/model columns removed, odometer rebased, date shifted). Do not commit CSVs containing a VIN to a public repository.
- The page is plain static files (`index.html`, `styles.css`, `app.js`, `replay3d.html`, `replay3d.js`, plus `sample-data/sample-bundle.js` for the sample button). The only third-party code is a local copy of Three.js (`three.min.js`, MIT) used by the 3D replay — there is no CDN and no network request.

## Development

There is no build step: edit `index.html` directly. All charts are drawn with the native Canvas API. The page exposes `window.__xpeng` (`state`, `data`, `FILES`, `loadTexts`, `stats`, `setRange`, `setLang`, `I18N`) for testing and automation.

---

## Français

Tableau de bord XPENG purement front-end, sans dépendance ni serveur, avec une interface en **chinois / anglais / français** (anglais par défaut). Aucune étape de build : HTML, CSS et JavaScript simples.

Ouvrez `index.html`, déposez les fichiers CSV exportés par votre véhicule et explorez. Aucun serveur, aucune installation, aucune connexion Internet nécessaire : tout est analysé localement dans votre navigateur et **rien n'est envoyé où que ce soit**. Pas de données sous la main ? Cliquez sur **Essayer des données d'exemple** pour charger une journée anonymisée (23,3 km, max 94 km/h).

### Fonctions

- Détection automatique des CSV de conduite, d'énergie et de carrosserie ; fusion par horodatage si plusieurs fichiers sont importés.
- Trois pages de graphiques plus une vue d'ensemble : distance, temps de conduite, vitesses, énergie nette, consommation, récupération, charge, SOC, autonomie, température batterie, couverture des données ; vitesse, accélération, volant, pédales, rapport, compteur ; SOC/autonomie, tension/courant, puissance, température, moteur ; portes, coffre et pression des pneus.
- Barre de période déplaçable : nouvelle sélection, poignées, déplacement du milieu, double-clic pour tout afficher, plus des boutons rapides par jour, trajet et recharge.
- Compression des lacunes (activée par défaut) pour les longues périodes sans données ; désactivable pour un axe temporel réel.
- Infobulles au survol et légendes cliquables.
- Nettoyage automatique : valeurs sentinelles (`255`, `1023`, `701.25`, `1638.3`, `215`) filtrées, distance intégrée depuis la vitesse, interruptions au-delà d'un seuil adaptatif (3 minutes par défaut) exclues des statistiques.
- Conçu pour plusieurs modèles : les colonnes sont détectées d'après les en-têtes.
- Page **Analyses** : empreinte de conduite (radar), diagramme g-g, courbe de charge, consommation selon la vitesse, carte d'utilisation jour × heure, écart de température des cellules et carte de santé batterie (capacité utile estimée, pertes de charge, tableau des sessions).
- **Relecture 3D** : dans l'onglet Relecture, basculez de **2D** à **3D**. Le même trajet est rendu dans une scène Three.js : route, glissières, terrain et arbres sont générés à partir de la trajectoire enregistrée ; le soleil et la lune suivent l'heure de relecture dans votre fuseau horaire ; la météo est stable pour une date donnée (ou choisie manuellement) et les feux de croisement s'allument la nuit. Un cycliste pélican se penche dans les virages, tourne le guidon avec le volant et pédale selon la vitesse. La caméra suit la voiture et s'écarte vers l'extérieur des courbes — faites glisser pour orbiter, molette pour zoomer. La vue 3D suit la langue du tableau de bord et embarque une copie locale de Three.js, donc elle fonctionne hors ligne.
- Onglet **Relecture** : vue cockpit vers l'avant. La route est reconstruite à partir de la trajectoire enregistrée (accélération latérale + vitesse), donc elle se courbe comme la conduite réelle, avec compteur de vitesse, volant, pourcentages accélérateur/frein, accéléromètre et profil de vitesse du trajet complet synchronisés. Un feu passe à l'orange au freinage, au rouge à l'arrêt et au vert avant de repartir. Choisissez une session, lecture/pause, déplacement, vitesse 1×–50× (plein écran disponible).
- **Export** : PNG de chaque graphique, ou CSV des indicateurs, trajets et sessions de charge de la période.

### Données prises en charge

Colonnes de temps : `timer`, `timestamp`, `time`, `collect_time`, `ts`, etc., en secondes, millisecondes, microsecondes ou nanosecondes, ou au format ISO / `YYYY-MM-DD HH:mm:ss`. Info véhicule : `vin`, `vmodel` (facultatif). Séparateurs virgule, point-virgule ou tabulation, virgule décimale acceptée. Unités normalisées quand c'est possible : SOC `0,46 → 46 %`, pression pneus psi/bar → kPa, tension mV → V, puissance W → kW.

### Utilisation

Téléchargez le dossier (`index.html`, `styles.css`, `app.js`, `replay3d.html`, `replay3d.js`, `three.min.js` et `sample-data/` pour l'exemple intégré), ouvrez `index.html` par double-clic, puis déposez les CSV ou cliquez sur **Essayer des données d'exemple** ; l'onglet Relecture propose le commutateur **2D / 3D**. Pour obtenir vos données, connectez-vous à votre compte XPENG : <https://www.xpeng.com/data-act/my-data>. Hébergement statique possible (GitHub Pages : Settings → Pages → branche `main`, dossier `/ (root)`).

### Confidentialité

Aucune donnée n'est publiée : tout reste dans le navigateur. Le dépôt contient un seul exemple anonymisé dans `sample-data/` (colonnes VIN/modèle supprimées, compteur remis à zéro, date décalée) ; ne validez pas de CSV contenant un VIN dans un dépôt public. Les fichiers sont statiques (`index.html`, `styles.css`, `app.js`, `replay3d.html`, `replay3d.js`, plus `sample-data/sample-bundle.js` pour le bouton d'exemple) ; le seul code tiers est une copie locale de Three.js (`three.min.js`, MIT) pour la relecture 3D, sans CDN ni requête réseau.

---

## 中文

纯前端的行车数据看板，支持 **中文 / English / Français** 三种界面语言（默认英文）。无需构建，直接是 HTML / CSS / JavaScript。

打开 `index.html`，把车辆导出的 CSV 拖进去即可。无需服务器、无需安装、无需联网，数据只在浏览器本地解析，**不会上传到任何地方**。手头没有数据？点「使用样例数据」即可自动加载一段脱敏的一天行程（23.3 km，最高 94 km/h）。

### 功能

- 自动识别驾驶操作、三电能量、车身状态三份 CSV；可一次导入多个文件，按时间戳合并。
- 三个图表页加概览：里程、行驶时长、平均/最高车速、净能耗、百公里电耗、回收、充电量、SOC、续航、电池温度、数据覆盖；车速、加速度、方向盘、踏板、挡位、总里程；电压电流、功率、温度、电机；车门、尾门、胎压。
- 可拖动的时间范围条：框选、拖两端、拖中间平移、双击恢复全部，并提供按天、行驶、充电的快捷按钮。
- 压缩无数据空档（默认开启），也可关闭以显示真实时间轴。
- 鼠标悬停十字线与数值提示，点击图例隐藏/显示曲线。
- 自动清洗：过滤 `255`、`1023`、`701.25`、`1638.3`、`215` 等哨兵值；里程由车速积分；超过自适应阈值（默认 3 分钟）的间隔视为断档，不连线、不计入统计。
- 不绑定车型：按表头识别列名，兼容不同字段命名和单位。
- **“洞察”页**：驾驶指纹雷达、g-g 图、充电曲线、能耗随车速、星期 × 小时用车热力图、电芯温差和电池健康卡片（估算可用容量、充电损耗、充电会话表）。
- **3D 回放**：在回放页用 **2D / 3D** 开关切换。同一段行程用 Three.js 场景呈现：道路、护栏、地形和树木都由真实轨迹生成；太阳/月亮按本机时区跟随回放时间；天气按日期稳定生成（也可手动选择），夜间自动开近光灯。鹈鹕骑手会随弯道倾倒、按方向盘角度转车把、随车速蹬车。镜头跟在车后，转弯时向弯外侧偏转——拖动可环绕视角，滚轮缩放。3D 视图跟随看板语言，并内置本地 Three.js，离线可用。
- **回放标签页**：座舱前视视角。前方道路由真实行车轨迹重建（横向 G 值 + 车速），因此会像实际驾驶一样弯曲、偏移，并有同步的车速表、方向盘、油门/刹车百分比、G 值仪和整段行程的速度曲线。红绿灯会在刹车时变黄、停稳时变红、起步前变绿。可选择任意行驶会话，播放/暂停、拖动进度、1×–50× 倍速，支持全屏。
- **导出**：单个图表导出 PNG，当前区间的指标、行程和充电会话导出 CSV。

### 支持的数据

时间列支持 `timer`、`timestamp`、`time`、`collect_time`、`ts` 等，支持秒/毫秒/微秒/纳秒时间戳以及 ISO、`YYYY-MM-DD HH:mm:ss` 文本时间。车辆信息支持 `vin`、`vmodel`（可选）。支持逗号、分号、制表符分隔和小数逗号。可自动换算 SOC 小数、胎压 psi/bar、电压 mV、功率 W 等单位。

### 使用

下载整个文件夹（`index.html`、`styles.css`、`app.js`、`replay3d.html`、`replay3d.js`、`three.min.js`），双击 `index.html` 打开，拖入 CSV；回放页可用 **2D / 3D** 开关切换视角。获取数据：登录小鹏账户 <https://www.xpeng.com/data-act/my-data>。也可以部署到任意静态服务器或 GitHub Pages（Settings → Pages → 分支 `main`，目录 `/ (root)`）。

### 隐私

所有解析、统计和绘图都在浏览器本地完成，没有后端，也不会上传数据。仓库不包含任何真实车辆数据；请勿把含 VIN 的 CSV 提交到公开仓库。页面由 `index.html`、`styles.css`、`app.js`、`replay3d.html`、`replay3d.js` 等静态文件组成；唯一的第三方代码是 3D 回放用的本地 Three.js（`three.min.js`，MIT），无 CDN、无网络请求。
