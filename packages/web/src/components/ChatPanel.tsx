import { useState, useRef, useEffect } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent?: string;
  timestamp: string;
}

interface ChatPanelProps {
  novelId: string | null;
  model?: string;
  onProjectCreated?: (id: string) => void;
  onWritingComplete?: () => void;
}

// 工作流状态
let workflowSteps: Array<{agent: string; action: string; status: string; duration?: number}> = [];
let workflowPhase = 'idle';
let workflowProgress = 0;

export function getWorkflowState() {
  return { steps: [...workflowSteps], phase: workflowPhase, progress: workflowProgress };
}

function notifyWorkflowUpdate() {
  window.dispatchEvent(new CustomEvent('workflow-update'));
}

export function ChatPanel({ novelId, model = 'deepseek-chat', onProjectCreated, onWritingComplete }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState('');
  const [currentAgent, setCurrentAgent] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamContentRef = useRef('');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamContent]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMessage]);
    const userPrompt = input;
    setInput('');

    if (!novelId) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'system',
        content: '请先在左侧点击"新建项目"创建一个小说项目',
        timestamp: new Date().toISOString(),
      }]);
      return;
    }

    startWriting(novelId, userPrompt);
  };

  const startWriting = async (id: string, prompt: string) => {
    setIsStreaming(true);
    setStreamContent('');
    streamContentRef.current = '';
    setCurrentAgent(null);
    
    // 重置工作流状态
    workflowSteps = [];
    workflowPhase = 'planning';
    workflowProgress = 0;
    notifyWorkflowUpdate();

    try {
      const response = await fetch(`/api/projects/${id}/write`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, model }),
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let startTime = Date.now();
      let fullContent = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                // 完成 - 保存最终内容到消息
                if (fullContent) {
                  setMessages(prev => [...prev, {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: fullContent,
                    timestamp: new Date().toISOString(),
                  }]);
                }
                setIsStreaming(false);
                setCurrentAgent(null);
                workflowPhase = 'complete';
                workflowProgress = 100;
                notifyWorkflowUpdate();
                onWritingComplete?.();
                return;
              }

              try {
                const event = JSON.parse(data);
                
                if (event.type === 'agent_start') {
                  setCurrentAgent(event.agent);
                  workflowPhase = getPhaseForAgent(event.agent);
                  startTime = Date.now();
                  workflowSteps.push({
                    agent: event.agent,
                    action: getActionForAgent(event.agent),
                    status: 'running',
                  });
                  workflowProgress = Math.min(90, workflowProgress + 30);
                  notifyWorkflowUpdate();
                }
                
                if (event.type === 'agent_output' && event.content) {
                  fullContent += event.content;
                  streamContentRef.current = fullContent;
                  setStreamContent(fullContent);
                }
                
                if (event.type === 'agent_complete') {
                  setCurrentAgent(null);
                  const stepIndex = workflowSteps.findIndex(s => s.status === 'running');
                  if (stepIndex !== -1) {
                    workflowSteps[stepIndex].status = 'completed';
                    workflowSteps[stepIndex].duration = Date.now() - startTime;
                  }
                  notifyWorkflowUpdate();
                }
                
                if (event.type === 'error') {
                  setMessages(prev => [...prev, {
                    id: Date.now().toString(),
                    role: 'system',
                    content: `错误: ${event.message || '未知错误'}`,
                    timestamp: new Date().toISOString(),
                  }]);
                }
              } catch (e) {
                // 忽略解析错误
              }
            }
          }
        }
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'system',
        content: '写作过程出错，请重试',
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setIsStreaming(false);
      setCurrentAgent(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <p className="text-lg">开始创作你的小说</p>
            <p className="text-sm mt-2">1. 在左侧新建项目 → 2. 输入主题开始创作</p>
          </div>
        )}
        
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : msg.role === 'system'
                  ? 'bg-gray-700 text-gray-300 text-sm'
                  : 'bg-gray-800 text-gray-200'
              }`}
            >
              {msg.agent && (
                <div className="text-xs text-blue-400 mb-1">
                  {getAgentName(msg.agent)}
                </div>
              )}
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
          </div>
        ))}

        {isStreaming && streamContent && (
          <div className="flex justify-start">
            <div className="bg-gray-800 rounded-lg px-4 py-2 max-w-[80%]">
              {currentAgent && (
                <div className="text-xs text-blue-400 mb-1">
                  {getAgentName(currentAgent)}
                </div>
              )}
              <div className="whitespace-pre-wrap">{streamContent}</div>
            </div>
          </div>
        )}

        {isStreaming && !streamContent && (
          <div className="flex justify-start">
            <div className="bg-gray-800 rounded-lg px-4 py-2 text-gray-400">
              <span className="inline-flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                AI正在思考...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-gray-700 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={novelId ? '输入写作指令...' : '请先新建项目'}
            disabled={isStreaming}
            className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded-lg px-6 py-2 font-medium transition-colors"
          >
            {isStreaming ? '生成中...' : '发送'}
          </button>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          {novelId ? `当前模型: ${model}` : '请先在左侧新建项目'}
        </div>
      </div>
    </div>
  );
}

function getAgentName(agent: string): string {
  const names: Record<string, string> = {
    planner: '📋 规划师',
    writer: '✍️ 作家',
    reviewer: '🔍 审查员',
  };
  return names[agent] || agent;
}

function getPhaseForAgent(agent: string): string {
  const phases: Record<string, string> = {
    planner: 'planning',
    writer: 'writing',
    reviewer: 'reviewing',
  };
  return phases[agent] || 'planning';
}

function getActionForAgent(agent: string): string {
  const actions: Record<string, string> = {
    planner: '生成写作计划',
    writer: '创作章节内容',
    reviewer: '审查内容质量',
  };
  return actions[agent] || '执行任务';
}
