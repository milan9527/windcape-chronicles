# 系统架构 · Windcape Chronicles

[项目首页](README.md) · [游戏设计](DESIGN.md) · [部署与管理](OPERATIONS.md)

浏览器负责场景渲染、角色移动、战斗和任务推进。后端负责身份验证、会话管理和存档读写。游戏运行时由浏览器逐帧计算，网络请求集中在登录、读取进度和保存时。

## AWS 部署与请求路径

![浏览器通过 CloudFront 访问私有 S3。API 请求通过 API Gateway 和 VPC Link 到达 ECS 服务，由服务读写 DynamoDB](docs/architecture.svg)

- **网页与资源**　CloudFront 的默认行为指向私有 S3 桶。源访问控制（OAC）使用 SigV4 签署回源请求，桶策略将读取权限授予指定分配。浏览器从同一域名加载页面、脚本、贴图和模型。
- **玩家请求**　`/api/*` 关闭缓存。CloudFront 将请求转发到 API Gateway HTTP API，并附加由 Secrets Manager 管理的 `X-Origin-Key`。后端校验回源标头，玩家身份另由会话确定。
- **服务发现**　API Gateway 通过 Cloud Map 查询可用的任务地址，经 VPC Link 连接 ECS Fargate 上的 Gunicorn 和 Flask。任务安全组仅允许来自 VPC Link 安全组的 8080 端口入站流量。任务通过公有 IPv4 出站。
- **持久化**　任务使用 IAM 角色访问 DynamoDB。玩家凭据摘要、会话和进度保存在表中，替换容器后仍可读取。

对应的 CloudFormation 模板为 [基础资源](infra/base.yml)、[应用服务](infra/service.yml) 和 [站点入口](infra/edge.yml)。部署顺序和账号命令见[部署与管理](OPERATIONS.md)。

## 游戏运行时

| 职责 | 源码入口 | 主要工作 |
| --- | --- | --- |
| 玩法与界面 | [encounter.js](frontend/encounter.js)、[coast.js](frontend/coast.js)、[game.js](frontend/game.js)、[ui.js](frontend/ui.js)、[interface.js](frontend/interface.js)、[interface.css](frontend/interface.css)、[journey.js](frontend/journey.js)、[festival.js](frontend/festival.js) | 输入、战斗、任务切换、过场、旅行手记与旋律交互 |
| 场景与空间 | [world.js](frontend/world.js)、[places.js](frontend/places.js)、[quarter.js](frontend/quarter.js)、[market.js](frontend/market.js)、[space.js](frontend/space.js) | 布置建筑与植被，生成街区和室内，计算移动和镜头碰撞 |
| 随行精灵 | [companion.js](frontend/companion.js) | 构建独立三维模型，按角色朝向计算跟随位置，检测墙体并驱动羽翼、眼睑与尾羽动画 |
| 角色 | [loader.js](frontend/loader.js)、[actors.js](frontend/actors.js) | 读取网格、构建骨架、更新动作和表情 |
| 图形 | [engine.js](frontend/engine.js)、[art.js](frontend/art.js)、[sky.js](frontend/sky.js)、[weather.js](frontend/weather.js) | WebGL 渲染、材质、光照、天气和后期处理 |
| 音频 | [audio.js](frontend/audio.js) | 用 Web Audio 混合环境声、脚步、音乐和交互反馈 |
| 联网 | [login.js](frontend/login.js)、[save.js](frontend/save.js)、[app.py](backend/app.py) | 登录、会话恢复、进度同步和冲突处理 |

### Blender 与浏览器的分工

| 制作来源 | 交付给浏览器的内容 |
| --- | --- |
| [build.py](art/build.py)、[city.py](art/city.py) 与 [glider.py](art/glider.py) 生成 `Windcape.blend` | [models.js](frontend/models.js) 包含角色分件、滑翔翼、城门和花店建筑网格 |
| [market.py](art/market.py) 生成 `Market.blend` | [market-data.js](frontend/market-data.js) 提供三座店铺外部模型和烘焙到顶点颜色的环境遮蔽 |
| 浏览器运行时 | 生成地形、桥梁、植被、天空和店铺内部，放置模型、碰撞体和交互点 |

