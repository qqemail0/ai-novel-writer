import { Router, Request, Response } from 'express';
import { DB } from '../db';
import { FileManager } from '../file-manager';
import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';

export function ProjectRouter(db: DB): Router {
  const router = Router();
  const fileManager = new FileManager();

  // 创建新项目
  router.post('/', async (req: Request, res: Response) => {
    try {
      const { name, genre, model } = req.body;
      
      if (!name || !genre) {
        return res.status(400).json({ error: '请提供小说名称和类型' });
      }

      const id = uuidv4();
      const project = await db.createProject(id, name, genre, { targetChapters: 10, model });
      await fileManager.createNovelDirectory(id, name);

      res.json(project);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // 获取项目列表
  router.get('/', async (req: Request, res: Response) => {
    try {
      const projects = await db.listProjects();
      res.json(projects);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // 获取单个项目
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const project = await db.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // 开始写作 (SSE) - 使用DeepSeek API
  router.post('/:id/write', async (req: Request, res: Response) => {
    try {
      const project = await db.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ error: '项目不存在' });
      }

      const { prompt, model } = req.body;
      const apiKey = process.env.OPENAI_API_KEY;
      const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.deepseek.com/v1';

      // 设置SSE头
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');

      const sendEvent = (event: any) => {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      };

      // 如果没有API Key，使用模拟模式
      if (!apiKey) {
        sendEvent({ type: 'agent_start', agent: 'planner' });
        await delay(300);
        sendEvent({ type: 'agent_output', content: `📋 正在为"${project.name}"生成写作计划...\n\n` });
        await delay(300);
        sendEvent({ type: 'agent_complete', agent: 'planner' });

        sendEvent({ type: 'agent_start', agent: 'writer' });
        await delay(300);
        sendEvent({ type: 'agent_output', content: `✍️ 开始创作...\n\n## 第一章：启程\n\n` });
        await delay(200);
        sendEvent({ type: 'agent_output', content: `在这个${project.genre}故事中，我们将跟随主角展开一段精彩的旅程。\n\n` });
        await delay(200);
        sendEvent({ type: 'agent_output', content: `故事发生在${project.genre}的世界里，充满了未知与挑战。\n\n` });
        sendEvent({ type: 'agent_complete', agent: 'writer' });

        sendEvent({ type: 'agent_start', agent: 'reviewer' });
        await delay(300);
        sendEvent({ type: 'agent_output', content: `\n🔍 质量审查完成\n评分: 85/100\n优点: 情节引人入胜\n建议: 可增加更多细节\n` });
        sendEvent({ type: 'agent_complete', agent: 'reviewer' });

        sendEvent({ type: 'done' });
        res.end();
        return;
      }

      // 使用DeepSeek API进行真实写作
      const client = new OpenAI({
        apiKey,
        baseURL: baseUrl,
      });

      const selectedModel = model || process.env.DEFAULT_MODEL || 'deepseek-chat';

      // 阶段1: 规划
      sendEvent({ type: 'agent_start', agent: 'planner' });
      
      const plannerStream = await client.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: 'system', content: `你是一位专业的小说策划师。请为小说"${project.name}"（类型：${project.genre}）生成一个简短的故事大纲。要求：1. 故事梗概 2. 主要角色 3. 核心冲突。保持简洁，200字以内。` },
          { role: 'user', content: prompt || '请开始规划' },
        ],
        stream: true,
      });

      let outline = '';
      for await (const chunk of plannerStream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          outline += content;
          sendEvent({ type: 'agent_output', content });
        }
      }
      sendEvent({ type: 'agent_complete', agent: 'planner' });

      // 阶段2: 写作
      sendEvent({ type: 'agent_start', agent: 'writer' });
      
      const writerStream = await client.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: 'system', content: `你是一位专业的小说作家。请根据以下大纲创作小说的第一章。要求：1. 生动的场景描写 2. 自然的对话 3. 引人入胜的情节 4. 2000-3000字。避免AI写作痕迹，使用具体细节。` },
          { role: 'user', content: `大纲：\n${outline}\n\n请创作第一章。` },
        ],
        stream: true,
      });

      let chapterContent = '';
      for await (const chunk of writerStream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          chapterContent += content;
          sendEvent({ type: 'agent_output', content });
        }
      }
      sendEvent({ type: 'agent_complete', agent: 'writer' });

      // 保存章节到文件
      const chapters = await db.getChapters(project.id);
      const chapterNumber = chapters.length + 1;
      await fileManager.saveChapter(project.id, chapterNumber, chapterContent);
      
      // 同时保存大纲
      await fileManager.saveOutline(project.id, outline);

      // 阶段3: 审查
      sendEvent({ type: 'agent_start', agent: 'reviewer' });
      
      const reviewerStream = await client.chat.completions.create({
        model: selectedModel,
        messages: [
          { role: 'system', content: `你是一位专业的小说编辑。请审查以下章节内容，给出简短的质量评分和改进建议。格式：评分(0-100)、优点、建议。` },
          { role: 'user', content: chapterContent.slice(0, 2000) },
        ],
        stream: true,
      });

      let reviewContent = '';
      for await (const chunk of reviewerStream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          reviewContent += content;
          sendEvent({ type: 'agent_output', content });
        }
      }
      sendEvent({ type: 'agent_complete', agent: 'reviewer' });

      // 保存审查报告
      await fileManager.saveFile(project.id, 'review.md', reviewContent);

      sendEvent({ type: 'done' });
      res.end();
    } catch (error) {
      console.error('Write error:', error);
      res.write(`data: ${JSON.stringify({ type: 'error', message: String(error) })}\n\n`);
      res.end();
    }
  });

  // 获取项目文件
  router.get('/:id/files', async (req: Request, res: Response) => {
    try {
      const files = await fileManager.listFiles(req.params.id);
      res.json(files);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // 获取文件内容
  router.get('/:id/files/:path(*)', async (req: Request, res: Response) => {
    try {
      const content = await fileManager.readFile(req.params.id, req.params.path);
      if (content === null) {
        return res.status(404).json({ error: '文件不存在' });
      }
      res.json({ content });
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  return router;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
