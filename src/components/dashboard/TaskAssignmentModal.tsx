'use client';

import { useState, useEffect } from 'react';
import type { Agent } from '@/types/agent';
import type { Task, TaskPriority } from '@/types/project';

interface TaskAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskAssigned: (task: Task) => void;
  agents: Agent[];
  projectId?: string;
}

interface TaskFormData {
  title: string;
  description: string;
  priority: TaskPriority;
  assignedAgent: string;
  estimatedHours: number;
  dueDate: string;
  dependencies: string[];
}

const PRIORITY_OPTIONS: { value: TaskPriority; label: string; color: string; icon: string }[] = [
  { value: 'low', label: 'Low', color: 'text-green-600 bg-green-50', icon: '🟢' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-600 bg-yellow-50', icon: '🟡' },
  { value: 'high', label: 'High', color: 'text-orange-600 bg-orange-50', icon: '🟠' },
  { value: 'urgent', label: 'Urgent', color: 'text-red-600 bg-red-50', icon: '🔴' }
];

export function TaskAssignmentModal({
  isOpen,
  onClose,
  onTaskAssigned,
  agents,
  projectId
}: TaskAssignmentModalProps) {
  const [isAssigning, setIsAssigning] = useState(false);
  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    priority: 'medium',
    assignedAgent: '',
    estimatedHours: 0,
    dueDate: '',
    dependencies: []
  });

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        assignedAgent: '',
        estimatedHours: 0,
        dueDate: '',
        dependencies: []
      });
    }
  }, [isOpen]);

  const activeAgents = agents.filter(agent => 
    agent.status === 'active' || agent.status === 'idle'
  );

  const handleAssignTask = async () => {
    if (!formData.title.trim()) {
      alert('Please enter a task title');
      return;
    }

    if (!formData.assignedAgent) {
      alert('Please select an agent to assign the task to');
      return;
    }

    setIsAssigning(true);
    try {
      const newTask: Task = {
        id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        projectId: projectId || 'default',
        title: formData.title.trim(),
        description: formData.description.trim(),
        status: 'todo',
        priority: formData.priority,
        assignedAgent: formData.assignedAgent,
        dependencies: formData.dependencies,
        estimatedHours: formData.estimatedHours > 0 ? formData.estimatedHours : undefined,
        actualHours: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
        dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined
      };

      onTaskAssigned(newTask);
      onClose();
    } catch (error) {
      console.error('Failed to assign task:', error);
      alert('Failed to assign task. Please try again.');
    } finally {
      setIsAssigning(false);
    }
  };

  const getAgentTypeIcon = (type: string) => {
    switch (type) {
      case 'project-manager': return '📋';
      case 'frontend': return '🎨';
      case 'backend': return '⚙️';
      case 'designer': return '🎯';
      case 'research': return '🔍';
      case 'social': return '📱';
      default: return '👤';
    }
  };

  const getAgentStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'idle': return 'bg-blue-100 text-blue-800';
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Assign New Task</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Task Details */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Task Details</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter task title"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the task requirements and objectives"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Priority
                  </label>
                  <div className="space-y-2">
                    {PRIORITY_OPTIONS.map((option) => (
                      <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="priority"
                          value={option.value}
                          checked={formData.priority === option.value}
                          onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as TaskPriority }))}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-lg">{option.icon}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${option.color}`}>
                          {option.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Estimated Hours
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={formData.estimatedHours}
                      onChange={(e) => setFormData(prev => ({ ...prev, estimatedHours: parseFloat(e.target.value) || 0 }))}
                      placeholder="0"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Due Date
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.dueDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Agent Selection */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Assign to Agent</h3>
            
            {activeAgents.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No active agents</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Create some agents first to assign tasks to them.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeAgents.map((agent) => (
                  <label key={agent.id} className="flex items-center space-x-3 p-3 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                    <input
                      type="radio"
                      name="assignedAgent"
                      value={agent.id}
                      checked={formData.assignedAgent === agent.id}
                      onChange={(e) => setFormData(prev => ({ ...prev, assignedAgent: e.target.value }))}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div className="text-2xl">{getAgentTypeIcon(agent.type)}</div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{agent.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{agent.type.replace('-', ' ')}</p>
                          {agent.metadata.teamRole && (
                            <p className="text-xs text-gray-400 dark:text-gray-500">{agent.metadata.teamRole}</p>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getAgentStatusColor(agent.status)}`}>
                            {agent.status}
                          </span>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            <div>Tasks: {agent.metadata.performanceMetrics.tasksCompleted}</div>
                            <div>Success: {agent.metadata.performanceMetrics.successRate}%</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
          
          <button
            onClick={handleAssignTask}
            disabled={isAssigning || !formData.title.trim() || !formData.assignedAgent || activeAgents.length === 0}
            className="px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isAssigning ? 'Assigning...' : 'Assign Task'}
          </button>
        </div>
      </div>
    </div>
  );
}