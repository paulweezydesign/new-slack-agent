'use client';

import { useState } from 'react';
import { PROJECT_TEMPLATES, getTemplateCategories } from '@/lib/templates/ProjectTemplates';
import type { WorkflowTemplate } from '@/lib/workflow/types';

interface ProjectTemplateSelectorProps {
  selectedTemplateId?: string;
  onTemplateSelect: (templateId: string) => void;
  showDetails?: boolean;
}

export function ProjectTemplateSelector({ 
  selectedTemplateId, 
  onTemplateSelect, 
  showDetails = true 
}: ProjectTemplateSelectorProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const categories = getTemplateCategories();
  const filteredTemplates = selectedCategory === 'all' 
    ? PROJECT_TEMPLATES 
    : PROJECT_TEMPLATES.filter(template => template.category === selectedCategory);

  const getComplexityColor = (complexity: number) => {
    if (complexity <= 3) return 'bg-green-100 text-green-800';
    if (complexity <= 6) return 'bg-yellow-100 text-yellow-800';
    if (complexity <= 8) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  };

  const getComplexityLabel = (complexity: number) => {
    if (complexity <= 3) return 'Simple';
    if (complexity <= 6) return 'Moderate';
    if (complexity <= 8) return 'Complex';
    return 'Advanced';
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'web-development':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
          </svg>
        );
      case 'mobile-development':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        );
      case 'backend-development':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
          </svg>
        );
      case 'marketing':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
          </svg>
        );
      case 'data-analytics':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        );
    }
  };

  const formatCategoryName = (category: string) => {
    return category.split('-').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const TemplateCard = ({ template }: { template: WorkflowTemplate }) => (
    <div
      className={`border-2 rounded-lg p-6 cursor-pointer transition-all hover:shadow-lg ${
        selectedTemplateId === template.id
          ? 'border-blue-500 bg-blue-50 shadow-md'
          : 'border-gray-200 hover:border-gray-300 bg-white'
      }`}
      onClick={() => onTemplateSelect(template.id)}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg ${
            selectedTemplateId === template.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
          }`}>
            {getCategoryIcon(template.category)}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{template.name}</h3>
            <p className="text-sm text-gray-600">{formatCategoryName(template.category)}</p>
          </div>
        </div>
        <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
          selectedTemplateId === template.id
            ? 'border-blue-500 bg-blue-500'
            : 'border-gray-300'
        }`}>
          {selectedTemplateId === template.id && (
            <div className="w-full h-full rounded-full bg-white transform scale-50"></div>
          )}
        </div>
      </div>

      <p className="text-sm text-gray-700 mb-4 line-clamp-2">{template.description}</p>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4 text-xs text-gray-600">
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {template.estimatedDuration}
          </span>
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {template.requiredAgentTypes.length} agents
          </span>
        </div>
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getComplexityColor(template.complexity)}`}>
          {getComplexityLabel(template.complexity)}
        </span>
      </div>

      {showDetails && (
        <div className="space-y-3">
          <div>
            <h4 className="text-xs font-medium text-gray-700 mb-1">Required Team:</h4>
            <div className="flex flex-wrap gap-1">
              {template.requiredAgentTypes.slice(0, 3).map((type, index) => (
                <span key={index} className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                  {type.replace('-', ' ')}
                </span>
              ))}
              {template.requiredAgentTypes.length > 3 && (
                <span className="text-xs text-gray-500">+{template.requiredAgentTypes.length - 3} more</span>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-medium text-gray-700 mb-1">Phases:</h4>
            <div className="flex flex-wrap gap-1">
              {template.phases.slice(0, 3).map((phase, index) => (
                <span key={index} className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700">
                  {phase.name}
                </span>
              ))}
              {template.phases.length > 3 && (
                <span className="text-xs text-gray-500">+{template.phases.length - 3} more</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const TemplateListItem = ({ template }: { template: WorkflowTemplate }) => (
    <div
      className={`border rounded-lg p-4 cursor-pointer transition-all hover:bg-gray-50 ${
        selectedTemplateId === template.id
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-200'
      }`}
      onClick={() => onTemplateSelect(template.id)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className={`p-2 rounded-lg ${
            selectedTemplateId === template.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
          }`}>
            {getCategoryIcon(template.category)}
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-1">
              <h3 className="font-medium text-gray-900">{template.name}</h3>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getComplexityColor(template.complexity)}`}>
                {getComplexityLabel(template.complexity)}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-2">{template.description}</p>
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <span>{template.estimatedDuration}</span>
              <span>{template.requiredAgentTypes.length} agents</span>
              <span>{template.phases.length} phases</span>
              <span className="capitalize">{formatCategoryName(template.category)}</span>
            </div>
          </div>
        </div>
        <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 ${
          selectedTemplateId === template.id
            ? 'border-blue-500 bg-blue-500'
            : 'border-gray-300'
        }`}>
          {selectedTemplateId === template.id && (
            <div className="w-full h-full rounded-full bg-white transform scale-50"></div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header with filters and view toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Choose Project Template</h3>
          <p className="text-sm text-gray-600">
            {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} available
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {formatCategoryName(category)}
              </option>
            ))}
          </select>

          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-md">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 text-sm font-medium rounded-l-md ${
                viewMode === 'grid' 
                  ? 'bg-blue-100 text-blue-700 border-blue-300' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-sm font-medium rounded-r-md ${
                viewMode === 'list' 
                  ? 'bg-blue-100 text-blue-700 border-blue-300' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Templates Display */}
      {filteredTemplates.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No templates found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try selecting a different category.
          </p>
        </div>
      ) : (
        <div className={`${
          viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
            : 'space-y-4'
        }`}>
          {filteredTemplates.map((template) => 
            viewMode === 'grid' 
              ? <TemplateCard key={template.id} template={template} />
              : <TemplateListItem key={template.id} template={template} />
          )}
        </div>
      )}

      {/* Selected Template Summary */}
      {selectedTemplateId && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-medium text-blue-900 mb-1">
                {PROJECT_TEMPLATES.find(t => t.id === selectedTemplateId)?.name} Selected
              </h4>
              <p className="text-sm text-blue-800">
                This template will guide your project through {PROJECT_TEMPLATES.find(t => t.id === selectedTemplateId)?.phases.length} phases 
                with an estimated duration of {PROJECT_TEMPLATES.find(t => t.id === selectedTemplateId)?.estimatedDuration}.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}