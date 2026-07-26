import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

export interface NovelProject {
  id: string;
  name: string;
  genre: string;
  status: 'draft' | 'writing' | 'completed';
  metadata: object;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  projectId: string;
  number: number;
  title: string;
  content: string;
  status: 'draft' | 'writing' | 'reviewed' | 'completed';
  wordCount: number;
  qualityScore?: number;
  createdAt: string;
  updatedAt: string;
}

export class DB {
  private dataDir: string;

  constructor() {
    this.dataDir = DATA_DIR;
    this.ensureDir();
  }

  private async ensureDir() {
    try {
      await fs.access(this.dataDir);
    } catch {
      await fs.mkdir(this.dataDir, { recursive: true });
    }
  }

  private async readJson<T>(filename: string): Promise<T[]> {
    try {
      const content = await fs.readFile(path.join(this.dataDir, filename), 'utf-8');
      return JSON.parse(content);
    } catch {
      return [];
    }
  }

  private async writeJson<T>(filename: string, data: T[]): Promise<void> {
    await fs.writeFile(
      path.join(this.dataDir, filename),
      JSON.stringify(data, null, 2)
    );
  }

  // 项目操作
  async createProject(id: string, name: string, genre: string, metadata: object = {}): Promise<NovelProject> {
    const projects = await this.readJson<NovelProject>('projects.json');
    const project: NovelProject = {
      id,
      name,
      genre,
      status: 'draft',
      metadata,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    projects.push(project);
    await this.writeJson('projects.json', projects);
    return project;
  }

  async getProject(id: string): Promise<NovelProject | null> {
    const projects = await this.readJson<NovelProject>('projects.json');
    return projects.find(p => p.id === id) || null;
  }

  async listProjects(): Promise<NovelProject[]> {
    return this.readJson<NovelProject>('projects.json');
  }

  async updateProject(id: string, updates: Partial<NovelProject>): Promise<void> {
    const projects = await this.readJson<NovelProject>('projects.json');
    const index = projects.findIndex(p => p.id === id);
    if (index !== -1) {
      projects[index] = { ...projects[index], ...updates, updatedAt: new Date().toISOString() };
      await this.writeJson('projects.json', projects);
    }
  }

  // 章节操作
  async createChapter(id: string, projectId: string, number: number, title: string): Promise<Chapter> {
    const chapters = await this.readJson<Chapter>('chapters.json');
    const chapter: Chapter = {
      id,
      projectId,
      number,
      title,
      content: '',
      status: 'draft',
      wordCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    chapters.push(chapter);
    await this.writeJson('chapters.json', chapters);
    return chapter;
  }

  async getChapters(projectId: string): Promise<Chapter[]> {
    const chapters = await this.readJson<Chapter>('chapters.json');
    return chapters
      .filter(c => c.projectId === projectId)
      .sort((a, b) => a.number - b.number);
  }

  async updateChapter(id: string, updates: Partial<Chapter>): Promise<void> {
    const chapters = await this.readJson<Chapter>('chapters.json');
    const index = chapters.findIndex(c => c.id === id);
    if (index !== -1) {
      chapters[index] = { ...chapters[index], ...updates, updatedAt: new Date().toISOString() };
      await this.writeJson('chapters.json', chapters);
    }
  }

  // 工作流历史
  async addWorkflowHistory(projectId: string, phase: string, agent: string, action: string, duration: number): Promise<void> {
    const history = await this.readJson<any>('workflow_history.json');
    history.push({
      projectId,
      phase,
      agent,
      action,
      duration,
      createdAt: new Date().toISOString(),
    });
    await this.writeJson('workflow_history.json', history);
  }

  async getWorkflowHistory(projectId: string): Promise<any[]> {
    const history = await this.readJson<any>('workflow_history.json');
    return history.filter(h => h.projectId === projectId);
  }

  // 消息历史
  async addMessage(projectId: string, role: string, content: string, agent?: string): Promise<void> {
    const messages = await this.readJson<any>('messages.json');
    messages.push({
      projectId,
      role,
      content,
      agent,
      createdAt: new Date().toISOString(),
    });
    await this.writeJson('messages.json', messages);
  }

  async getMessages(projectId: string): Promise<any[]> {
    const messages = await this.readJson<any>('messages.json');
    return messages.filter(m => m.projectId === projectId);
  }
}
