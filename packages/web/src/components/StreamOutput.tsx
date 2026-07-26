interface StreamOutputProps {
  content: string;
  agent: string | null;
}

export function StreamOutput({ content, agent }: StreamOutputProps) {
  return (
    <div className="p-4">
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        {/* Agent标签 */}
        <div className="px-4 py-2 bg-gray-900 border-b border-gray-700 flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-xs text-gray-400">
            {getAgentName(agent)} 正在输出...
          </span>
        </div>
        
        {/* 流式内容 */}
        <div className="p-4">
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-200">
            {content}
            <span className="cursor-blink" />
          </div>
        </div>
      </div>
    </div>
  );
}

function getAgentName(agent: string | null): string {
  const names: Record<string, string> = {
    planner: '📋 规划师',
    writer: '✍️ 作家',
    reviewer: '🔍 审查员',
    editor: '📝 编辑',
  };
  return agent ? names[agent] || agent : 'AI';
}
