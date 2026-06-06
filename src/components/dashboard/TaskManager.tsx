// @ts-nocheck
'use client';

import { useState, useEffect, useMemo } from 'react';
import { WorkflowOrchestrator } from '@/lib/workflow/WorkflowOrchestrator';
import type { WorkflowTask, WorkflowPhase, TaskPriority, ProjectWorkflow } from '@/lib/workflow/types';

interface TaskManagerProps {
  projectId: string;
  workflowId: string;
  onTaskUpdate?: (task: WorkflowTask) => void;
}

interface TaskCreationData {
  title: string;
  description: string;
  phase: WorkflowPhase;
  agentType: string;
  priority: TaskPriority;
  estimatedHours: number;
  dependencies: string[];
}

const INITIAL_TASK_DATA: TaskCreationData = {
  title: '',
  description: '',
  phase: 'research-discovery',
  agentType: 'project-manager',
  priority: 'medium',
  estimatedHours: 4,
  dependencies: [],
};

const AGENT_TYPES = [
  { value: 'project-manager', label: 'Project Manager' },
  { value: 'frontend', label: 'Frontend Developer' },
  { value: 'backend', label: 'Backend Developer' },
  { value: 'designer', label: 'Designer' },
  { value: 'research', label: 'Research Analyst' },
  { value: 'social', label: 'Social Media Manager' },
];

