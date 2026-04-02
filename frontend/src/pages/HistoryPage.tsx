import React, { useEffect } from 'react';
import TaskHistory from '../components/TaskHistory';
import { useTaskStore } from '../store';

const HistoryPage: React.FC = () => {
  const { fetchTaskHistory } = useTaskStore();

  useEffect(() => {
    // Fetch task history on mount
    fetchTaskHistory();
  }, [fetchTaskHistory]);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          历史记录
        </h2>
        <p className="text-gray-600 mb-4">
          查看您之前创建的所有故事任务。
        </p>
        <TaskHistory limit={20} />
      </div>
    </div>
  );
};

export default HistoryPage;
