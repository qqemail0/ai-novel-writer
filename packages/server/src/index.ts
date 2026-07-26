import dotenv from 'dotenv';
import path from 'path';

// 加载根目录的.env文件
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config(); // 也尝试当前目录
import express from 'express';
import cors from 'cors';
import { ProjectRouter } from './routes/projects';
import { FileRouter } from './routes/files';
import { SkillRouter } from './routes/skills';
import { DB } from './db';

const app = express();
const db = new DB();

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.use('/api/projects', ProjectRouter(db));
app.use('/api/files', FileRouter(db));
app.use('/api/skills', SkillRouter());

// 获取模型列表
app.get('/api/models', async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.deepseek.com/v1';
    
    if (!apiKey) {
      // 返回默认模型列表
      return res.json({ 
        models: ['deepseek-chat', 'deepseek-reasoner'],
        source: 'default'
      });
    }

    // 尝试从API获取模型列表
    const response = await fetch(`${baseUrl}/models`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.ok) {
      const data = await response.json() as any;
      const models = data.data?.map((m: any) => m.id) || ['deepseek-chat', 'deepseek-reasoner'];
      res.json({ models, source: 'api' });
    } else {
      // 返回默认模型列表
      res.json({ 
        models: ['deepseek-chat', 'deepseek-reasoner'],
        source: 'default'
      });
    }
  } catch (error) {
    // 返回默认模型列表
    res.json({ 
      models: ['deepseek-chat', 'deepseek-reasoner'],
      source: 'default'
    });
  }
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 AI Novel Writer Server running on http://localhost:${PORT}`);
  console.log(`📦 DeepSeek API: ${process.env.OPENAI_BASE_URL || 'https://api.deepseek.com/v1'}`);
});
