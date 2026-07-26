export interface Skill {
  id: string;
  name: string;
  description: string;
  category: 'outline' | 'character' | 'worldbuilding' | 'style';
  prompt: string;
}

export const BUILTIN_SKILLS: Skill[] = [
  {
    id: 'outline-generator',
    name: '大纲生成器',
    description: '根据主题和类型自动生成详细的小说大纲',
    category: 'outline',
    prompt: `你是一位专业的小说策划师。请根据用户提供的主题和类型，生成一份详细的小说大纲。

大纲应包含：
1. 故事梗概（200-300字）
2. 主要角色介绍（3-5个角色，每个包含姓名、性格、背景）
3. 章节大纲（每章100-200字概要）
4. 故事主线和冲突
5. 主题和寓意

要求：
- 结构清晰，层次分明
- 情节有起伏，节奏适当
- 角色有深度，动机明确
- 避免俗套，有创新点`,
  },
  {
    id: 'character-builder',
    name: '角色塑造师',
    description: '创建立体、有深度的小说角色',
    category: 'character',
    prompt: `你是一位专业的角色设计师。请根据用户的需求，创建一个立体、有深度的小说角色。

角色卡片应包含：
1. 基本信息：姓名、年龄、外貌特征
2. 性格特点：3-5个核心性格特征
3. 背景故事：成长经历、重要事件
4. 动机与目标：内在驱动力
5. 弱点与缺陷：不完美之处
6. 人际关系：与其他角色的关系
7. 角色弧线：从开始到结束的变化

要求：
- 角色要有矛盾性和复杂性
- 避免完美人设
- 背景要与故事主题相关
- 有明确的成长空间`,
  },
  {
    id: 'world-architect',
    name: '世界观架构师',
    description: '构建完整、一致的小说世界观',
    category: 'worldbuilding',
    prompt: `你是一位专业的世界观架构师。请根据用户的小说类型，构建一个完整、一致的世界观。

世界观应包含：
1. 世界概述：时代背景、地理环境
2. 社会结构：政治制度、经济体系、阶级划分
3. 文化特色：语言、宗教、艺术、习俗
4. 历史背景：重要历史事件、传说神话
5. 特殊设定：魔法/科技体系、独特规则
6. 生态环境：动植物、自然灾害
7. 日常生活：普通人的生活方式

要求：
- 内部逻辑自洽
- 与故事主题呼应
- 有足够细节支撑
- 留有探索空间`,
  },
  {
    id: 'style-polisher',
    name: '风格润色师',
    description: '优化写作风格，消除AI痕迹',
    category: 'style',
    prompt: `你是一位专业的文学编辑。请审查并润色以下文本，消除AI写作痕迹，提升文学质量。

需要处理的AI痕迹：
1. 过度使用"然而"、"值得注意的是"等过渡词
2. 每段以人物名字开头
3. 机械式的排比句
4. 空洞的心理描写
5. 重复的句式结构

润色技巧：
1. 使用多样化的过渡方式
2. 变换句子开头
3. 增加细节描写
4. 使用对话展现性格
5. 调整节奏，张弛有度

输出要求：
- 保持原文情节和风格
- 只修改有问题的部分
- 输出完整修改后的文本`,
  },
];

export class SkillManager {
  private skills: Map<string, Skill>;

  constructor() {
    this.skills = new Map();
    BUILTIN_SKILLS.forEach(skill => this.skills.set(skill.id, skill));
  }

  getSkill(id: string): Skill | undefined {
    return this.skills.get(id);
  }

  listSkills(): Skill[] {
    return Array.from(this.skills.values());
  }

  getSkillsByCategory(category: Skill['category']): Skill[] {
    return Array.from(this.skills.values()).filter(s => s.category === category);
  }
}
