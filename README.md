# 周渤皓 · AI Portfolio

**金融业务背景，研究方向是智能体工具调用、任务恢复与内容评估。** 当模型说“已完成”时，用户能拿到哪一份成果，凭什么核对它？

I build and evaluate AI-assisted workflows for financial research and editorial work. My focus is on traceable outputs, recoverable tasks and human review.

[架构与时序](projects/redbay/architecture.md) · [失败案例](projects/redbay/retrospective.md) · [运行示例](examples/transcript/README.md) · [看测试](examples/transcript/test/pipeline.test.ts)

| 项目 | 做过的工作 | 可核对的内容 |
| --- | --- | --- |
| [**REDBAY · 红树湾**](projects/redbay/README.md) | 把直播原稿做成可追溯、可继续修订的手机稿 | Mac 原型、TypeScript 离线示例 |
| [**JOY · 多端智能体**](projects/joy/README.md) | 区分后台任务状态和多端交付结果 | 历史运行复盘，Python 状态回放 |
| [**见微知著 · 量化研究**](projects/quant/README.md) | 从选股实验拆出数据、因子检验与回测模块 | Rank IC 实验与 TickForge 学习笔记 |

## REDBAY · 一篇文章怎样才算做完

我曾要求导出一篇直播精华，系统找到了原稿，却没有交给写作环节。查到原件、生成草稿、导出当前版本、确认平台保存，分别需要自己的完成证据。这成了我设计工作台的依据。

我负责提出业务问题、比较技术路线、决定产品取舍并亲自试用。Codex 和多个 AI 编程窗口协助设计接口、实现、调试与测试。私有原型采用 **DSH Runtime、Cordis、DeepSeek Flash、TypeScript、JavaScript 和 Python**。已实测取稿、制稿和手机排版，平台草稿保存仍未核实。

### 试一次带原文的摘录

在仓库根目录使用 Node.js 24，无需安装依赖或配置密钥。

```sh
node examples/transcript/src/cli.ts demo
node examples/transcript/src/eval.ts
```

用浏览器打开 `examples/transcript/out/offline/review.html`，展开行号核对原文。下面是**独立教学示例**用虚构数据生成的页面。它演示规则选句与校验，私有原型另有模型写作流程。

[![小岛书房虚构直播的核稿页，三条摘录分别标明原文行号和时间](examples/transcript/sample/preview.png)](examples/transcript/README.md)

[虚构输入](examples/transcript/fixtures/session.json) → [选句与校验](examples/transcript/src/workflow.ts) → [结构化结果](examples/transcript/sample/article.json) → [HTML 源文件](examples/transcript/sample/review.html)

**一个可复现实验**　把“报名 48 人，到场 36 人”里的两个数字互换。只检查数字集合的程序会放行，逐行比对可以拦截，但也会拒绝等义改写。因此我把严格摘录和自由写作分开评估。

[更多工作流实践](projects/field-notes.md) · [材料与依赖说明](NOTICE.md) · [GitHub / Brucejoy9](https://github.com/Brucejoy9)
