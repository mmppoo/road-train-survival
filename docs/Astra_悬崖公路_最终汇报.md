**悬崖公路独立驾驶页已完成，基础玩法和连续行驶验收通过。** 目前已经具备原片的悬崖、瀑布、海岸小镇、金黄草脊和摩托追拍构图，但手绘质感与原片仍有差距。

**本地试玩：** [打开悬崖公路](http://127.0.0.1:4181/tests/visual/replica-road/)

## 一、实际画面

**原片与复刻对比：左侧原片，右侧实时渲染**

![原片与复刻对比](tests/visual/replica-road/shots/reference-vs-road.png)

**手机竖屏**

![手机竖屏](tests/visual/replica-road/shots/portrait.png)

**城堡与悬崖段**

![城堡与悬崖](tests/visual/replica-road/shots/castle.png)

## 二、完成情况

| 项目 | 状态 | 实际结果 |
|---|---|---|
| 无限驾驶 | 已完成 | 道路连续生成，具有左右弯道和上下起伏 |
| 悬崖瀑布 | 已完成 | 高台地、动态瀑布、崖底水雾、蓝紫色岩壁 |
| 海岸小镇 | 已完成 | 密集橙红屋顶、海岸线、动态波浪、阳光反射和水面倒影 |
| 草原农田 | 已完成 | 风吹草叶、黄色野花、分块农田、树林和村庄 |
| 城堡天空 | 已完成 | 白色金顶尖塔、群青天空、白云和月牙 |
| 摩托骑手 | 已完成 | 代码建模，深色夹克、头盔、轮胎、尾灯和排气管 |
| 镜头 | 已完成 | 后方追拍、广角畸变、近景速度拖影、自动拉远 |
| 操控 | 已验证 | 手机左右触控，电脑 A/D、方向键转向，上下键加减速 |
| 手机适配 | 已实现 | 自动调整草量、阴影分辨率和渲染精度 |
| 文件范围 | 已核验 | 仅新增独立页面，未修改游戏本体及原复刻，未提交 Git |

全部画面使用 Three.js 实时生成，没有使用视频或整张背景图。

## 三、帧率与连续行驶验收

| 测试尺寸 | 平均帧率 | 采样时间 | 结果 |
|---|---:|---:|---|
| 手机竖屏 390×844 | 60.04 FPS | 15 秒 | 通过 |
| 手机横屏 844×390 | 60.01 FPS | 15 秒 | 通过 |
| 电脑 1280×720 | 60.01 FPS | 15 秒 | 通过 |

测试环境为 Apple M4、无头 Chrome、Metal 硬件加速。手机尺寸使用触屏模拟，**真实手机的帧率尚未验证**。

| 连续行驶检查 | 实测结果 |
|---|---|
| 模拟行驶时间 | 5 分钟，6 倍时间加速 |
| 累计行驶距离 | 6.30 公里 |
| 道路接缝检查 | 1,320 次，坐标不一致 0 次 |
| 道路生成异常 | 0 次 |
| 控制台报错 | 0 条 |
| 内存 | 垃圾回收后由 37.95 MiB 至 39.15 MiB，后期保持稳定 |
| 沿途画面 | 抽查 31 帧，未发现明显断路 |

## 四、截图及验收文件

文件均保存在 `tests/visual/replica-road/shots/`。

| 内容 | 文件 |
|---|---|
| 原片并排对比 | [reference-vs-road.png](tests/visual/replica-road/shots/reference-vs-road.png) |
| 手机竖屏 | [portrait.png](tests/visual/replica-road/shots/portrait.png) |
| 手机横屏 | [landscape.png](tests/visual/replica-road/shots/landscape.png) |
| 电脑画面 | [desktop.png](tests/visual/replica-road/shots/desktop.png) |
| 悬崖城堡 | [castle.png](tests/visual/replica-road/shots/castle.png) |
| 农田村庄 | [farms.png](tests/visual/replica-road/shots/farms.png) |
| 拉远镜头 | [panorama.png](tests/visual/replica-road/shots/panorama.png) |
| 五分钟沿途抽帧 | [endurance.jpg](tests/visual/replica-road/shots/endurance.jpg) |
| 完整测试数据 | [checks.json](tests/visual/replica-road/shots/checks.json) |

## 五、和原片的差距、未完成项

| 方向 | 当前差距 |
|---|---|
| 手绘质感 | 原片的色块过渡、笔触和空气透视更自然，当前仍有明显的实时三维渲染感 |
| 瀑布 | 原片水流更厚重，水雾层次更丰富，当前部分瀑布边缘偏规整 |
| 小镇与树林 | 已有密集建筑和植被，但近看仍有几何模型感 |
| 骑手 | 轮廓和服装配色接近，衣服褶皱、身体动态及材质细节仍不足 |
| 路段变化 | 已有不同地貌与机位，长时间驾驶仍能感受到部分景观的重复规律 |
| 真机性能 | 已完成浏览器模拟测试，尚未在 iPhone 和 Android 实机验证 |

**最终判断：可玩的独立驾驶版本已经交付，功能验收通过；美术达到参考画面的基本构图和色彩方向，尚未达到原片的手绘动画精细度。**