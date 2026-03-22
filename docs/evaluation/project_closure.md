# DuiDa 项目评估 — 结案报告

## 结论

**DuiDa 项目暂停。将精力集中到 AIKuaiDa/popScript 的垂直行业价值上。**

---

## 一、项目概要

**DuiDa（对打）** 是从 AIKuaiDa（AI快打编剧室）中抽象出来的一个开源 npm 包，定位为"多角色结构化辩论框架"。核心理念是 *"CrewAI 让 agent 做事，DuiDa 让 agent 想事"*。

技术架构：TypeScript/ESM，三大抽象（Arena/Board/Bout），YAML 驱动，信号控制循环，支持 Gemini/OpenAI/Claude 三个模型适配器。

当前进度：Phase 1-3 已完成（引擎 + 适配器 + 模板），Phase 4 CLI 骨架搭好但功能未实现，Phase 5 未开始。

---

## 二、评估过程与关键讨论

### Round 1：竞品调研

在 GitHub 上搜索到 ~20 个相关项目，最相似的三个：

| 竞品 | 关系 |
|------|------|
| **Quorum**（quorum-cli） | 最强直接竞品，CLI 多模型辩论，但无 Recorder 模式、无 YAML 配置 |
| **debate-ai**（TonyGeez） | Web 对话平台，非框架，无结构化输出 |
| **MAD** | 学术研究项目，非生产工具 |

间接竞品：CrewAI（45k⭐）、AutoGen（40k⭐）、MetaGPT、ChatDev。

初步判断：DuiDa 有独创性（单次调用多角色 + Recorder 模式 + YAML 配置）。

### Round 2：用户质疑 → 反向分析

用户提出关键问题：*"没人做应该是这个东西没什么用吧？"*

深入研究后发现三个硬伤：

1. **"单次调用多角色"不是真正的多 Agent** — 学术研究证实独立 agent 准确率 88% vs 单次角色扮演 50%。DuiDa 本质上是 prompt 模板系统，不是多 agent 框架。
2. **框架太薄** — 核心逻辑（prompt 拼接 + LLM 调用 + JSON merge）可用 ~30 行代码替代，不够格做成独立框架。
3. **多 Agent 赛道整体退潮** — 2025 年行业共识是多 agent 被过度炒作，失败率 60-80%。

### Round 3：改成真正多 Agent？

用户追问：*"改成真正多 agent 呢？"*

结论：问题从"太薄"变成"撞巨头"。CrewAI 和 AutoGen 已经支持辩论模式、独立 agent 调用、多模型。一个人做的框架无法竞争。"辩论"只是多 agent 的一种编排模式，不需要独立框架。

### Round 4：讨论记录的价值

用户指出三点：
1. ChatGPT 要自己打字，用户想**列席**会议
2. 找人聊的成本和周期很高
3. 方法论文章早看过了，制片人时间宝贵

这修正了我之前的判断——"列席会议"不是 UX 糖，是产品核心体验。**"一键开会、列席旁听、拿到结论"这个场景确实没有低成本替代品。** 但这个价值属于 **popScript 产品**，不属于抽象框架。

### Round 5：人设壁垒

用户提出人设也是 AI 写的。分析后确认：
- 人设文本本身可被复制（AI 能写出类似质量的）
- 真正的壁垒是**完整的产品体验**：UI + autopilot + RAG + Bible 输出 + 多编剧室 + 付费体系
- 单独拆出任何一块（人设、引擎、模板）都不构成壁垒

---

## 三、最终决策

| 决策 | 理由 |
|------|------|
| ❌ DuiDa 暂停开发 | 通用框架太薄、撞巨头、赛道退潮 |
| ❌ 不发布 npm 包 | 用户基数太小，维护成本 > 价值 |
| ✅ **聚焦 AIKuaiDa/popScript** | 垂直行业价值明确，产品体验是真正的壁垒 |

---

## 四、AIKuaiDa 的核心价值定位

经过本次讨论，AIKuaiDa/popScript 的价值可以更清晰地表述为：

> **"一键召开 AI 编剧会议。制片人/导演列席旁听，不用打字，不用等人。会议结束自动产出结构化的 Story Bible。"**

这个价值的三个支撑点：

1. **无替代品的体验** — 不是 ChatGPT（要打字）、不是找人（贵且慢）、不是看文章（通用且旧）
2. **过程 + 结果绑定** — 讨论建立信任，Bible 提供交付物，两者缺一不可
3. **垂直领域深度** — 7 个编剧室、针对不同类型的角色设计、经过实战迭代的工作流

---

## 五、DuiDa 代码的处置建议

| 组件 | 建议 |
|------|------|
| `templates/screenwriting/*.yaml` | 可保留为参考，人设设计思路回流到 popScript |
| `src/engine.ts` | 不需要，popScript 已有更完善的 autopilot |
| `src/adapters/` | 不需要，popScript 有自己的 geminiService |
| 整个 repo | 保持 GitHub 存档状态，不再投入开发时间 |

---

## 六、产出物清单

| 文件 | 说明 |
|------|------|
| [competitive_analysis.md](file:///Users/oakfilm/.gemini/antigravity/brain/653210b6-344b-4742-9195-a93d83edbaad/competitive_analysis.md) | 竞品分析（~20 个项目对比） |
| [critical_value_assessment.md](file:///Users/oakfilm/.gemini/antigravity/brain/653210b6-344b-4742-9195-a93d83edbaad/critical_value_assessment.md) | 反向价值评估（含学术研究引用） |
| [walkthrough.md](file:///Users/oakfilm/.gemini/antigravity/brain/653210b6-344b-4742-9195-a93d83edbaad/walkthrough.md) | 本报告（项目结案总结） |
