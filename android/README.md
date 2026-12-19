# 风岬纪行 Android 1.3.0

## 安装和操作

1. 使用 Android 8.0 或更高版本，设备需支持 OpenGL ES 3.0 和 WebGL 2。建议先更新 Android System WebView 和 Chrome。
2. 在手机上打开可信来源的 Fengjia-1.3.0.apk。若系统提示，允许当前文件管理器安装此软件包，装好后可撤回该权限。
3. 用管理员已开通的游戏账号联网登录。网页版与 Android 版使用相同的 AWS 存档。换设备前请在设置中确认进度已保存，避免同时游玩同一账号。
4. 横屏游玩。左手摇杆移动，右手拖动空白区域转向，双指开合调整视距。点击头像切换角色，点右下角按钮攻击、使用技能、疾跑或跳跃。靠近互动对象后点画面上的提示。
5. 游戏内按系统返回键可打开设置或关闭当前菜单。右上角齿轮可切换音效和画质。「流畅」和「自动」都会按近期帧率和帧间隔调整分辨率。默认使用「流畅」，「精细」开启全部画面效果。敌人出招时，在金圈快要碰到红圈时轻点疾跑，可触发完美闪避并刷新元素技。安卓音量键控制媒体音量。

## 实现与更新

应用包名为 `cn.fengjia.journey`，只声明网络权限。系统 WebView 从安装包读取前端和游戏资源，登录、会话及进度请求通过 HTTPS 连接现有的 CloudFront 和 ECS 服务。客户端资源更新需要安装新版 APK。后台暂停时会尝试保存，断网或被强制停止时可能丢失最后几秒的进度。

## 在 Linux 上构建

安装 JDK 17、Android SDK Platform 35、Build Tools 35.0.0、OpenSSL 和 Bash。在项目根目录执行以下命令。

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
bash android/build.sh
```

默认输出为 `android/out/Fengjia-1.3.0.apk`。脚本合并 frontend 和 android/mobile，在临时目录编译、对齐并签名，最后打印验签结果和 SHA-256。支持用 ANDROID_JAR、BUILD_TOOLS 和 ANDROID_RUNNER 指定平台文件、工具目录和本地二进制执行器。

首次构建会在 `~/.local/share/fengjia-android` 创建私有签名文件 release.p12 和 pass，也可通过 FENGJIA_KEYS 指定目录。请单独安全备份并限制访问权限。源码包不含签名密钥。覆盖安装需使用原签名密钥，发新版时请递增 AndroidManifest.xml 的 versionCode 并同步版本名和输出文件名。使用新密钥自行编译的版本无法直接覆盖已发布的安装包。

## 回归测试

`android/test.py` 使用 Playwright Chromium 触控模拟读取 APK 资源，并连接线上 API。它通过 infra/test_player.py 创建一次性测试账号，结束时删除该账号。仅在具备对应 AWS 管理权限的环境运行。需要 Python 3、Playwright、Chromium、AWS CLI 和对应区域配置，可用 CHROMIUM_PATH 指定 Chromium 路径。

```sh
PYTHONPATH=infra python3 android/test.py android/out/Fengjia-1.3.0.apk
```

脚本手动推进游戏逻辑，检查登录、控件布局、移动、镜头、攻击、音频、暂停和存档重载，并在 APK 同目录输出截图。它无法验证 Android 的原生生命周期、真实帧率和发热。发布前请在真机检查安装、键盘避让、刘海屏、系统返回手势、后台恢复和长时间游玩。
