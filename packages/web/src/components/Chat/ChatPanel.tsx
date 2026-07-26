import { useState, useRef, useEffect } from 'react';
import { MessageList } from './MessageList';
import { InputBox } from './InputBox';
import { StreamOutput } from './StreamOutput';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent?: string;
  timestamp: string;
}

interface ChatPanelProps {
  novelId: string | null;
  onProjectCreated: (id: string) => void;
}

export function ChatPanel({ novelId, onProjectCreated }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState('');
  const [currentAgent, setCurrentAgent] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const addMessage = (msg: Message) => {
    setMessages(prev => [...prev, msg]);
  };

  const handleSend = async (content: string) => {
    // 添加用户消息
    addMessage({
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    });

    if (!novelId) {
      // 创建新项目
      try {
        const response = await fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: content,
            genre: '小说',
            targetChapters: 10,
          }),
        });
        const data = await response.json();
        if (data.project) {
          onProjectCreated(data.project.id);
          addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `项目"${content}"已创建，开始生成大纲...`,
            timestamp: new Date().toISOString(),
          });
          // 开始写作流
          startWritingStream(data.project.id);
        }
      } catch (error) {
        addMessage({
          id: crypto.randomUUID(),
          role: 'system',
          content: '创建项目失败，请重试',
          timestamp: new Date().toISOString(),
        });
      }
    } else {
      // 继续对话
      startWritingStream(novelId);
    }
  };

  const startWritingStream = (id: string) => {
    setIsStreaming(true);
    setStreamContent('');
    
    const eventSource = new EventSource(`/api/projects/${id}/write`);
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      if (event.data === '[DONE]') {
        eventSource.close();
        setIsStreaming(false);
        setCurrentAgent(null);
        
        // 添加AI完成的消息
        if (streamContent) {
          addMessage({
            id: crypto.randomUUID(),
            role: 'assistant',
            content: streamContent,
            timestamp: new Date().toISOString(),
          });
        }
        return;
      }

      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'agent_start') {
          setCurrentAgent(data.agent);
        }
        
        if (data.type === 'agent_output' && data.content) {
          setStreamContent(prev => prev + data.content);
        }
        
        if (data.type === 'quality_report') {
          addMessage({
            id: crypto.randomUUID(),
            role: 'system',
            content: `质量评分: ${data.data?.score || 'N/A'}`,
            agent: 'reviewer',
            timestamp: new Date().toISOString(),
          });
        }
      } catch (e) {
        console.error('Parse error:', e);
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
      setIsStreaming(false);
      setCurrentAgent(null);
    };
  };

  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <div className="p-4 border-b border-dark-800">
        <h2 className="text-lg font-semibold">
          {novelId ? '写作对话' : '开始创作'}
        </h2>
        <p className="text-sm text-dark-400">
          {currentAgent ? `当前: ${getAgentName(currentAgent)}` : '输入小说主题开始创作'}
        </p>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-auto">
        <MessageList messages={messages} />
        
        {/* 流式输出区域 */}
        {isStreaming && streamContent && (
          <StreamOutput content={streamContent} agent={currentAgent} />
        )}
        
        {/* 加载状态 */}
        {isStreaming && !streamContent && (
          <div className="p-4 text-center text-dark-400">
            <div className="inline-flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              <span>{currentAgent ? `${getAgentName(currentAgent)}正在工作...` : 'AI正在思考...'}</span>
            </div>
          </div>
        )}
      </div>

      {/* 输入框 */}
      <InputBox onSend={handleSend} disabled={isStreaming} />
    </div>
  );
}

function getAgentName(agent: string): string {
  const names: Record<string, string> = {
    planner: '规划师',
    writer: '作家',
    reviewer: '审查员',
    editor: '编辑',
  };
  return names[agent] || agent;
}
