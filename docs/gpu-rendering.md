# Blender 渲染对比：T4 GPU 与 CPU

[项目首页](../README.md) · [部署与管理](../OPERATIONS.md#blender-资产和渲染) · [在线对比，可拖动放大](https://d22jax4hsk1ti4.cloudfront.net/)

测试日期 2026-12-25。

## 结论

- 场景和采样数相同时，T4 使用 OptiX 比同一台机器的 4 个 vCPU 快 30 到 39 倍。
- 相同采样数下，GPU 与 CPU 的画面几乎一致。GPU 缩短时间，本身不提升画质。
- 1024 采样加降噪约 1 分钟一张，暗部噪点明显减少，适合出宣传图。
- 游戏的实时画面由玩家设备的显卡通过 WebGL 绘制，不使用 CUDA 或 OptiX，与服务器有无 GPU 无关。

## 测试环境

| 项目 | 配置 |
| --- | --- |
| 机器 | AWS g4dn.xlarge，Intel Xeon Platinum 8259CL，4 vCPU |
| GPU | NVIDIA T4，16 GB，驱动 620.70.10 |
| 渲染 | Blender 4.3.0 的 Python 库 `bpy`，Cycles，关闭自适应采样 |
| 场景 | `art/Windcape.blend`、`art/architecture.py`、`art/Market.blend` |

## 渲染耗时

单位为秒。CPU、CUDA 和 OptiX 三列使用相同采样数，不降噪。

| 场景 | 分辨率 | 采样数 | CPU | CUDA | OptiX | OptiX 相对 CPU | OptiX 1024 采样 + 降噪 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 角色 | 1080 × 1200 | 48 | 90.0 | 3.2 | 2.3 | 39 倍 | 55.7 |
| 城门与花店 | 1760 × 1180 | 28 | 55.6 | 2.5 | 1.9 | 30 倍 | 71.8 |
| 三家店铺 | 1800 × 760 | 48 | 94.9 | 3.8 | 2.9 | 33 倍 | 68.7 |

CUDA 和 OptiX 取连续两次渲染的第二次。角色的 CPU 渲染也取第二次，两次分别为 89.5 秒和 90.0 秒，差异很小，因此其余 CPU 场景和 1024 采样各只渲染一次。GPU 首次启动另需约 10 秒加载渲染内核。

## 画面差异

![星露药坊货架局部，从左到右为 CPU 48 采样、OptiX 48 采样、OptiX 1024 采样加降噪](gpu-comparison.jpg)

从左到右为 CPU 48 采样、OptiX 48 采样、OptiX 1024 采样加降噪。

下表为两张图逐像素色差的平均值，满分 255。

| 场景 | CPU 与 OptiX，相同采样 | 仓库现有效果图与本次 CPU |
| --- | ---: | ---: |
| 角色 | 0.007 | 0.005 |
| 城门与花店 | 0.069 | 2.947 |
| 三家店铺 | 0.040 | 0.029 |

城门与花店的现有效果图 `art/Architecture.png` 中，花店屋顶颜色更深。本次 CPU 与 GPU 的结果一致，因此差异与显卡无关，可能是旧图来自较早的模型，尚未确认。

## 游戏实时绘制

在同一台机器上用 Chromium 打开游戏，1600 × 900，精细画质。耗时只含绘制，不含玩法计算。

| 画面 | T4（毫秒/帧） | CPU 软件渲染（毫秒/帧） |
| --- | ---: | ---: |
| 落花坡 | 4.9 | 9182 |
| 角色特写 | 3.8 | 8378 |
| 城门 | 3.9 | 6949 |
| 钟楼广场商铺 | 4.2 | 8831 |

## 启用 GPU 渲染

两个 `.blend` 工程保存的渲染设备都是 CPU，仓库中的脚本也没有启用 GPU。需要 GPU 时，在渲染前执行以下代码。没有 RT 核心的 NVIDIA 显卡可将 `OPTIX` 改为 `CUDA`。

```python
import bpy

prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for device in prefs.devices:
    device.use = device.type == 'OPTIX'
bpy.context.scene.cycles.device = 'GPU'
```

- `bpy` 4.3.0 需要 Python 3.11 和 `numpy<2`。PyPI 没有 ARM Linux 版本。
- 本次使用的 AWS 深度学习镜像无法创建 OptiX 降噪器，因此高采样图使用 OpenImageDenoise（`cycles.denoiser = 'OPENIMAGEDENOISE'`）。
