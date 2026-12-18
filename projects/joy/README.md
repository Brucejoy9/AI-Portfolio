# JOY · 个人多终端智能体系统

**Personal Agent Across Devices**

A personal assistant prototype with a shared backend. The case study explores what happens when task status and delivery evidence disagree.

[作品集首页](../../README.md) · [状态回放代码](../../examples/research/delivery.py) · [测试](../../examples/research/test_labs.py)

## 电脑上的失败和手机里的结果，能同时成立吗

我希望把个人助理放在一个持续运行的后端上，让桌面和手机都能查看任务。日常工作按计划推进，需要确认的动作交给我。我负责提出这个需求、确定先做哪些工作流以及哪些结果需要核实。AI 编程工具参与了方案、实现与部署排查。

历史部署交接和运行核查记录描述了一个 Python、FastAPI 与 SQLite 后端，带调度器。桌面端承担部分本机交互，其他终端通过同一后端查看任务。核查时有服务运行记录，也有线程同步异常。这里描述的是当时的原型，未重新连接设备核实当前可用性。

一次转写任务因重复噪声未通过验收，稍后的检查记录却说交付界面已有摘要和图片。两个观察可能来自不同尝试。缺少能将这份成品与那次执行绑定的凭据，无法认定原任务成功，也无法认定用户什么都没收到。

## 把矛盾保留下来

我据此提出一个可以单独测试的规则。先对齐任务、尝试次数和成品标识，再合并执行结果与界面观察。后到的消息不能直接盖掉先前失败。

| 观察记录 | 示例给出的状态 | 下一步 |
| --- | --- | --- |
| 只有执行开始记录 | `started` | 等待执行结果 |
| 有输出，未观察到同一件成品 | `awaiting-evidence` | 核对接收端 |
| 任务被拒绝，另有可见记录 | `review-conflict` | 查明两条记录能否关联 |
| 同一次执行产出和可见记录指向相同版本 | `visible` | 确认界面可见，阅读与认可另计 |

[独立 Python 示例](../../examples/research/delivery.py)使用虚构事件，能处理乱序、重复上报、跨轮次误配和同一编号的冲突。它是根据这次复盘写的实验，原系统是否采用过相同算法尚未核实。

```sh
python3 -B examples/research/delivery.py
python3 -B examples/research/test_labs.py
```

实际输出中，第一次尝试为 `review-conflict`，第二次为 `visible`。示例不连接设备或发送消息。

## 还有哪些想法在研究中

跨设备可靠通知、长期个性化和多个模型共同讨论出现在后续研发计划里。现有材料不足以证明这些能力已稳定交付。对我来说，更值得优先验证的是一次中断后，各端能否解释同一份任务的来龙去脉。
