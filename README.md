# 猪猪串串贴 · 兔兔夜市蜜糖摊

打开 [docs/index.html](docs/index.html) 就能玩。游戏逻辑、美术和合成音效全部内联，离线运行无需安装依赖。[六张手机尺寸截图](preview/) 记录了从开摊到收摊的过程。

## 怎么玩

- 沿同一根签上下划，或横向划到隔壁签的同一高度。连到两颗同色小猪就能松手，滑回上一颗可撤一步。离开一根签后，这笔不能再折回去。
- 缺口两边同色会自动合缝。一次划出五颗或连续合缝两波，就有机会做出戴皇冠的彩虹糖猪。经过它可以换色。第 16、36 手各选一次祝福，第 37 手起彩虹糖猪长出金翅膀。
- 10 颗亮橙灯。11 颗亮红灯，下一手要把红签消到 9 颗或更少。拖动时看底托，绿色勾表示能脱险。围巾猪猪充满 12 格后，点它再点一根签，或直接拖过去，免费炫掉底下三颗。
- 停手约三秒，兔兔会提示一条合法路径。第 60 手自动收摊。可以用同一个种子重玩，也可以重新开摊。

## 一起玩

「今日共串」以北京时间自然日生成公共种子。两个人各自打开即可比同一天的高光。普通局和今日局各保留一份进度。两个入口共用本机纪录与纪念物，浏览器清除站点数据也会清除进度。

链接可附加 `?from=猪猪&to=兔兔&note=今晚第一串留给你`。昵称各限 8 个字符，私语限 48 个字符，先过滤再绘制。首页连点兔兔五次查看。分享战绩只复制文字，私语不会带入战绩。网址本身包含私语，请留意分享范围。

## 本机复跑

在项目根目录执行。脚本只依赖 Node 24 内置模块和本机 Chrome。已有驱动会在受限的 macOS 环境中优先使用本机 Chromium Headless Shell。其他环境可通过 `CHROME` 指定可执行文件。

```sh
NODE=/Users/fanrenjing/.nvm/versions/node/v24.22.1/bin/node
export PUBLIC_BASE_URL=https://renaldfan.github.io/piggy-skewers
"$NODE" scripts/build.mjs
"$NODE" --test tests/engine.test.mjs
"$NODE" tests/verify-balance.mjs 500
"$NODE" --test tests/regression.test.mjs
"$NODE" scripts/build.mjs --check
```

- 构建写入 [单页](docs/index.html)、[图标](docs/favicon.svg) 和 [960 像素方形封面](docs/share-cover.jpg)。发布地址只写入分享元数据。构建不上传、不发布。
- 核对模式重新渲染固定时刻的封面，对三个文件逐字节比较。跨机器时应使用一致的 Chrome 版本与中文字体。
- 回归使用临时浏览器配置和真实触控事件，覆盖写入六张 780 × 1688 PNG。测试固定开局种子并在页内接收复制内容，不更改系统剪贴板。结算、选择和救场都通过界面操作。
- 规则与模拟口径见 [DESIGN.md](DESIGN.md)。代码入口在 [src/main.js](src/main.js)，纯规则在 [src/engine](src/engine/)。
