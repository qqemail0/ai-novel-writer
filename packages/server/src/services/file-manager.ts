import fs from 'fs/promises';
import path from 'path';

export interface NovelProject {
  id: string;
  name: string;
  genre: string;
  outline?: string;
  chapters: ChapterInfo[];
  characters: CharacterInfo[];
  createdAt: string;
  updatedAt: string;
}

export interface ChapterInfo {
  number: number;
  title: string;
  filePath: string;
  wordCount: number;
  status: 'draft' | 'reviewed' | 'completed';
}

export interface CharacterInfo {
  name: string;
  role: string;
  description: string;
}

export class NovelFileManager {
  private basePath: string;

  constructor(basePath: string = './output') {
    this.basePath = basePath;
  }

  async createProject(name: string, genre: string): Promise<string> {
    const projectId = `${Date.now()}-${name.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')}`;
    const projectPath = path.join(this.basePath, projectId);

    // 创建目录结构
    await fs.mkdir(projectPath, { recursive: true });
    await fs.mkdir(path.join(projectPath, 'chapters'), { recursive: true });
    await fs.mkdir(path.join(projectPath, 'characters'), { recursive: true });
    await fs.mkdir(path.join(projectPath, 'worldbuilding'), { recursive: true });

    // 创建元数据文件
    const metadata: NovelProject = {
      id: projectId,
      name,
      genre,
      chapters: [],
      characters: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await fs.writeFile(
      path.join(projectPath, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    // 创建大纲文件
    await fs.writeFile(
      path.join(projectPath, 'outline.md'),
      `# ${name}\n\n## 大纲\n\n（等待AI生成）\n`
    );

    return projectId;
  }

  async getProject(projectId: string): Promise<NovelProject> {
    const projectPath = path.join(this.basePath, projectId);
    const metadataPath = path.join(projectPath, 'metadata.json');
    
    const data = await fs.readFile(metadataPath, 'utf-8');
    return JSON.parse(data);
  }

  async listProjects(): Promise<NovelProject[]> {
    try {
      await fs.mkdir(this.basePath, { recursive: true });
      const entries = await fs.readdir(this.basePath);
      const projects: NovelProject[] = [];

      for (const entry of entries) {
        try {
          const project = await this.getProject(entry);
          projects.push(project);
        } catch {
          // 跳过无效目录
        }
      }

      return projects.sort((a, b) => 
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    } catch {
      return [];
    }
  }

  async saveChapter(
    projectId: string,
    chapterNumber: number,
    title: string,
    content: string
  ): Promise<string> {
    const projectPath = path.join(this.basePath, projectId);
    const fileName = `chapter-${String(chapterNumber).padStart(3, '0')}-${title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')}.md`;
    const filePath = path.join(projectPath, 'chapters', fileName);

    // 写入章节文件
    const fileContent = `# 第${chapterNumber}章 ${title}\n\n${content}`;
    await fs.writeFile(filePath, fileContent);

    // 更新元数据
    const project = await this.getProject(projectId);
    const existingIndex = project.chapters.findIndex(c => c.number === chapterNumber);
    
    const chapterInfo: ChapterInfo = {
      number: chapterNumber,
      title,
      filePath: `chapters/${fileName}`,
      wordCount: content.length,
      status: 'draft',
    };

    if (existingIndex >= 0) {
      project.chapters[existingIndex] = chapterInfo;
    } else {
      project.chapters.push(chapterInfo);
    }

    project.updatedAt = new Date().toISOString();
    await fs.writeFile(
      path.join(projectPath, 'metadata.json'),
      JSON.stringify(project, null, 2)
    );

    return filePath;
  }

  async saveOutline(projectId: string, outline: string): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);
    await fs.writeFile(path.join(projectPath, 'outline.md'), outline);

    // 更新元数据
    const project = await this.getProject(projectId);
    project.outline = outline;
    project.updatedAt = new Date().toISOString();
    await fs.writeFile(
      path.join(projectPath, 'metadata.json'),
      JSON.stringify(project, null, 2)
    );
  }

  async saveCharacter(
    projectId: string,
    name: string,
    role: string,
    description: string
  ): Promise<void> {
    const projectPath = path.join(this.basePath, projectId);
    const fileName = `${name.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')}.md`;
    
    const content = `# ${name}\n\n**角色类型**: ${role}\n\n## 描述\n\n${description}`;
    await fs.writeFile(path.join(projectPath, 'characters', fileName), content);

    // 更新元数据
    const project = await this.getProject(projectId);
    project.characters.push({ name, role, description });
    project.updatedAt = new Date().toISOString();
    await fs.writeFile(
      path.join(projectPath, 'metadata.json'),
      JSON.stringify(project, null, 2)
    );
  }

  async getFileTree(projectId: string): Promise<FileNode[]> {
    const projectPath = path.join(this.basePath, projectId);
    return this.buildFileTree(projectPath, projectPath);
  }

  private async buildFileTree(dirPath: string, basePath: string): Promise<FileNode[]> {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const nodes: FileNode[] = [];

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.relative(basePath, fullPath);

      if (entry.isDirectory()) {
        const children = await this.buildFileTree(fullPath, basePath);
        nodes.push({
          name: entry.name,
          path: relativePath,
          type: 'directory',
          children,
        });
      } else {
        nodes.push({
          name: entry.name,
          path: relativePath,
          type: 'file',
        });
      }
    }

    return nodes.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'directory' ? -1 : 1;
    });
  }

  async readFile(projectId: string, filePath: string): Promise<string> {
    const fullPath = path.join(this.basePath, projectId, filePath);
    return fs.readFile(fullPath, 'utf-8');
  }
}

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
}
