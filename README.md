# 风岬纪行 · Windcape Chronicles

当前篇章为《潮音之城》（City of Tides）。

[打开在线游戏](https://d308ykj7g6xysi.cloudfront.net/)

## 网页版 1.7.0 · 海雨初霁

从出生点朝城门看，探索约 90 秒后海湾开始下雨。约 3 分 20 秒时，白天可以看到城堡上方的彩虹。天气按五分钟游玩时间循环，打开菜单或拍照时暂停。

- 按 Esc 或点齿轮，在「天气」中循环切换自动、海雨、雨霁和晴朗。浏览器会记住选择。
- 按 O 拍照时可以临时切换天气和天色。退出拍照会恢复探索时的设置。想直接看彩虹，可选「白昼」和「雨霁」。
- 在装有 Playwright 和 Chromium 的环境中运行 `python3 infra/weather.py local /tmp/windcape-weather`，检查天气、屋顶遮挡、拍照、进出店铺和低画质，并保存截图。运行 `python3 infra/audio.py local` 验证环境音、雨声和音乐。

## 网页版 1.6.0 · 风中花饰

在室外按 P 切到人物特写，按 1、2、3 切换角色，拖动镜头查看发束、发饰和肩甲。按 G 循环切换自然、欢笑、惊讶与眨眼，也可以在特写时打开操作指南切换表情。再按 P 回到探索视角并恢复自然表情。移动和转身会带动发束与衣摆。

按住或连续轻按 J，观察普攻图标旁的三枚菱形。第三段会打出「终奏」。在普攻结束前按 E 或 Q 可以接技能。切换角色会重新起手。

到主城商业街，靠近店门按 F 进店，走到右侧八音盒前按 F。依次在三家店听到《星露滴答》《蔷薇回旋》《麦浪归港》，用 1、2、3 或点击音符跟奏。可按 R 重听。演奏成功会点亮八音盒，亮灯状态保留至刷新网页。随时能玩，无需完成主线。

按 Esc 查看帧率、绘制调用与三角形统计。支持 WebGL2 计时扩展的浏览器还会显示最近一次有效的 GPU 渲染耗时。按不同画质和相同视角比较时，请一并记录设备、浏览器和分辨率。用 `python3 infra/polish.py local /tmp/polish` 检查角色特写、连击、行人和八音盒，需安装 Playwright 及 Chromium。已有 1.4.0 或 1.5.0 服务的站点只需运行 `bash infra/site.sh --web-only`。

## 网页版 1.4.0 · 星灯夜航

在室外按 Esc 将天色调到「星夜」。完成主线后按 L 打开旅行手记，选择「开启星灯夜航」。从城门沿白石桥向南，靠近金色风铃按 F。听完示范，用 1、2、3 或点击音符回应。按 R 可以重听，也可以选择「显示曲谱」。第三段结束后可观赏烟花，在手记里佩戴星灯或重玩。

按 O 进入拍照模式。拖动调整视角，滚轮变焦，按 Enter 导出无界面 PNG，Esc 退出。拍照时调整的天色和视角只影响本次拍照。Esc 设置中可单独关闭夜曲。

网页版源码包不含 Android 工程和 APK。已有站点先执行 `bash infra/service.sh` 更新存档接口，再执行 `bash infra/site.sh --web-only` 更新网页并保留下载目录。新建站点需另备下载文件才能使用原有二维码。

用 `python3 infra/festival.py local /tmp/night` 检查三段演奏、照片导出、读档与重玩，使用 `python3 infra/audio.py local` 检查夜曲、解谜时的淡出和音量开关。需安装 Playwright 和 Chromium。线上测试可将 local 换成站点 HTTPS 地址，需要创建及删除临时玩家的权限。

《风岬纪行》是中文 3D 单人冒险原型。请使用支持 WebGL 的浏览器和管理员开通的玩家账号，网页需要在线登录。若出现空白画面，请检查是否启用了图形加速。

1.3.0 将「未响的钟」「海上的回声」「归航」三段主线对话改为实时过场。按 F 或点按按钮推进。完成相应任务后，在室外按 L 或点开「旅行手记」，选择片名回看。回看不会改变任务进度或重复发奖。角色有说话口型，台词使用字幕。

网页默认开启精细画质，包含角色动态投影、湖面实时倒影、屏幕空间环境光遮蔽、特写景深、抗锯齿、柔光、轮廓描边和更高渲染分辨率。静止机位会复用湖面倒影，移动镜头时会更频繁地更新。按 Esc 或点击「操作指南」切换到流畅画质，可降低图形负载。Android 安装版首次启动使用流畅画质。流畅和自动两档会根据近期帧率和帧间隔动态调整渲染分辨率。操作指南内可查看近期帧率、帧间隔的第 95 百分位数（P95）和渲染尺寸，也可以切换晴昼和晚霞。画质与天色保存在本机。

音效默认开启。登录进入游戏后能听到短铃声，自动登录时请先点一下画面或按移动键，让浏览器允许播放声音。按 Esc 或打开「操作指南」切换「音效」，设置会保存在当前浏览器中。切到后台时游戏会暂停声音。

从山路下到桥面后，转动镜头可以看到湖上的帆船和岸边的灯塔。进入城内，穿过彩篷市集和钟台，再沿着彩窗建筑旁的小路绕到喷泉庭院。码头可以步行，船只仍为场景陈设。

走到商业街星露药坊、蔷薇花舍或金穗面包的摊位正前方，按 F 或点击互动提示进店。向前走近柜台可以和店主交谈，两段台词轮流播放。朝门口走到地毯末端，按 F 返回原位。街上也有三位可交谈的行人。在柜台按 R 可购买星露茶、蔷薇花环或晴果旅行包。自动存档记录入店前的街道位置，刷新后会回到街上。

沿着金色菱形标记下山，靠近守钟人阿禾，按 F 对话。完成主线后会解锁群岛传送点，可继续寻找八只宝箱。打开地图点选标记或地点列表以追踪目标。抵达地点或开启指定宝箱后恢复自动指引。按 Esc 可以查看存档状态。 主线完成后也可以在潮音钟下按 F 开启 90 秒试炼。队伍满血入场，技能就绪。挑战结束时恢复原状，仅保存个人最佳用时。

| 操作 | 按键 |
| --- | --- |
| 移动、疾跑 | WASD、Shift |
| 视角、缩放 | 拖动画面或方向键、滚轮 |
| 正面特写、恢复原视角 | P，触屏可在操作指南中切换 |
| 跳跃、滑翔 | 空格，腾空后再按一次 |
| 互动、对话、柜台购物 | F 互动或对话，R 打开商品页 |
| 切换伙伴 | 1、2、3 |
| 普攻、元素技、爆发 | 鼠标左键或 J（长按 J 连击）、E、Q |
| 地图、背包、手记、指南 | M、B、L、Esc |

敌人出招前会响一声，金圈逐渐扩大。身处红圈内时，在攻击落下前的最后 0.22 秒轻按 Shift 或手机上的疾跑键，可触发完美闪避，立即刷新当前角色的元素技。

陡坡上自动攀爬，入水后自动游泳。五秒内交替使用不同元素可触发额外伤害。澜音的爆发能恢复全队生命，背包里的晴果还能唤醒倒下的队友。触屏推荐横屏，左侧摇杆移动，拖动画面调整视角，点按头像切换队员。

## 玩家账号与在线存档

只有管理员能开通账号。请在项目根目录使用已配置 AWS CLI 的终端，指定部署 fengjia-base 的 AWS 账号和区域。需要读取 CloudFormation 栈输出及目标 DynamoDB 表的 GetItem、PutItem 权限。账号由 3 至 32 位小写英文字母、数字或下划线组成。

按需要单独执行下列命令。创建和重置会在终端显示随机密码，请通过私密渠道交给玩家，避免记录在日志中。

| 操作 | 命令 |
| --- | --- |
| 创建账号 | `python3 infra/player.py create player02` |
| 重置密码或重新启用 | `python3 infra/player.py reset player02` |
| 停用账号 | `python3 infra/player.py disable player02` |

每个账号同时保留一个有效会话，有效期 12 小时。再次登录、重置密码或停用账号会使旧会话失效，保留原有存档。连续输错五次密码后需等待五分钟。共用设备时按 Esc 打开操作指南并退出登录。

游戏每 5 秒检查一次进度，发生变化时自动保存。推进剧情、开宝箱和食用晴果也会触发保存。存档包含任务阶段、位置、队伍、生命值、宝箱、敌人生命值、潮币、晴果、购买记录和试炼最佳用时。技能冷却和空中动作在刷新后重置。

账号存档可以跨设备读取，未设置自动过期时间。两个标签页同时游玩时，后提交旧版本的页面会暂停保存，刷新后读取云端版本。启动时读取失败，请检查网络并重试。

旧版玩家请先使用原浏览器和原站点登录空账号。页面检测到旧标识后可选择一次性导入，确认归属后再操作。旧存档在上次成功写入 90 天后过期。新账号一旦写入进度，就无法再导入旧档。

## 关卡设计与通行检查

[区域设计、镜头、生产与验收流程](DESIGN.md) · [实机通行图](art/WorldPlan.png)

在项目根目录执行以下命令。第一步需要 Playwright 和 Chromium，可将本地地址换成线上 URL。制图使用 Pillow 和 Noto Sans CJK 字体，其他系统可修改 `infra/plan.py` 内的字体路径。

```bash
python3 infra/exploration.py
python3 infra/spatial.py "file://$PWD/frontend/index.html" /tmp/fengjia-grid.json
uv run --with pillow python infra/plan.py /tmp/fengjia-grid.json art/WorldPlan.png
```

## 前端源码

前端文件位于 `frontend/`。

- `engine.js` 与 `sky.js` 负责渲染、光照、海水和天空。
- `art.js` 生成植被贴图、材质噪声、飘落花瓣并处理画面后期效果。
- `quarter.js` 在首次进店时生成独立室内场景，控制店主、行人和进出店交互。室内使用着色器模拟窗边光、灯光与反弹光。室外精细模式增加分层采样的云与移动云影。
- `world.js` 生成岛屿、植被和建筑，`actors.js` 构建角色及动作。
- `space.js` 管理场景碰撞体、角色移动、落脚面、头顶净空、镜头防穿墙和旧存档位置恢复。
- `login.js` 处理登录和旧档导入，`save.js` 管理存档同步与退出，`journey.js` 管理商店、试炼和探索提示。
- `audio.js` 使用 Web Audio 实时合成风声、海浪、铃音、脚步与战斗反馈。根据角色的实际位移触发脚步声，区分陆地、桥面、店内和水中。
- `game.js` 处理任务、战斗和输入，`ui.js` 与 `style.css` 实现界面和地图。
- `models.js` 包含 Blender 导出的模型和脸部贴图，`loader.js` 负责加载、角色配色、脸型、眨眼和视线。手肘和脚踝使用分件关节，脚步跟随碰撞处理后的实际移速。双脚分别采样地面高度，利用双骨骼逆向运动学调整腿部。角色的发尾与披风使用弹簧阻尼和顶点形变模拟摆动。
- `market-data.js` 包含三个商铺的网格和贴图。`market.js` 解码资源，`places.js` 放置商铺并在距相机约 23 个场景单位处切换模型。远景简模仍使用旧式摊位，每家店每次绘制只提交一个网格。远近切换只减少绘制量，数据随页面一起加载。
- 本地依赖为 Three.js r160，MIT 许可证见 `lib/LICENSE`。

## Blender 资产和渲染

用 Blender 4.3.2 打开 `art/Windcape.blend`，按 F12 可用 Cycles 渲染角色。城门和花店在大纲视图里分别叫 Gate 和 House，选中物体后可用小键盘句点聚焦。工程包含角色和这两种建筑，其他地形、天空和植被由浏览器绘制。三名队员共用基础模型，配色、发饰组合与动作在浏览器中设置。浏览器用 WebGL 实时渲染，光照与 Cycles 会有差异。

在项目根目录执行以下命令可重新生成模型和效果图。只在修改 `art/face.svg` 后才需要第一行，依赖 Python、CairoSVG 和系统 Cairo 库。

```bash
uv run --with cairosvg python art/paint.py
blender -b --python-exit-code 1 -P art/build.py -- --render
blender -b art/Windcape.blend --python-exit-code 1 -P art/architecture.py
```

构建脚本会覆盖 `art/Windcape.blend` 和 `frontend/models.js`，手工改模请先另存工程。模型由 `art/build.py` 和 `art/city.py` 生成。脚本直接导出网格数据，不读取另存的工程。去掉第二行末尾的 `-- --render` 可跳过角色渲染。发布时只需要上传 `frontend/`。

### 钟楼广场商铺

打开 `art/Market.blend` 可查看星露药坊、蔷薇花舍和金穗面包。以下命令会重建贴图、覆盖该工程并导出游戏资源。第一行需要 Noto Sans CJK 粗体字体，可按本机安装位置修改路径。已有贴图时可跳过第一行。最后一行用 Cycles 生成独立预览图，关闭降噪以兼容 ARM 主机。

```bash
uv run --with numpy --with pillow python art/market_textures.py /usr/share/fonts/google-noto-cjk/NotoSansCJK-Bold.ttc
blender -b --python-exit-code 1 -P art/market.py
blender -b art/Market.blend --python-expr 'import bpy; bpy.context.scene.cycles.use_denoising=False; bpy.context.scene.cycles.samples=48' -o //Market- -F PNG -f 1
```

商铺在导出时将环境遮蔽烘焙进顶点颜色。木材、亚麻和石灰岩贴图的红绿通道保存切线空间法线的两个分量，蓝通道保存明暗。浏览器着色器使用这些信息叠加表面细节，广场铺地也使用石灰岩贴图。

## AWS 部署

当前区域为 `us-east-1`，使用 CloudFront 默认域名和 HTTPS。三个 CloudFormation 栈均带有 `Project=fengjia` 标签。

| 栈 | 资源及用途 |
| --- | --- |
| `fengjia-base` | 私有 S3、ECR、ECS 集群、角色及安全组、Cloud Map、VPC Link、Secrets Manager、CloudWatch Logs 和 DynamoDB |
| `fengjia-service` | 在 ECS Fargate 上运行 `backend/` 中的 Flask 和 Gunicorn 服务，默认一个 ARM64 任务，0.25 vCPU、512 MiB 内存 |
| `fengjia-edge` | CloudFront、OAC、桶策略和 API Gateway HTTP API |

静态文件由 CloudFront 使用 OAC 和 SigV4 签名从 S3 读取。桶禁止公共访问，桶策略只向本分配授权。浏览器对同域 `/api/*` 的请求禁用缓存，经 CloudFront 和 API Gateway 进入 VPC Link，由 Cloud Map 定位 ECS 任务。任务拥有用于出站访问的公网 IPv4，入站 8080 端口仅允许 VPC Link 安全组。后端校验 CloudFront 添加的回源密钥，存档接口另外检查登录会话和存档版本。请限制读取 CloudFront 分配配置及 Secrets Manager 的权限。

这是单任务配置，容器重启时可能短暂无法读写。API 默认每秒 30 个请求，突发 60 个。服务持续产生费用，主要包括 Fargate、公共 IPv4、私有托管区域、密钥以及流量、请求、日志和存储等用量。

按每月运行 730 小时和本次部署时的美东价格估算，单任务 Fargate 约 7.21 美元，公网 IPv4 约 3.65 美元，一个密钥和一个托管区域合计约 0.90 美元。这几项合计约 11.76 美元/月，未计其他用量、税费和优惠。实际以 AWS 账单为准。

### 首次部署到独立环境

在项目根目录运行。需 Bash、已授权的 AWS CLI、Python 3 和能执行 `sudo docker` 的 Linux ARM64 构建机。设置 `VPC`、`SUBNET_A`、`SUBNET_B`，指定启用 DNS 的 VPC 和其中两个不同可用区的公有子网。子网需要通往互联网网关的默认路由，可用区需支持 HTTP API VPC Link 和 ARM64 Fargate。

```bash
export AWS_REGION=us-east-1
aws cloudformation deploy --stack-name fengjia-base --template-file infra/base.yml \
  --parameter-overrides Vpc="${VPC:?}" Subnets="${SUBNET_A:?},${SUBNET_B:?}" \
  --capabilities CAPABILITY_IAM --tags Project=fengjia
bash infra/service.sh
bash infra/site.sh --initial
bash infra/edge.sh
aws cloudformation describe-stacks --stack-name fengjia-edge \
  --query 'Stacks[0].Outputs[?OutputKey==`Url`].OutputValue' --output text
bash infra/smoke.sh
```

### 更新和验证

- 前端执行 `bash infra/site.sh`，上传文件并提交 CloudFront 缓存失效请求。等待失效完成后验证。
- 后端执行 `bash infra/service.sh`，按源码内容生成镜像标签，推送至 ECR 并滚动更新 ECS 任务。
- 边缘配置执行 `bash infra/edge.sh`。基础设施更新时使用原来的 VPC 和子网参数重新部署基础栈，再更新依赖栈。
- 执行 `bash infra/smoke.sh`，检查首页、S3 和 API 源站权限、健康检查、存档隔离、数据校验及版本冲突。脚本还会验证禁止注册、登录限流、旧档迁移和会话失效。线上测试通过 AWS CLI 创建并清理临时账号，需额外授予测试人员对测试数据的 DeleteItem 权限。
- 如需下线，先确认目标账户和区域，记录基础栈输出。依次删除边缘栈和服务栈，等各栈删除完成后，清空此项目的 S3 桶与 ECR 仓库，再删除基础栈。DynamoDB 表设置了保留策略，下线后仍需单独管理。

### 浏览器测试

运行 `python3 infra/audio.py local` 用 Chromium 测量环境声、行走、跳跃、静音、刷新后的偏好和恢复播放。把 `local` 换成线上 HTTPS 网址时，脚本使用临时测试账号，并额外检查点击登录后的声音。测试采集浏览器中的音频信号，设备输出音量需在本机确认。

安装 Python 版 Playwright 和 Chromium 后，用 `python3 infra/browser.py "$URL"` 测试在线游戏。`URL` 为边缘栈输出的完整 HTTPS 网址。可通过 `CHROMIUM_PATH` 指定本地 Chromium 路径。测试在新浏览器会话中检查角色特写和建筑模型、切换角色、定位至第一只宝箱、按 F 开箱并刷新，检查画面和存档，并验证另一标签页的进度不会被旧版本覆盖。 测试最后会检查退出登录。用 `python3 infra/journey.py "$URL" /tmp/fengjia-journey` 验证主线、试炼、交易和读档。线上浏览器测试也需要上述临时账号权限。本地 file URL 测试由 Playwright 模拟登录和存档接口。

## 场景回归检查

运行 `python3 infra/scenes.py https://d308ykj7g6xysi.cloudfront.net/ /tmp/fengjia-views` 可用 Playwright Chromium 拍摄十一个固定机位，并模拟从城门步行至庭院宝箱，验证交互提示。也可传入本地 index.html 的 file URL。用更新前后的两组截图检查遮挡、穿插与空缺，脚本自动检查页面错误、WebGL 错误、商铺远近模型切换、通路和提示。

运行 `python3 infra/shops.py https://d308ykj7g6xysi.cloudfront.net/ /tmp/fengjia-shops` 检查三家商铺的进出和对话，保存角色特写及室内截图。在线测试使用独立浏览器会话写入测试存档并验证商店内刷新后的街道位置。本地 file URL 跳过存档检查。

## 1.2.0 动作与战斗回归

安装 Playwright 和 Chromium 后，从项目根目录运行 `python3 infra/motion.py`。测试在本地模拟登录，检查门廊立柱阻挡、步态减速、坡地落脚、出招预警、完美闪避、未闪避受伤和分辨率调节。帧间隔采用合成数据。测试可通过命令行参数指定线上站点，此时需要 AWS 测试账号管理权限，测试结束会清理临时账号。

## 1.3.0 角色与过场回归

运行 `python3 infra/motion.py` 检查伙伴和守钟人的骨骼数、权重归一化与关节混合。运行 `python3 infra/cinema.py local /tmp/fengjia-cinema` 检查民居细节切换、剧情回看、退出后的相机与任务状态，并保存桌面、手机横屏和黄昏街景截图。把 local 换成线上 HTTPS 网址时将使用临时测试账号。
