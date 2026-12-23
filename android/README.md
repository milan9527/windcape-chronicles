# 风岬纪行 Android 1.16.1

## 安装和操作

1. 使用 Android 8.0 或更高版本，设备需支持 OpenGL ES 3.0 和 WebGL 2。建议先更新 Android System WebView 和 Chrome。
2. 在手机上[下载并打开 Android 1.16.1](https://d1wsmot709w26w.cloudfront.net/downloads/Fengjia-1.16.1.apk)。1.16.1 起连接新的服务器并更换了签名，已安装 1.16.0 或更早版本的玩家请先卸载旧版。旧服务器上的账号和进度不会带过来。若系统提示，允许当前文件管理器安装此软件包，装好后可撤回该权限。
3. 用管理员已开通的游戏账号联网登录。网页版与 Android 版使用相同的 AWS 存档。换设备前请在设置中确认进度已保存，避免同时游玩同一账号。
4. 横屏游玩。左手摇杆移动，右手拖动空白区域转向，双指开合调整视距。点击头像切换角色，点右下角按钮攻击、使用技能、疾跑或跳跃。靠近互动对象后点画面上的提示。
5. 按系统返回键可关闭当前菜单。在主场景按返回键或在设置里选择「退出游戏」，确认后会保存进度并关闭应用，保留登录状态。切换账号请用「退出登录」。右上角齿轮可切换音效和画质。「流畅」和「自动」都会按近期帧率和帧间隔调整分辨率。默认使用「流畅」，「精细」开启全部画面效果。敌人出招时，在金圈快要碰到红圈时轻点疾跑，可触发完美闪避并刷新元素技。安卓音量键控制媒体音量。
6. 在室外打开设置，点「角色特写」切换队员和表情，点「精灵转身」查看背饰。点「拍照」可调节天色和天气。点「保存照片」后在系统文件选择器中选择 PNG 保存位置，无需开放相册权限。按系统返回键可依次退出拍照和特写。
7. 点击右上角最左侧的星形按钮或背包里的「星潮拾笺」进入抽卡。点击抽到的卡片或在图鉴中选择已收集的卡片，即可佩戴徽章。

## 实现与更新

应用包名为 `cn.fengjia.journey`，只声明网络权限。系统 WebView 从安装包读取前端和游戏资源，登录、会话及进度请求通过 HTTPS 连接现有的 CloudFront 和 ECS 服务。客户端资源更新需要安装新版 APK。后台暂停时会尝试保存，断网或被强制停止时可能丢失最后几秒的进度。

## 在 Linux 上构建

安装 JDK 17、Android SDK Platform 35、Build Tools 35.0.0、OpenSSL 和 Bash。在项目根目录执行以下命令。

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
bash android/build.sh
```

默认文件名取自 AndroidManifest.xml 的 versionName，本版输出为 `android/out/Fengjia-1.16.1.apk`。脚本合并 frontend 和 android/mobile，在临时目录编译、对齐并签名，最后打印验签结果和 SHA-256。支持用 ANDROID_JAR、BUILD_TOOLS 和 ANDROID_RUNNER 指定平台文件、工具目录和本地二进制执行器。

首次构建会在 `~/.local/share/fengjia-android` 创建私有签名文件 release.p12 和 pass，也可通过 FENGJIA_KEYS 指定目录。请单独安全备份并限制访问权限。源码包不含签名密钥。覆盖安装需使用原签名密钥，发新版时请递增 AndroidManifest.xml 的 versionCode 并更新 versionName、官网下载链接与二维码。使用新密钥自行编译的版本无法直接覆盖已发布的安装包。
