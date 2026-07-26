import { create } from 'zustand';

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  expanded?: boolean;
}

interface FileState {
  tree: FileNode[];
  selectedFile: string | null;
  fileContent: string;
  loading: boolean;
  
  setTree: (tree: FileNode[]) => void;
  selectFile: (path: string) => void;
  setFileContent: (content: string) => void;
  setLoading: (loading: boolean) => void;
  toggleExpand: (path: string) => void;
  refreshTree: (novelId: string) => Promise<void>;
}

export const useFileStore = create<FileState>((set, get) => ({
  tree: [],
  selectedFile: null,
  fileContent: '',
  loading: false,
  
  setTree: (tree) => set({ tree }),
  
  selectFile: (path) => set({ selectedFile: path }),
  
  setFileContent: (content) => set({ fileContent: content }),
  
  setLoading: (loading) => set({ loading }),
  
  toggleExpand: (path) => set((state) => {
    const toggleNode = (nodes: FileNode[]): FileNode[] => {
      return nodes.map(node => {
        if (node.path === path) {
          return { ...node, expanded: !node.expanded };
        }
        if (node.children) {
          return { ...node, children: toggleNode(node.children) };
        }
        return node;
      });
    };
    return { tree: toggleNode(state.tree) };
  }),
  
  refreshTree: async (novelId) => {
    set({ loading: true });
    try {
      const response = await fetch(`/api/files/${novelId}/tree`);
      const data = await response.json();
      set({ tree: data.tree || [] });
    } catch (error) {
      console.error('Failed to refresh file tree:', error);
    } finally {
      set({ loading: false });
    }
  },
}));
