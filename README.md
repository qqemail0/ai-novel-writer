# AI Novel Writer

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)

> 专业级AI小说写作Agent - 流式输出、动态工作流、全流程可视化

<p align="center">
  <img src="docs/assets/screenshot.png" alt="AI Novel Writer Screenshot" width="800">
</p>

## ✨ 功能特性

| 功能 | 描述 |
|------|------|
| 🚀 **流式输出** | SSE实时打字机效果，逐字显示AI生成内容 |
| 🔄 **动态工作流** | AI自主决定写作流程（规划→写作→审查） |
| 📊 **全流程可视化** | 实时显示工作流进度、Agent状态、执行历史 |
| 📁 **自动文件管理** | 自动创建小说目录、大纲、章节文件 |
| 🛠️ **Skills系统** | 可插拔写作技能（大纲生成、角色塑造、世界观构建） |
| 🔒 **本地优先** | 数据存储在本地，隐私安全 |
| 🤖 **多模型支持** | 支持DeepSeek、OpenAI等兼容API |
| 📝 **质量检查** | AI自动审查内容质量，提供评分和改进建议 |

## 🎯 快速开始

### 环境要求

- Node.js >= 18.0
- pnpm >= 8.0
- DeepSeek API Key（或其他OpenAI兼容API）

### 安装

```bash
# 克隆项目
git clone https://github.com/your-username/ai-novel-writer.git
cd ai-novel-writer

# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
```

### 配置

编辑 `.env` 文件：

```bash
# DeepSeek API配置
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_BASE_URL=https://api.deepseek.com/v1

# 默认模型
DEFAULT_MODEL=deepseek-chat
```

### 启动

```bash
# 启动开发服务器
pnpm dev
```

打开浏览器访问 http://localhost:5173

## 📖 使用指南

### 1. 创建项目

1. 在左侧选择AI模型（deepseek-chat 或 deepseek-reasoner）
2. 点击"+ 新建项目"
3. 输入小说名称和类型
4. 点击"创建"

### 2. 开始创作

1. 在对话框输入写作指令（如"写一个科幻故事"）
2. AI会自动执行工作流：
   - **规划阶段**：生成故事大纲
   - **写作阶段**：创作章节内容
   - **审查阶段**：质量检查和评分
3. 右侧面板实时显示工作流进度
4. 左侧文件树显示生成的文件

### 3. 查看文件

- `outline.md` - 故事大纲
- `chapters/chapter-001.md` - 章节内容
- `review.md` - 审查报告
- `metadata.json` - 项目元数据

## 🏗️ 项目结构

```
ai-novel-writer/
├── packages/
│   ├── server/                    # 后端服务
│   │   └── src/
│   │       ├── agents/            # Agent系统
│   │       │   ├── base-agent.ts  # Agent基类
│   │       │   ├── planner.ts     # 规划Agent
│   │       │   ├── writer.ts      # 写作Agent
│   │       │   ├── reviewer.ts    # 审查Agent
│   │       │   └── manager.ts     # Agent管理器
│   │       ├── file-manager/      # 文件管理
│   │       ├── routes/            # API路由
│   │       ├── db/                # 数据库（JSON）
│   │       └── index.ts           # 入口
│   └── web/                       # 前端应用
│       └── src/
│           ├── components/        # React组件
│           │   ├── ChatPanel.tsx   # 对话面板
│           │   ├── WorkflowPanel.tsx # 工作流面板
│           │   ├── FileTree.tsx    # 文件树
│           │   └── SkillsPanel.tsx # Skills面板
│           ├── stores/            # Zustand状态
│           └── App.tsx            # 根组件
├── skills/                        # 内置写作技能
│   ├── storytelling/              # 故事叙述技巧
│   ├── character-development/     # 角色塑造
│   └── world-building/           # 世界观构建
├── output/                        # 小说输出目录
├── docs/                          # 项目文档
└── package.json                   # 根配置
```

## 🔧 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端** | React 18 + TypeScript | UI框架 |
| **UI** | Tailwind CSS | 样式系统 |
| **状态管理** | Zustand | 轻量级状态管理 |
| **后端** | Node.js + Express | API服务 |
| **AI** | OpenAI-compatible API | 支持DeepSeek、OpenAI等 |
| **流式** | SSE | Server-Sent Events |
| **存储** | JSON + 文件系统 | 本地持久化 |

## 🤖 Agent系统

### 工作流流程

```
用户输入 → [Planner Agent] → [Writer Agent] → [Reviewer Agent] → 完成
              ↓                 ↓                 ↓
           生成大纲          创作内容          质量审查
```

### Agent角色

| Agent | 职责 | 输入 | 输出 |
|-------|------|------|------|
| **Planner** | 生成写作计划和大纲 | 用户指令 | 故事大纲 |
| **Writer** | 创作章节内容 | 大纲 + 上下文 | 章节内容 |
| **Reviewer** | 审查内容质量 | 章节内容 | 质量评分 + 建议 |

## 📊 API接口

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/api/projects` | 获取项目列表 |
| `POST` | `/api/projects` | 创建新项目 |
| `GET` | `/api/projects/:id` | 获取项目详情 |
| `POST` | `/api/projects/:id/write` | 开始写作（SSE） |
| `GET` | `/api/projects/:id/files` | 获取文件树 |
| `GET` | `/api/skills` | 获取Skills列表 |
| `GET` | `/api/models` | 获取模型列表 |

## 🛠️ Skills系统

### 内置Skills

| Skill | 描述 |
|-------|------|
| **storytelling** | 故事叙述技巧（开场、情节、节奏） |
| **character-development** | 角色塑造（性格、背景、弧线） |
| **world-building** | 世界观构建（设定、历史、规则） |

### 自定义Skills

在 `skills/` 目录下创建新的SKILL.md文件即可扩展技能。

## 📝 开发指南

### 开发环境

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev
```

### 项目结构

- `packages/server/` - 后端服务
- `packages/web/` - 前端应用
- `skills/` - 内置写作技能
- `output/` - 小说输出目录

### 构建

```bash
# 构建所有包
pnpm build
```

## 🤝 贡献

欢迎贡献！请遵循以下步骤：

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🔗 相关项目

- [AI-Novel-Writing-Assistant](https://github.com/ExplosiveCoderflome/AI-Novel-Writing-Assistant) - 完整的AI小说写作助手
- [Kimi Writer](https://github.com/Doriandarko/kimi-writer) - 自主写作Agent
- [Vela](https://github.com/heider-x/vela) - AI写作IDE
- [Show Me The Story](https://github.com/Nigh/show-me-the-story) - Go实现的AI写作工具

## 📧 联系方式

- GitHub: [@your-username](https://github.com/your-username)
- Email: your-email@example.com

---

**如果这个项目对你有帮助，请给个Star支持一下！**
