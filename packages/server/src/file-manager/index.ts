import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 使用项目根目录下的output文件夹
const OUTPUT_DIR = path.resolve(__dirname, '../../../../output');

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
}

export class FileManager {
  constructor() {
    this.ensureOutputDir();
  }

  private async ensureOutputDir() {
    try {
      await fs.access(OUTPUT_DIR);
    } catch {
      await fs.mkdir(OUTPUT_DIR, { recursive: true });
    }
  }

  async createNovelDirectory(novelId: string, name: string): Promise<void> {
    const novelDir = path.join(OUTPUT_DIR, novelId);
    
    // 创建目录结构
    await fs.mkdir(novelDir, { recursive: true });
    await fs.mkdir(path.join(novelDir, 'chapters'), { recursive: true });
    await fs.mkdir(path.join(novelDir, 'characters'), { recursive: true });
    await fs.mkdir(path.join(novelDir, 'worldbuilding'), { recursive: true });
    await fs.mkdir(path.join(novelDir, 'drafts'), { recursive: true });

    // 创建元数据文件
    const metadata = {
      name,
      createdAt: new Date().toISOString(),
      status: 'draft',
    };
    await fs.writeFile(
      path.join(novelDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    // 创建大纲模板
    const outlineTemplate = `# ${name} - 大纲

## 故事梗概

（待生成）

## 主要角色

（待生成）

## 章节大纲

（待生成）
`;
    await fs.writeFile(path.join(novelDir, 'outline.md'), outlineTemplate);
  }

  async saveChapter(novelId: string, chapterNumber: number, content: string): Promise<void> {
    const chapterPath = path.join(
      OUTPUT_DIR,
      novelId,
      'chapters',
      `chapter-${String(chapterNumber).padStart(3, '0')}.md`
    );
    
    await fs.writeFile(chapterPath, content);
  }

  async saveOutline(novelId: string, outline: string): Promise<void> {
    const outlinePath = path.join(OUTPUT_DIR, novelId, 'outline.md');
    await fs.writeFile(outlinePath, outline);
  }

  async saveCharacter(novelId: string, name: string, content: string): Promise<void> {
    const characterPath = path.join(
      OUTPUT_DIR,
      novelId,
      'characters',
      `${name.toLowerCase().replace(/\s+/g, '-')}.md`
    );
    await fs.writeFile(characterPath, content);
  }

  async saveFile(novelId: string, filePath: string, content: string): Promise<void> {
    const fullPath = path.join(OUTPUT_DIR, novelId, filePath);
    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, content);
  }

  async readFile(novelId: string, filePath: string): Promise<string | null> {
    try {
      const fullPath = path.join(OUTPUT_DIR, novelId, filePath);
      return await fs.readFile(fullPath, 'utf-8');
    } catch {
      return null;
    }
  }

  async listFiles(novelId: string): Promise<FileNode[]> {
    const novelDir = path.join(OUTPUT_DIR, novelId);
    return this.buildFileTree(novelDir, novelId);
  }

  private async buildFileTree(dirPath: string, basePath: string): Promise<FileNode[]> {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const nodes: FileNode[] = [];

    for (const entry of entries) {
      const relativePath = path.relative(basePath, path.join(dirPath, entry.name));
      
      if (entry.isDirectory()) {
        const children = await this.buildFileTree(
          path.join(dirPath, entry.name),
          basePath
        );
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
}
