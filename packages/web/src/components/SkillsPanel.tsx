import { useState, useEffect } from 'react';

interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
}

interface SkillsPanelProps {
  onSelect?: (skill: Skill) => void;
}

export function SkillsPanel({ onSelect }: SkillsPanelProps) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSkills();
  }, []);

  const loadSkills = async () => {
    try {
      const response = await fetch('/api/skills');
      const data = await response.json();
      setSkills(data.skills || []);
    } catch (error) {
      console.error('Failed to load skills:', error);
    } finally {
      setLoading(false);
    }
  };

  const categoryColors: Record<string, string> = {
    outline: 'bg-blue-600',
    character: 'bg-purple-600',
    worldbuilding: 'bg-green-600',
    style: 'bg-orange-600',
  };

  const categoryLabels: Record<string, string> = {
    outline: '大纲',
    character: '角色',
    worldbuilding: '世界观',
    style: '风格',
  };

  if (loading) {
    return (
      <div className="text-center text-gray-500 py-4">
        <div className="inline-flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <span>加载中...</span>
        </div>
      </div>
    );
  }

  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {} as Record<string, Skill[]>);

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([category, categorySkills]) => (
        <div key={category}>
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-2 py-0.5 rounded text-xs text-white ${categoryColors[category] || 'bg-gray-600'}`}>
              {categoryLabels[category] || category}
            </span>
          </div>
          
          <div className="space-y-2">
            {categorySkills.map((skill) => (
              <button
                key={skill.id}
                onClick={() => onSelect?.(skill)}
                className="w-full text-left p-3 bg-gray-800 hover:bg-gray-750 rounded-lg transition-colors border border-gray-700 hover:border-primary-500"
              >
                <div className="font-medium text-sm">{skill.name}</div>
                <div className="text-xs text-gray-400 mt-1">{skill.description}</div>
              </button>
            ))}
          </div>
        </div>
      ))}

      {skills.length === 0 && (
        <div className="text-center text-gray-500 py-8">暂无可用技能</div>
      )}
    </div>
  );
}
