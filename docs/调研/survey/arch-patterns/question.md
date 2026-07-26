# Research Question: AI 小说写作 Agent 架构模式

## 核心问题
AI 小说写作 Agent 应该采用什么样的软件架构模式？涵盖多 Agent 协作、工作流引擎、文件管理、流式输出、质量检查五个维度。

## 子问题

### Q1: 多 Agent 架构模式
- 单 Agent vs 多 Agent 协作的取舍？
- Agent 角色如何设计（Planner/Writer/Reviewer/Editor）？
- Agent 间通信机制（共享状态 vs 消息传递 vs 黑板模式）？

### Q2: 工作流引擎模式
- 固定 Pipeline vs 动态工作流的适用场景？
- 状态机 vs 事件驱动模式的优劣？
- 工作流可视化方案（Mermaid/DAG/自定义）？

### Q3: 文件管理架构
- 项目目录结构如何设计？
- 如何集成 Git 版本控制？
- 文件监听和同步机制？

### Q4: 流式输出架构
- SSE vs WebSocket vs gRPC streaming 的选择？
- 前端流式渲染方案？
- 断点续传机制？

### Q5: 质量检查架构
- 审查流程如何设计？
- 质量评分机制？
- 反馈循环设计？

## 关键词变体
- AI writing agent architecture
- multi-agent novel writing system
- LLM-based creative writing workflow
- story generation agent framework
- AI co-authoring architecture
- streaming LLM output architecture
- quality assurance AI writing
- agent orchestration patterns

## 理想答案
一份完整的架构调研报告，包含：
1. 各维度的方案对比分析
2. Mermaid 架构图
3. 最佳实践推荐
4. 实际案例参考（开源项目/论文）
