import React from 'react';

interface WorkflowStepperProps {
  currentStage: 'story' | 'scenes' | 'images' | 'completed';
}

const WorkflowStepper: React.FC<WorkflowStepperProps> = ({ currentStage }) => {
  const steps = [
    { key: 'story', label: '生成故事', icon: '📝' },
    { key: 'scenes', label: '生成分镜', icon: '🎬' },
    { key: 'images', label: '生成图片', icon: '🖼️' },
    { key: 'completed', label: '完成', icon: '✅' },
  ];

  const getStepStatus = (stepKey: string) => {
    const currentIndex = steps.findIndex((s) => s.key === currentStage);
    const stepIndex = steps.findIndex((s) => s.key === stepKey);

    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const status = getStepStatus(step.key);
          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center space-y-2">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${
                    status === 'completed'
                      ? 'bg-green-100 border-2 border-green-500'
                      : status === 'current'
                      ? 'bg-blue-100 border-2 border-blue-500 animate-pulse'
                      : 'bg-gray-100 border-2 border-gray-300'
                  }`}
                >
                  {step.icon}
                </div>
                <span
                  className={`text-sm font-medium ${
                    status === 'completed'
                      ? 'text-green-700'
                      : status === 'current'
                      ? 'text-blue-700'
                      : 'text-gray-500'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`flex-1 h-1 mx-4 rounded ${
                    getStepStatus(steps[index + 1].key) === 'completed' ||
                    getStepStatus(steps[index + 1].key) === 'current'
                      ? 'bg-blue-500'
                      : 'bg-gray-300'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default WorkflowStepper;
