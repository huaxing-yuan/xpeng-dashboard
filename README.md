# XPENG Driving Dashboard · 小鹏行车数据看板 · Tableau de bord XPENG

单文件、纯前端的行车数据看板，支持 **中文 / English / Français** 三种界面语言。

打开 `index.html`，把车辆导出的 CSV 拖进去即可。无需服务器、无需安装、无需联网，数据只在浏览器本地解析，**不会上传到任何地方**。

## 功能

- **三份 CSV 自动识别**：驾驶操作、三电能量、车身状态；也可以一次导入多个文件，按时间戳合并。
- **三个图表页 + 概览**：
  - 概览：里程、行驶时长、平均/最高车速、净能耗、百公里电耗、回收、充电量、SOC、续航、电池温度、数据覆盖。
  - 驾驶：车速、加速度、方向盘转角、踏板、挡位、总里程。
  - 能量：SOC/续航、电压/电流、电池功率/充电功率、电池温度、电机转速/扭矩。
  - 车身：车门、尾门开启区间、四轮胎压。
- **可拖动的时间范围条**：框选、拖两端、拖中间平移、双击恢复全部；并附带按天、行驶段、充电段的快捷跳转。
- **压缩无数据空档**：7 天里只有几小时有记录时，默认把长间隔压缩，图表更好看；可随时关闭，回到真实时间轴。
- **鼠标悬停十字线与数值提示**，点击图例可隐藏/显示曲线。
- **自动清洗数据**：过滤 `255`、`1023`、`701.25`、`1638.3`、`215` 等无效哨兵值；里程由车速积分得到；间隔超过自适应阈值（默认 3 分钟，稀疏数据会自动放宽）视为断档，不连线、不计入统计。

## 支持的数据

页面不限于某一个车型，主要靠**表头字段**识别：

- 时间列：`timer`、`timestamp`、`time`、`collect_time`、`ts` 等，支持秒、毫秒、微秒/纳秒时间戳，以及 ISO / `YYYY-MM-DD HH:mm:ss` 文本时间。
- 车辆信息：`vin`、`vmodel`（可选）。
- 字段匹配常见命名（如 `esp_vehspd`、`vehicle_speed`、`bms_battvolt`、`battery_voltage`、`ldcu_bms_soc_disp`、`soc`、`ldcu_tpmsprfl`、`tire pressure FL` 等），并按范围/哨兵值过滤。

不同来源的 CSV 也可以混合导入：同名文件会替换，不同文件按 `vin + 时间戳` 去重合并。

## 使用

### 本地

1. 下载 `index.html`。
2. 双击在浏览器打开。
3. 拖入 CSV，或点击“选择 CSV 文件”。

也可以放到任意静态服务器 / GitHub Pages 上。

### 获取数据

登录小鹏账户下载行车数据：<https://www.xpeng.com/data-act/my-data>

### GitHub Pages

1. 仓库 Settings → Pages。
2. Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`。
3. 打开 `https://<用户名>.github.io/xpeng-dashboard/`。

## 隐私

- 所有解析、统计、绘图都在浏览器里完成，没有后端、没有请求上传数据。
- 仓库里不包含任何真实车辆数据；请勿把带 VIN 的 CSV 提交到公开仓库。
- 页面本身是静态 HTML，约 85 KB，无第三方依赖、无 CDN。

## English

Single-file, offline, dependency-free dashboard for XPENG driving data exports. Drop in the three CSVs (driving, energy, body status) and explore KPIs and charts. UI available in Chinese, English and French. Everything runs locally in the browser; no data is uploaded. Column detection is header-based, so other models and slightly different export formats work too.

## Français

Tableau de bord XPENG en un seul fichier HTML, sans dépendance ni serveur. Déposez les trois fichiers CSV (conduite, énergie, carrosserie) et explorez les indicateurs et graphiques. Interface en chinois, anglais et français. Tout est analysé localement dans le navigateur, aucune donnée n'est envoyée. La détection des colonnes se fait par les en-têtes, ce qui permet de prendre en charge d'autres modèles.

## 开发

没有构建步骤，直接编辑 `index.html` 即可。图表全部用原生 Canvas 绘制。页面暴露了 `window.__xpeng`（`state`、`data`、`FILES`、`loadTexts`、`stats`、`setRange`、`setLang`、`I18N`）便于自动化测试。
