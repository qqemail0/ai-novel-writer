import { Router, Request, Response } from 'express';
import { SkillManager } from '../skills';

export function SkillRouter(): Router {
  const router = Router();
  const skillManager = new SkillManager();

  // 获取所有Skills
  router.get('/', (req: Request, res: Response) => {
    try {
      const skills = skillManager.listSkills();
      res.json(skills);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // 获取单个Skill
  router.get('/:id', (req: Request, res: Response) => {
    try {
      const skill = skillManager.getSkill(req.params.id);
      if (!skill) {
        return res.status(404).json({ error: 'Skill不存在' });
      }
      res.json(skill);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  // 获取某类别的Skills
  router.get('/category/:category', (req: Request, res: Response) => {
    try {
      const skills = skillManager.getSkillsByCategory(req.params.category as any);
      res.json(skills);
    } catch (error) {
      res.status(500).json({ error: String(error) });
    }
  });

  return router;
}
