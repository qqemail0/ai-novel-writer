import React, { useState, useEffect } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { WorkflowPanel } from './components/WorkflowPanel';
import { FileTree } from './components/FileTree';
import { SkillsPanel } from './components/SkillsPanel';

interface Project {
  id: string;
  name: string;
  genre: string;
  status: string;
}

function App() {
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [showSkills, setShowSkills] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectGenre, setNewProjectGenre] = useState('小说');
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedModel, setSelectedModel] = useState('deepseek-chat');
  const [models, setModels] = useState<string[]>(['deepseek-chat', 'deepseek-reasoner']);

  useEffect(() => {
    fetchProjects();
    fetchModels();
  }, []);

  // 当选中项目变化时，刷新文件树
  useEffect(() => {
    if (selectedProject) {
      // 触发文件树刷新
      window.dispatchEvent(new CustomEvent('refresh-file-tree', { detail: { novelId: selectedProject } }));
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      setProjects(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const fetchModels = async () => {
    try {
      const res = await fetch('/api/models');
      const data = await res.json();
      if (data.models && data.models.length > 0) {
        setModels(data.models);
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  };

  const createProject = async () => {
    if (!newProjectName.trim()) return;
    
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newProjectName, 
          genre: newProjectGenre,
          model: selectedModel 
        }),
      });
      const data = await res.json();
      if (data.id) {
        setSelectedProject(data.id);
        setShowNewProject(false);
        setNewProjectName('');
        fetchProjects();
      }
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  return (
    <div className="h-screen flex bg-gray-900 text-white">
      {/* 左侧面板 */}
      <div className="w-64 border-r border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-700">
          <h1 className="text-xl font-bold text-blue-400">AI Novel Writer</h1>
          <p className="text-sm text-gray-400 mt-1">专业AI小说写作Agent</p>
        </div>
        
        {/* 模型选择 */}
        <div className="p-4 border-b border-gray-700">
          <label className="text-xs text-gray-400 mb-1 block">AI模型</label>
          <select 
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
          >
            {models.map(model => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
        </div>

        {/* 项目选择 */}
        <div className="p-4 border-b border-gray-700">
          <select 
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm"
            value={selectedProject || ''}
            onChange={(e) => setSelectedProject(e.target.value || null)}
          >
            <option value="">选择项目...</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button 
            className="w-full mt-2 bg-blue-600 hover:bg-blue-700 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            onClick={() => setShowNewProject(true)}
          >
            + 新建项目
          </button>
        </div>

        {/* 文件树 */}
        <div className="flex-1 overflow-auto p-4">
          <h3 className="text-sm font-medium text-gray-400 mb-2">项目文件</h3>
          {selectedProject ? (
            <FileTree novelId={selectedProject} key={selectedProject} />
          ) : (
            <p className="text-xs text-gray-500">请先选择或创建项目</p>
          )}
        </div>

        {/* Skills按钮 */}
        <div className="p-4 border-t border-gray-700">
          <button
            className="w-full bg-gray-800 hover:bg-gray-700 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            onClick={() => setShowSkills(true)}
          >
            🛠️ 写作技能
          </button>
        </div>
      </div>

      {/* 中间面板 - 对话区 */}
      <div className="flex-1 flex flex-col">
        <ChatPanel 
          novelId={selectedProject} 
          model={selectedModel}
          onProjectCreated={(id) => {
            setSelectedProject(id);
            fetchProjects();
          }}
          onWritingComplete={() => {
            // 写作完成后刷新文件树
            window.dispatchEvent(new CustomEvent('refresh-file-tree', { detail: { novelId: selectedProject } }));
          }}
        />
      </div>

      {/* 右侧面板 */}
      <div className="w-80 border-l border-gray-700 flex flex-col">
        <WorkflowPanel novelId={selectedProject} />
      </div>

      {/* 新建项目弹窗 */}
      {showNewProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl w-[400px] p-6">
            <h2 className="text-lg font-bold mb-4">新建小说项目</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-1 block">小说名称</label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="输入小说名称..."
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">小说类型</label>
                <select
                  value={newProjectGenre}
                  onChange={(e) => setNewProjectGenre(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="玄幻">玄幻</option>
                  <option value="科幻">科幻</option>
                  <option value="都市">都市</option>
                  <option value="悬疑">悬疑</option>
                  <option value="言情">言情</option>
                  <option value="历史">历史</option>
                  <option value="武侠">武侠</option>
                  <option value="奇幻">奇幻</option>
                  <option value="恐怖">恐怖</option>
                  <option value="小说">其他</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">AI模型</label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  {models.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowNewProject(false)}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 rounded-lg px-4 py-2 font-medium transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={createProject}
                  disabled={!newProjectName.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg px-4 py-2 font-medium transition-colors"
                >
                  创建
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Skills弹窗 */}
      {showSkills && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl w-[600px] max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
              <h2 className="text-lg font-bold">写作技能</h2>
              <button 
                className="text-gray-400 hover:text-white"
                onClick={() => setShowSkills(false)}
              >
                ✕
              </button>
            </div>
            <div className="p-4 overflow-auto max-h-[60vh]">
              <SkillsPanel onSelect={(skill) => {
                console.log('Selected skill:', skill);
                setShowSkills(false);
              }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
