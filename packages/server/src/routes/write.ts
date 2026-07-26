import { Router, Request, Response } from 'express';
import { DB } from '../db';
import { AgentManager, WorkflowEvent } from '../agents/manager';
import { FileManager } from '../file-manager';

export function WriteRouter(db: DB): Router {
  const router = Router();
  const agentManager = new AgentManager();
  const fileManager = new FileManager();

  // 开始写作（SSE流式输出）
  router.post('/:id/write', async (req: Request, res: Response) => {
    const { id } = req.params;
    const { chapter = 1 } = req.body;

    const project = db.getProject(id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 设置SSE响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const metadata = JSON.parse((project as any).metadata || '{}');
    
    const context = {
      novelId: id,
      novelName: (project as any).name,
      genre: (project as any).genre,
      currentChapter: chapter,
      totalChapters: metadata.targetChapters || 10,
    };

    try {
      // 获取前一章内容
      if (chapter > 1) {
        const chapters = db.getChapters(id) as any[];
        const prevChapter = chapters.find((c: any) => c.number === chapter - 1);
        if (prevChapter) {
          (context as any).previousContent = prevChapter.content;
        }
      }

      // 获取大纲
      const outline = await fileManager.readFile(id, 'outline.md');
      if (outline) {
        (context as any).outline = outline;
      }

      // 执行工作流
      for await (const event of agentManager.executeWorkflow(context)) {
        const sseEvent = formatSSEEvent(event);
        res.write(sseEvent);
      }

      // 写入完成
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      console.error('Write error:', error);
      res.write(`data: ${JSON.stringify({ type: 'error', message: String(error) })}\n\n`);
      res.end();
    }
  });

  // 获取工作流状态
  router.get('/:id/workflow', (req: Request, res: Response) => {
    const state = agentManager.getState(req.params.id);
    res.json({ state });
  });

  return router;
}

function formatSSEEvent(event: WorkflowEvent): string {
  const data = JSON.stringify(event);
  return `data: ${data}\n\n`;
}
