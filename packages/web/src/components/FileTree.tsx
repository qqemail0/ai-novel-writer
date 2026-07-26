import { useState, useEffect } from 'react';

interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  expanded?: boolean;
}

interface FileTreeProps {
  novelId: string;
}

export function FileTree({ novelId }: FileTreeProps) {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/projects/${novelId}/files`);
      const data = await response.json();
      setFiles(Array.isArray(data) ? data : data.tree || []);
    } catch (error) {
      console.error('Failed to load files:', error);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (novelId) {
      loadFiles();
    }
  }, [novelId]);

  // 监听刷新事件
  useEffect(() => {
    const handleRefresh = (e: CustomEvent) => {
      if (e.detail?.novelId === novelId) {
        loadFiles();
      }
    };
    window.addEventListener('refresh-file-tree', handleRefresh as EventListener);
    return () => window.removeEventListener('refresh-file-tree', handleRefresh as EventListener);
  }, [novelId]);

  const handleFileClick = async (node: FileNode) => {
    if (node.type === 'directory') {
      // 切换展开状态
      const toggleExpand = (nodes: FileNode[]): FileNode[] => {
        return nodes.map(n => {
          if (n.path === node.path) {
            return { ...n, expanded: !n.expanded };
          }
          if (n.children) {
            return { ...n, children: toggleExpand(n.children) };
          }
          return n;
        });
      };
      setFiles(toggleExpand(files));
    } else {
      // 读取文件内容
      setSelectedFile(node.path);
      try {
        const response = await fetch(`/api/projects/${novelId}/files/${node.path}`);
        const data = await response.json();
        setFileContent(data.content);
      } catch (error) {
        setFileContent('无法读取文件内容');
      }
    }
  };

  if (loading) {
    return (
      <div className="text-center text-gray-500 py-4">
        <div className="inline-flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">加载中...</span>
        </div>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="text-center text-gray-500 py-4 text-sm">
        暂无文件，请开始写作
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {files.map((node) => (
        <TreeNode 
          key={node.path} 
          node={node} 
          level={0} 
          onSelect={handleFileClick}
          selectedFile={selectedFile}
        />
      ))}
      
      {/* 文件内容预览 */}
      {selectedFile && fileContent && (
        <div className="mt-4 p-3 bg-gray-800 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-400">{selectedFile}</span>
            <button 
              onClick={() => { setSelectedFile(null); setFileContent(null); }}
              className="text-xs text-gray-500 hover:text-white"
            >
              ✕
            </button>
          </div>
          <pre className="text-xs text-gray-300 whitespace-pre-wrap max-h-48 overflow-auto">
            {fileContent}
          </pre>
        </div>
      )}
    </div>
  );
}

function TreeNode({ 
  node, 
  level, 
  onSelect,
  selectedFile
}: { 
  node: FileNode; 
  level: number;
  onSelect: (node: FileNode) => void;
  selectedFile: string | null;
}) {
  const paddingLeft = `${level * 12 + 8}px`;
  const isDirectory = node.type === 'directory';
  const isSelected = selectedFile === node.path;

  return (
    <div>
      <div
        className={`flex items-center gap-2 py-1 px-2 rounded cursor-pointer text-sm ${
          isSelected ? 'bg-blue-900/30 text-blue-400' : 'hover:bg-gray-800'
        }`}
        style={{ paddingLeft }}
        onClick={() => onSelect(node)}
      >
        <span className="text-xs w-4">
          {isDirectory ? (node.expanded ? '▼' : '▶') : ''}
        </span>
        <span>{isDirectory ? (node.expanded ? '📂' : '📁') : getFileIcon(node.name)}</span>
        <span className="truncate">{node.name}</span>
      </div>
      
      {isDirectory && node.expanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNode 
              key={child.path} 
              node={child} 
              level={level + 1}
              onSelect={onSelect}
              selectedFile={selectedFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getFileIcon(name: string): string {
  if (name.endsWith('.md')) return '📝';
  if (name.endsWith('.json')) return '⚙️';
  if (name.endsWith('.txt')) return '📄';
  return '📄';
}
