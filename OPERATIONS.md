# 部署与管理

[项目首页](README.md) · [系统架构](ARCHITECTURE.md)

## AWS 部署

当前区域为 `us-east-1`，使用 CloudFront 默认域名和 HTTPS。三个 CloudFormation 栈均带有 `Project=fengjia` 标签。

| 栈 | 资源及用途 |
| --- | --- |
| `fengjia-base` | 私有 S3、ECR、ECS 集群、角色及安全组、Cloud Map、VPC Link、Secrets Manager、CloudWatch Logs 和 DynamoDB |
| `fengjia-service` | 在 ECS Fargate 上运行 `backend/` 中的 Flask 和 Gunicorn 服务，默认一个 ARM64 任务，0.25 vCPU、512 MiB 内存 |
| `fengjia-edge` | CloudFront、OAC、桶策略和 API Gateway HTTP API |

### 不使用 CloudFormation 部署

`infra/deploy.py` 直接调用 AWS API，资源带有 `Project=windcape` 标签。需 Python 3、boto3、AWS CLI 和能执行 `sudo docker` 的 Linux ARM64 构建机。脚本使用默认 VPC，不新建网络。任务没有公网 IP，经默认 VPC 中已有的共享端点访问 AWS 服务，可用于开启了 VPC Block Public Access 的账号。默认 VPC 需要有 ECR（api 和 dkr）、Secrets Manager、CloudWatch Logs、S3 和 DynamoDB 端点，缺少时脚本会报错退出。这些端点由其他项目共用，若被删除，新任务将无法启动。

| 用途 | 命令 |
| --- | --- |
| 首次部署，或失败后续跑 | `python3 infra/deploy.py` |
| 只更新后端 | `python3 infra/deploy.py service` |
| 只更新网页与模型 | `python3 infra/deploy.py site` |

资源 ID 记录在 `infra/state.json`，不提交到 Git，请自行备份。文件丢失后重跑会尝试重复创建资源。该文件存在时，`infra/player.py` 管理的是这套环境的账号。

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
```

### 更新已有环境

在仓库根目录使用对应环境的 AWS 凭证运行脚本。

| 变更 | 命令 | 效果 |
| --- | --- | --- |
| 网页与模型 | `bash infra/site.sh --web-only` | 同步静态文件并刷新 CloudFront 缓存，保留下载目录 |
| 后端 | `bash infra/service.sh` | 构建镜像并推送至 ECR，滚动更新 ECS 服务 |
| 入口与路由 | `bash infra/edge.sh` | 更新 API Gateway 和 CloudFront |

## 玩家账号与在线存档

只有管理员能开通账号。请在项目根目录使用已配置 AWS CLI 的终端，指定部署 fengjia-base 的 AWS 账号和区域。需要读取 CloudFormation 栈输出及目标 DynamoDB 表的 GetItem、PutItem 权限。账号由 3 至 32 位小写英文字母、数字或下划线组成。

创建账号或重置密码时，终端会显示 12 位随机小写英文字母，避开容易看错的 `i`、`l` 和 `o`。请通过私密渠道交给玩家，避免记录在日志中。重置会保留云存档并使旧会话失效，请先让玩家保存进度。

| 操作 | 命令 |
| --- | --- |
| 创建账号 | `python3 infra/player.py create player02` |
| 重置密码或重新启用 | `python3 infra/player.py reset player02` |
| 停用账号 | `python3 infra/player.py disable player02` |

旧版玩家请先使用原浏览器和原站点登录空账号。页面检测到旧标识后可选择一次性导入，确认归属后再操作。旧存档在上次成功写入 90 天后过期。新账号一旦写入进度，就无法再导入旧档。

## Blender 资产和渲染

用 Blender 4.3.2 打开 `art/Windcape.blend`，按 F12 可用 Cycles 渲染角色。城门和花店在大纲视图里分别叫 Gate 和 House，选中物体后可用小键盘句点聚焦。工程包含角色和这两种建筑，其他地形、天空和植被由浏览器绘制。仓库里的 Blender 工程保留之前的基础模型。使用下方命令重新生成工程可同步靴筒分件。角色专属服饰和动作在浏览器中组装，Blender 预览只展示基础造型。浏览器用 WebGL 实时渲染，光照与 Cycles 会有差异。

在项目根目录执行以下命令可重新生成模型和效果图。只在修改 `art/face.svg` 后才需要第一行，依赖 Python、CairoSVG 和系统 Cairo 库。

```bash
uv run --with cairosvg python art/paint.py
blender -b --python-exit-code 1 -P art/build.py -- --render
blender -b art/Windcape.blend --python-exit-code 1 -P art/architecture.py
```

构建脚本会覆盖 `art/Windcape.blend` 和 `frontend/models.js`，手工改模请先另存工程。模型由 `art/build.py`、`art/city.py` 和 `art/glider.py` 生成。脚本直接导出网格数据，不读取另存的工程。去掉第二行末尾的 `-- --render` 可跳过角色渲染。发布时只需要上传 `frontend/`。

改动基础网格、`frontend/actors.js`、`frontend/wardrobe.js` 或角色材质后，在项目根目录用装有 Pillow、Playwright 和 Chromium 的 Python 环境执行 `python3 art/portraits.py`。可用 `CHROMIUM_PATH` 指定浏览器。将生成的头像和四面图与角色代码一并发布，再重新打包 Android。

### 钟楼广场商铺

打开 `art/Market.blend` 可查看星露药坊、蔷薇花舍和金穗面包。以下命令会重建贴图、覆盖该工程并导出游戏资源。第一行需要 Noto Sans CJK 粗体字体，可按本机安装位置修改路径。已有贴图时可跳过第一行。最后一行用 Cycles 生成独立预览图，关闭降噪以兼容 ARM 主机。

```bash
uv run --with numpy --with pillow python art/market_textures.py /usr/share/fonts/google-noto-cjk/NotoSansCJK-Bold.ttc
blender -b --python-exit-code 1 -P art/market.py
blender -b art/Market.blend --python-expr 'import bpy; bpy.context.scene.cycles.use_denoising=False; bpy.context.scene.cycles.samples=48' -o //Market- -F PNG -f 1
```

商铺在导出时将环境遮蔽烘焙进顶点颜色。木材、亚麻和石灰岩贴图的红绿通道保存切线空间法线的两个分量，蓝通道保存明暗。浏览器着色器使用这些信息叠加表面细节，广场铺地也使用石灰岩贴图。
