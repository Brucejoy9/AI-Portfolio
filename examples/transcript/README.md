# 从逐字稿到可核对的 HTML

**Transcript Review Lab** · Offline, source-linked extraction with an optional model selector.

[作品集首页](../../README.md) · [原型设计](../../projects/redbay/architecture.md) · [输入](fixtures/session.json) · [结果 JSON](sample/article.json) · [测试](test/pipeline.test.ts)

这是为作品集独立编写的教学程序，使用全虚构的社区书房直播。它把 REDBAY 的三个问题缩小到可以逐行检查的范围。怎样接续一个暂停的任务，怎样限制模型能给出的结果，怎样核对摘录来自哪一行。

## 运行

安装 Node.js 24，或使用已验证的 22.22.1。代码直接运行可擦除类型的 TypeScript，默认只依赖 Node.js 内置模块。无需 `npm install`、联网或密钥。以下命令从仓库根目录运行。

```sh
node examples/transcript/src/cli.ts demo
node examples/transcript/src/eval.ts
node --test examples/transcript/test/pipeline.test.ts
```

用浏览器打开 `examples/transcript/out/offline/review.html`，点击每条摘录下的“核对原文”。在 GitHub 网页中，可直接看下面的截图，或下载 [单文件 HTML](sample/review.html) 后打开。

![实际生成的虚构书房活动核稿页](sample/preview.png)

### 实际输出

首次运行在空输出目录得到以下摘要。已保存的 [article.json](sample/article.json) 与 [review.html](sample/review.html) 由测试逐字节核对。

```json
{"result":"created","mode":"offline","lines":9,"quotes":3,"status":"needs-human-review"}
```

9 行里有 6 行无标签主讲正文，分为 3 段，默认选中第 2、5、8 行。再次运行得到 `reused`。示例只保证摘录能指回原文，选句可能漏掉重点，原话本身也可能有误。

### 手动暂停和恢复

```sh
node examples/transcript/src/cli.ts start
node examples/transcript/src/cli.ts confirm
```

`start` 只写入任务快照。确认无标签正文属于同一主讲后，再执行 `confirm`。`demo` 为内置虚构样本模拟了这次确认。已标注的主持、观众行不会进入候选。输入变动后旧快照失效，想试另一份虚构输入时，请在新副本运行或先将原 `out` 文件夹改名留存。

## 代码阅读顺序

| 文件 | 可以核查的行为 |
| --- | --- |
| [contracts.ts](src/contracts.ts) | 校验未知输入、字段集合、时间顺序、角色、行号和长度 |
| [workflow.ts](src/workflow.ts) | 有限中文句式识别、输入摘要绑定、主讲确认、分段和逐行核对 |
| [runner.ts](src/runner.ts) | 任务快照、可选模型进程、独占创建、结果冲突检查和目录重命名 |
| [render.ts](src/render.ts) | 转义标题与正文，嵌入来源上下文，生成无外部资源的单文件 HTML |
| [usage.ts](src/usage.ts) | 回放模拟的 Token 预留、用量回执、重复与冲突 |
| [eval.ts](src/eval.ts) | 比较仅检查数字和整行引用两种判据 |

分段按主持或观众插话切开，连续主讲每段最多 12 行、1,000 个 UTF-16 编码单元。过长单行直接拒绝。输入限 10,000 行，时间格式为两位分钟和两位秒。候选必须按段各选一行，保留完整原话。401 行合成长稿测试检查行号连续性和末尾覆盖。

## 一个小型对照实验

将同一份[人工构造的样本](fixtures/cases.json)分别交给两种检查器。左侧只比对排序后的数字串，右侧按行号逐字核对。用 `node examples/transcript/src/eval.ts` 可复算下表。

| 样本 | 仅比数字 | 整行核对 |
| --- | --- | --- |
| 原句 | 通过 | 通过 |
| 同段第二句 | 通过 | 通过 |
| 交换归属 | 通过 | 拒绝 |
| 改变单位 | 通过 | 拒绝 |
| 删掉前提 | 通过 | 拒绝 |
| 改写否定 | 通过 | 拒绝 |
| 捏造数字 | 拒绝 | 拒绝 |
| 等义改写 | 通过 | 拒绝 |

这几条样本用来展示故障机制。没有数字的句子即使颠倒否定，两个空数字集合也会相等。严格引用保住了原话，却无法给忠实的改写打分。这组结果不估计真实模型的准确率。

## 回执迟到时，还剩多少 Token

[计量实验](src/usage.ts)单独回放虚构回执。测试给定 500 Token 预算，一次写作先预留 200，回执显示输入 80、其中缓存命中 30、输出 20。按此处约定缓存包含在输入中，这次合计消耗 100。另一次编辑预留 200 且没有回执，可用额度还剩 200。

同一尝试的重复回执只结算一次，迟到的预留不会覆盖已结算结果。冲突回执、缓存超过输入或预算不足会抛出错误。这是用量核对练习，不推算真实费用，也没有挂接到下方的外部程序。

## 可选模型选句

默认演示不会调用模型。若已有可信的本地模型命令行程序，可以让它从标准输入读取提示，并向标准输出写一个 JSON 对象。例如本机已配置相应模型时可以使用下面的形式，将 `MODEL_NAME` 换为本地模型名。

```sh
node examples/transcript/src/cli.ts start
node examples/transcript/src/cli.ts confirm-model ollama run MODEL_NAME --format json
```

命令会把主讲分段交给指定程序。只用虚构数据，自行确认程序和模型的运行位置。外部程序的网络、下载及计费行为由其配置决定。不要在参数中放凭据。返回结构为 `{"selections":[{"line":2,"quote":"完整原话"}]}`，每段一个对象，最终按原文复验。

程序限制提示字节数、输出缓冲和等待时间，调用前创建占用文件。失败或结果不明时，同一目录拒绝再次发起。先检查原尝试，再决定是否另开目录。该限制只针对单个受信任的本地工作目录，不能跨设备去重，也不提供分布式事务保证。

本次用替身进程验证标准输入输出、异常退出和非法 JSON。未调用真实模型，未测量 Token 或费用。私有产品中的 DSH、插件、真实模型服务、付费账本、Word 解析和外部平台均未随例子提供。