Blender 的 Cycles 用于离线预览。实际游戏使用随项目分发的 [Three.js](frontend/lib/LICENSE) 实时绘制。队员与居民共用基础网格与骨架。[actors.js](frontend/actors.js) 选择分件与姿态，[wardrobe.js](frontend/wardrobe.js) 按角色生成发型、服饰和随身物品，在蒙皮绑定前合并几何体。[loader.js](frontend/loader.js) 在加载时调整脸部轮廓和法线，保留五官的贴图坐标。角色页通过 [showcase.js](frontend/showcase.js) 按需创建独立场景、正交相机和渲染器。最多缓存三位旅伴，复用网格数据与纹理，单独驱动骨架、灯光和时间。预览期间暂停主场景更新。队伍头像和四面图由 [portraits.py](art/portraits.py) 离线生成，预览无法启动或丢失 WebGL 上下文时切换到四面图。修改模型后需重新导出，具体命令见[模型构建](OPERATIONS.md#blender-资产和渲染)。

精细画质包含动态投影、湖面倒影、环境光遮蔽、特写景深、抗锯齿、柔光和描边。流畅与自动模式按近期帧率和帧间隔调整渲染分辨率。

地形按网格分区，使用顶点索引复用采样数据。相邻地块沿边界使用相同的位置、法线和颜色。支持 WebGL 2 和 `WEBGL_multi_draw` 的浏览器将 6 × 8 个地块和 25 个远山分区分别合批，各相机独立剔除视野外的分区。其他浏览器使用 3 × 4 个地块和 10 个远山分区，按区绘制。

室外居民和守钟人在距相机超过 9 米时切换为简化网格，回到 7.8 米内时恢复精细模型。两个距离之间保留当前模型，避免镜头在边界附近移动时反复切换。

商业街开局只创建远景外观、碰撞体和交互点。玩家进入任一家店铺 34 米范围内时，[market.js](frontend/market.js) 请求三座店铺共用的模型包，加载材质贴图，再从最近的店铺开始分批解码。相机进入 23 米范围时切换为已就绪的精模。下载失败后保留远景外观，10 秒后允许重试。已加载的店铺在本次页面会话内复用。

天气系统用一张 1024 × 1024 的俯视深度图记录最高一层静态遮挡。雨线、落点和石面反光据此判断是否露天。动态物体和多层空间内的风雨流动没有单独模拟。

## 会话与云存档

| 请求 | 行为 |
| --- | --- |
| `POST /api/login`、`GET /api/session` | 验证账号或恢复会话，返回当前玩家与会话标识 |
| `GET /api/cards` | 读取图鉴、徽章、当日次数、星屑、保底与最近 30 抽 |
| `POST /api/cards` | 核对日期与图鉴修订号，在服务端结算单抽或十连，或切换已拥有的徽章 |
| `GET /api/save` | 读取存档 `state` 和修订号 `revision` |
| `PUT /api/save` | 校验会话、数据结构和修订号，条件写入成功后返回新修订号 |
| `POST /api/migrate` | 将旧版进度一次性导入空账号 |
| `POST /api/logout` | 注销当前会话 |

每个账号同时保留一个有效会话，有效期为 12 小时。重新登录、重置密码或停用账号都会使旧会话失效。连续输错五次密码会锁定五分钟。客户端使用会话 Cookie 和 `X-Session` 区分登录状态与当前页面所属的会话。

抽卡与游戏存档保存在同一条 DynamoDB 账号记录中，各自使用独立的修订号。抽卡请求只提交日期、图鉴修订号和抽取次数。服务端一次写入扣除的次数、奖励与保底进度。若账号版本因并发保存发生变化，服务端重新校验会话和对应的修订号，最多尝试三次。重复提交相同抽卡请求时，旧修订号会被拒绝。客户端若无法确认结果，可重新同步图鉴，查看抽卡记录。

游戏每五秒检查进度变化，在关键事件发生时也会发起保存。云端保存任务阶段、位置、队伍状态、敌人、宝箱、物品、购买记录、试炼最佳成绩和夜航进度。画质、音效和天气偏好保留在本机。

当写入响应丢失时，客户端会对照云端修订号和存档快照判断是否已写入。会话失效（`401`）或修订号冲突（`409`）时停止旧页面写入，避免覆盖其他页面的新进度。重新登录或刷新后以云端进度继续。
