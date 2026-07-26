import { useWorkflowStore } from '../stores/useWorkflowStore';

interface WorkflowViewProps {
  novelId: string | null;
}

const workflowSteps = [
  { id: 'planner', name: '规划', icon: '📋', description: '生成写作计划' },
  { id: 'writer', name: '写作', icon: '✍️', description: '创作章节内容' },
  { id: 'reviewer', name: '审查', icon: '🔍', description: '审查内容质量' },
  { id: 'editor', name: '编辑', icon: '📝', description: '修改优化内容' },
];

export function WorkflowView({ novelId }: WorkflowViewProps) {
  const { phase, currentAgent, progress, qualityScore } = useWorkflowStore();

  return (
    <div className="space-y-6">
      {/* 进度条 */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-400">总进度</span>
          <span className="text-primary-400">{progress}%</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-600 to-primary-400 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 工作流节点 */}
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-3">工作流节点</h3>
        <div className="space-y-2">
          {workflowSteps.map((step, index) => {
            const isActive = currentAgent === step.id;
            const isCompleted = phase === 'complete' || 
              (phase !== 'idle' && workflowSteps.findIndex(s => s.id === currentAgent) > index);

            return (
              <div
                key={step.id}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                  isActive
                    ? 'bg-primary-900/30 border border-primary-700 node-active'
                    : isCompleted
                    ? 'bg-green-900/20 border border-green-700'
                    : 'bg-gray-800/50 border border-gray-700'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                    isActive
                      ? 'bg-primary-600'
                      : isCompleted
                      ? 'bg-green-600'
                      : 'bg-gray-700'
                  }`}
                >
                  {isCompleted ? '✓' : step.icon}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{step.name}</div>
                  <div className="text-xs text-gray-500">{step.description}</div>
                </div>
                {isActive && (
                  <div className="w-2 h-2 bg-primary-500 rounded-full animate-pulse" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 质量评分 */}
      {qualityScore !== null && (
        <div className="p-4 bg-gray-800 rounded-lg">
          <div className="text-sm text-gray-400 mb-2">质量评分</div>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold text-primary-400">{qualityScore}</div>
            <div className="text-sm text-gray-500">/ 100</div>
          </div>
          <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                qualityScore >= 80
                  ? 'bg-green-500'
                  : qualityScore >= 60
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${qualityScore}%` }}
            />
          </div>
        </div>
      )}

      {/* 当前状态 */}
      <div className="p-4 bg-gray-800 rounded-lg">
        <div className="text-sm text-gray-400 mb-2">当前状态</div>
        <div className="text-sm">
          {phase === 'idle' && '等待开始...'}
          {phase === 'planning' && '📋 正在规划写作计划...'}
          {phase === 'writing' && '✍️ 正在创作内容...'}
          {phase === 'reviewing' && '🔍 正在审查质量...'}
          {phase === 'revising' && '📝 正在修改优化...'}
          {phase === 'complete' && '✅ 创作完成!'}
        </div>
      </div>

      {/* 提示 */}
      {!novelId && (
        <div className="text-center text-gray-500 text-sm py-4">
          请先创建或选择一个项目
        </div>
      )}
    </div>
  );
}