const PHASES: { value: WorkflowPhase; label: string; color: string }[] = [
  { value: 'research-discovery', label: 'Research & Discovery', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200' },
  { value: 'design', label: 'Design', color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-200' },
  { value: 'development', label: 'Development', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200' },
  { value: 'integration-testing', label: 'Integration & Testing', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200' },
  { value: 'launch', label: 'Launch', color: 'bg-green-100 text-green-800' },
];

const PRIORITIES: { value: TaskPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
  { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200' },
  { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200' },
  { value: 'critical', label: 'Critical', color: 'bg-red-100 text-red-800' },
];

export function TaskManager({ projectId, workflowId, onTaskUpdate }: TaskManagerProps) {
  const [workflow, setWorkflow] = useState<ProjectWorkflow | null>(null);
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [taskData, setTaskData] = useState<TaskCreationData>(INITIAL_TASK_DATA);
  const [selectedPhase, setSelectedPhase] = useState<WorkflowPhase | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'kanban' | 'gantt'>('list');
  const [orchestrator] = useState(() => new WorkflowOrchestrator());

  useEffect(() => {
    loadWorkflowData();
  }, [workflowId]);

  const loadWorkflowData = () => {
    const { workflow: workflowData } = orchestrator.getWorkflowStatus(workflowId);
    if (workflowData) {
      setWorkflow(workflowData);
      setTasks(workflowData.tasks || []);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const phaseMatch = selectedPhase === 'all' || task.phase === selectedPhase;
      const statusMatch = selectedStatus === 'all' || task.status === selectedStatus;
      return phaseMatch && statusMatch;
    });
  }, [tasks, selectedPhase, selectedStatus]);

  const tasksByPhase = useMemo(() => {
    const grouped = PHASES.reduce((acc, phase) => {
      acc[phase.value] = tasks.filter(task => task.phase === phase.value);
      return acc;
    }, {} as Record<WorkflowPhase, WorkflowTask[]>);
    return grouped;
  }, [tasks]);

  const handleCreateTask = async () => {
    try {
      const newTask: WorkflowTask = {
        id: `task-${Date.now()}`,
        title: taskData.title,
        description: taskData.description,
        phase: taskData.phase,
        agentType: taskData.agentType,
        priority: taskData.priority,
        estimatedHours: taskData.estimatedHours,
        dependencies: taskData.dependencies,
        status: 'pending',
        createdAt: new Date(),
        retryCount: 0,
        maxRetries: 3,
      };

      // Update local state
      setTasks(prev => [...prev, newTask]);
      
      // Call callback if provided
      onTaskUpdate?.(newTask);

      // Reset form and close modal
      setTaskData(INITIAL_TASK_DATA);
      setShowCreateModal(false);
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const handleTaskStatusChange = async (taskId: string, newStatus: string) => {
    try {
      setTasks(prev => 
        prev.map(task => 
          task.id === taskId 
            ? { ...task, status: newStatus as any, updatedAt: new Date() }
            : task
        )
      );

      // Find the updated task and call callback
      const updatedTask = tasks.find(t => t.id === taskId);
      if (updatedTask) {
        onTaskUpdate?.({ ...updatedTask, status: newStatus as any });
      }
    } catch (error) {
      console.error('Failed to update task status:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      case 'in-progress': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200';
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200';
      case 'failed': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const getPhaseColor = (phase: WorkflowPhase) => {
    const phaseInfo = PHASES.find(p => p.value === phase);
    return phaseInfo?.color || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
  };

  const getPriorityColor = (priority: TaskPriority) => {
    const priorityInfo = PRIORITIES.find(p => p.value === priority);
    return priorityInfo?.color || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
  };

  const renderTaskCard = (task: WorkflowTask) => (
    <div key={task.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 mb-1">{task.title}</h3>
          <p className="text-sm text-gray-600 line-clamp-2">{task.description}</p>
        </div>
        <div className="flex items-center space-x-2 ml-4">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
            {task.priority}
          </span>
          <div className="relative">
            <select
              value={task.status}
              onChange={(e) => handleTaskStatusChange(task.id, e.target.value)}
              className={`text-xs font-medium px-2 py-1 rounded-full border-0 focus:ring-2 focus:ring-blue-500 ${getStatusColor(task.status)}`}
            >
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </div>
      
      <div className="flex items-center justify-between text-sm text-gray-500">
        <div className="flex items-center space-x-3">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPhaseColor(task.phase)}`}>
            {PHASES.find(p => p.value === task.phase)?.label}
          </span>
          <span className="capitalize">{task.agentType}</span>
          {task.estimatedHours && <span>{task.estimatedHours}h</span>}
        </div>
        <div className="flex items-center space-x-2">
          {task.dependencies.length > 0 && (
            <span className="text-xs text-gray-400">
              {task.dependencies.length} dep{task.dependencies.length > 1 ? 's' : ''}
            </span>
          )}
          <span className="text-xs text-gray-400">
            {new Date(task.createdAt).toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );

  const renderKanbanView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
      {PHASES.map((phase) => (
        <div key={phase.value} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">{phase.label}</h3>
            <span className="text-sm text-gray-500">
              {tasksByPhase[phase.value]?.length || 0}
            </span>
          </div>
          <div className="space-y-3">
            {tasksByPhase[phase.value]?.map((task) => (
              <div key={task.id} className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-sm text-gray-900 line-clamp-2">{task.title}</h4>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                    {task.priority}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mb-2 line-clamp-2">{task.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 capitalize">{task.agentType}</span>
                  <select
                    value={task.status}
                    onChange={(e) => handleTaskStatusChange(task.id, e.target.value)}
                    className={`text-xs font-medium px-2 py-1 rounded-full border-0 focus:ring-2 focus:ring-blue-500 ${getStatusColor(task.status)}`}
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderCreateTaskModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Create New Task</h2>
          <button
            onClick={() => setShowCreateModal(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Task Title
              </label>
              <input
                type="text"
                value={taskData.title}
                onChange={(e) => setTaskData({ ...taskData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter task title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={taskData.description}
                onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe the task requirements and acceptance criteria"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phase
                </label>
                <select
                  value={taskData.phase}
                  onChange={(e) => setTaskData({ ...taskData, phase: e.target.value as WorkflowPhase })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {PHASES.map((phase) => (
                    <option key={phase.value} value={phase.value}>
                      {phase.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Agent Type
                </label>
                <select
                  value={taskData.agentType}
                  onChange={(e) => setTaskData({ ...taskData, agentType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {AGENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <select
                  value={taskData.priority}
                  onChange={(e) => setTaskData({ ...taskData, priority: e.target.value as TaskPriority })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estimated Hours
                </label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={taskData.estimatedHours}
                  onChange={(e) => setTaskData({ ...taskData, estimatedHours: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Dependencies (Task IDs)
              </label>
              <input
                type="text"
                value={taskData.dependencies.join(', ')}
                onChange={(e) => setTaskData({ 
                  ...taskData, 
                  dependencies: e.target.value.split(',').map(s => s.trim()).filter(s => s) 
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter task IDs separated by commas"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
          <button
            onClick={() => {
              setTaskData(INITIAL_TASK_DATA);
              setShowCreateModal(false);
            }}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateTask}
            disabled={!taskData.title.trim() || !taskData.description.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Task
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Task Management</h2>
          <p className="text-sm text-gray-600">
            {workflow?.name} • {filteredTasks.length} tasks
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Phase Filter */}
          <select
            value={selectedPhase}
            onChange={(e) => setSelectedPhase(e.target.value as WorkflowPhase | 'all')}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Phases</option>
            {PHASES.map((phase) => (
              <option key={phase.value} value={phase.value}>
                {phase.label}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-md">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-sm font-medium rounded-l-md ${
                viewMode === 'list' 
                  ? 'bg-blue-100 text-blue-700 border-blue-300' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              List
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-2 text-sm font-medium rounded-r-md ${
                viewMode === 'kanban' 
                  ? 'bg-blue-100 text-blue-700 border-blue-300' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Kanban
            </button>
          </div>

          {/* Create Task Button */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            New Task
          </button>
        </div>
      </div>

      {/* Task Display */}
      {filteredTasks.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No tasks found</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by creating a new task.</p>
          <div className="mt-6">
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              Create your first task
            </button>
          </div>
        </div>
      ) : (
        <div>
          {viewMode === 'list' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTasks.map((task) => renderTaskCard(task))}
            </div>
          ) : (
            renderKanbanView()
          )}
        </div>
      )}

      {/* Create Task Modal */}
      {showCreateModal && renderCreateTaskModal()}
    </div>
  );
}
