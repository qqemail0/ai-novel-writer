import { Router, Request, Response } from 'express';
import { DB } from '../db';
import { WorkflowEngine } from '../pipeline/workflow';

export function WorkflowRouter(db: DB): Router {
  const router = Router();
  const engine = new WorkflowEngine(db);

  // 获取工作流状态
  router.get('/:novelId', (req: Request, res: Response) => {
    const state = engine.getState(req.params.novelId);
    if (!state) {
      return res.status(404).json({ error: 'Workflow not found' });
    }
    res.json({ state });
  });

  // 启动工作流（流式）
  router.get('/:novelId/start', async (req: Request, res: Response) => {
    const { novelId } = req.params;
    const project = db.getProject(novelId) as any;
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 设置SSE头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const metadata = JSON.parse(project.metadata || '{}');

    try {
      for await (const event of engine.executeWorkflow(
        novelId,
        project.name,
        project.genre,
        metadata.targetChapters || 10
      )) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
      res.write(`data: [DONE]\n\n`);
    } catch (error) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: String(error) })}\n\n`);
    }

    res.end();
  });

  // 暂停工作流
  router.post('/:novelId/pause', (req: Request, res: Response) => {
    const state = engine.getState(req.params.novelId);
    if (state) {
      state.isPaused = true;
    }
    res.json({ success: true });
  });

  // 继续工作流
  router.post('/:novelId/resume', (req: Request, res: Response) => {
    const state = engine.getState(req.params.novelId);
    if (state) {
      state.isPaused = false;
    }
    res.json({ success: true });
  });

  return router;
}
