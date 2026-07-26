interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent?: string;
  timestamp: string;
}

interface MessageListProps {
  messages: Message[];
}

export function MessageList({ messages }: MessageListProps) {
  return (
    <div className="flex flex-col gap-4 p-4">
      {messages.length === 0 && (
        <div className="text-center text-dark-400 py-8">
          <div className="text-4xl mb-4">✍️</div>
          <p className="text-lg">欢迎使用 AI Novel Writer</p>
          <p className="text-sm mt-2">输入小说主题，AI将自动为你创作</p>
        </div>
      )}
      
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  
  return (
    <div className={`message-enter flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-lg px-4 py-3 ${
          isUser
            ? 'bg-primary-600 text-white'
            : isSystem
            ? 'bg-dark-800 text-dark-300 border border-dark-700'
            : 'bg-dark-800 text-dark-100'
        }`}
      >
        {!isUser && message.agent && (
          <div className="text-xs text-primary-400 mb-1">
            {getAgentLabel(message.agent)}
          </div>
        )}
        <div className="whitespace-pre-wrap text-sm leading-relaxed">
          {message.content}
        </div>
        <div className={`text-xs mt-2 ${isUser ? 'text-primary-200' : 'text-dark-500'}`}>
          {new Date(message.timestamp).toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
}

function getAgentLabel(agent: string): string {
  const labels: Record<string, string> = {
    planner: '📋 规划师',
    writer: '✍️ 作家',
    reviewer: '🔍 审查员',
    editor: '📝 编辑',
  };
  return labels[agent] || agent;
}
