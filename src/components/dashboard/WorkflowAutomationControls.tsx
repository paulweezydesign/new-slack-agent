'use client';

import { useState, useEffect } from 'react';
import { WorkflowAutomation, AutomationRule } from '@/lib/workflow/WorkflowAutomation';
import { getAllMethodologies } from '@/lib/workflow/WorkflowMethodologies';
import type { WorkflowTemplate } from '@/lib/workflow/types';

export function WorkflowAutomationControls() {
  const [automation] = useState(() => new WorkflowAutomation());
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [methodologies, setMethodologies] = useState<WorkflowTemplate[]>([]);
  const [selectedMethodology, setSelectedMethodology] = useState<string>('');
  const [automationEvents, setAutomationEvents] = useState<any[]>([]);

  useEffect(() => {
    // Load automation rules
    setRules(automation.getAllRules());
    
    // Load workflow methodologies
    setMethodologies(getAllMethodologies());

    // Listen to automation events
    const handleRuleExecuted = (event: any) => {
      setAutomationEvents(prev => [...prev.slice(-9), {
        ...event,
        timestamp: new Date(),
        type: 'rule_executed'
      }]);
    };

    const handleRuleError = (event: any) => {
      setAutomationEvents(prev => [...prev.slice(-9), {
        ...event,
        timestamp: new Date(),
        type: 'rule_error'
      }]);
    };

    automation.on('rule_executed', handleRuleExecuted);
    automation.on('rule_error', handleRuleError);

    return () => {
      automation.off('rule_executed', handleRuleExecuted);
      automation.off('rule_error', handleRuleError);
    };
  }, [automation]);

  const toggleRule = (ruleId: string, enabled: boolean) => {
    automation.toggleRule(ruleId, enabled);
    setRules(automation.getAllRules());
  };

  const getMethodologyColor = (category: string) => {
    switch (category) {
      case 'agile': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'traditional': return 'text-green-600 bg-green-50 border-green-200';
      case 'devops': return 'text-purple-600 bg-purple-50 border-purple-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getRulePriorityColor = (priority: number) => {
    if (priority === 0) return 'text-red-600 bg-red-50 border-red-200';
    if (priority <= 2) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-blue-600 bg-blue-50 border-blue-200';
  };

  const getRulePriorityText = (priority: number) => {
    if (priority === 0) return 'Critical';
    if (priority === 1) return 'High';
    if (priority === 2) return 'Medium';
    return 'Low';
  };

  return (
    <div className="space-y-6">
      {/* Workflow Methodologies */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Workflow Methodologies</h3>
          <select
            value={selectedMethodology}
            onChange={(e) => setSelectedMethodology(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
          >
            <option value="">Select Methodology</option>
            {methodologies.map(methodology => (
              <option key={methodology.id} value={methodology.id}>
                {methodology.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {methodologies.map((methodology) => (
            <div 
              key={methodology.id}
              className={`border rounded-lg p-4 cursor-pointer transition-all ${
                selectedMethodology === methodology.id 
                  ? 'border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/30' 
                  : `${getMethodologyColor(methodology.category)} hover:shadow-md border-gray-200 dark:border-gray-600`
              }`}
              onClick={() => setSelectedMethodology(methodology.id)}
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-medium text-gray-900 dark:text-gray-100">{methodology.name}</h4>
                <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                  {methodology.category}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{methodology.description}</p>
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>{methodology.phases.length} phases</span>
                <span>~{methodology.estimatedDuration}</span>
              </div>
            </div>
          ))}
        </div>

        {selectedMethodology && (
          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            {(() => {
              const methodology = methodologies.find(m => m.id === selectedMethodology);
              return methodology ? (
                <div>
                  <h5 className="font-medium text-gray-900 mb-2">Methodology Details</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Complexity:</span> {methodology.complexity}/5
                    </div>
                    <div>
                      <span className="font-medium">Duration:</span> {methodology.estimatedDuration}
                    </div>
                    <div>
                      <span className="font-medium">Required Agents:</span> {methodology.requiredAgentTypes.join(', ')}
                    </div>
                    <div>
                      <span className="font-medium">Templates:</span> {methodology.defaultTaskTemplates.length} tasks
                    </div>
                  </div>
                </div>
              ) : null;
            })()}
          </div>
        )}
      </div>

      {/* Automation Rules */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Automation Rules</h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {rules.filter(r => r.enabled).length} of {rules.length} active
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {rules.map((rule) => (
            <div key={rule.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-white dark:bg-gray-700">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">{rule.name}</h4>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getRulePriorityColor(rule.priority)}`}>
                      {getRulePriorityText(rule.priority)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{rule.description}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Trigger:</span>
                      <div className="mt-1 text-gray-600 dark:text-gray-400">{rule.trigger.type}</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Conditions:</span>
                      <div className="mt-1 text-gray-600 dark:text-gray-400">{rule.conditions.length} condition(s)</div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Actions:</span>
                      <div className="mt-1 text-gray-600 dark:text-gray-400">{rule.actions.length} action(s)</div>
                    </div>
                  </div>
                </div>
                
                <div className="ml-4 flex items-center">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => toggleRule(rule.id, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 dark:after:border-gray-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 dark:peer-checked:bg-blue-500"></div>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Automation Activity Log */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Recent Automation Activity</h3>
        
        {automationEvents.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <p>No automation events yet</p>
            <p className="text-sm">Automation events will appear here when rules are triggered</p>
          </div>
        ) : (
          <div className="space-y-2">
            {automationEvents.slice().reverse().map((event, index) => (
              <div key={`${event.timestamp.getTime()}-${index}`} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    event.type === 'rule_executed' ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Rule {event.rule} {event.type === 'rule_executed' ? 'executed' : 'failed'}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Workflow: {event.workflow}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {event.timestamp.toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}