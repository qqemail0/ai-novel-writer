import { Router, Request, Response } from 'express';
import { FileManager } from '../file-manager';

export function FileRouter(): Router {
  const router = Router();
  const fileManager = new FileManager();

  // 获取文件树
  router.get('/:novelId/tree', async (req: Request, res: Response) => {
    try {
      const tree = await fileManager.listFiles(req.params.novelId);
      res.json({ tree });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get file tree' });
    }
  });

  // 获取文件内容
  router.get('/:novelId/*', async (req: Request, res: Response) => {
    try {
      const filePath = req.params[0];
      const content = await fileManager.readFile(req.params.novelId, filePath);
      
      if (content === null) {
        return res.status(404).json({ error: 'File not found' });
      }
      
      res.json({ content, path: filePath });
    } catch (error) {
      res.status(500).json({ error: 'Failed to read file' });
    }
  });

  // 保存文件内容
  router.put('/:novelId/*', async (req: Request, res: Response) => {
    try {
      const filePath = req.params[0];
      const { content } = req.body;
      
      // 根据文件类型调用不同的保存方法
      if (filePath === 'outline.md') {
        await fileManager.saveOutline(req.params.novelId, content);
      } else if (filePath.startsWith('chapters/')) {
        const chapterNum = parseInt(filePath.split('-')[1]) || 1;
        await fileManager.saveChapter(req.params.novelId, chapterNum, content);
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save file' });
    }
  });

  return router;
}
