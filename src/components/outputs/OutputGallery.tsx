'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, Grid, List, Plus, Eye, Download, Star, Clock, User } from 'lucide-react';
import { OutputCard } from './OutputCard';
import { OutputViewer } from './OutputViewer';
import { CommissionWorkModal } from './CommissionWorkModal';

export interface AgentOutput {
  outputId: string;
  tenantId: string;
  projectId: string;
  taskId?: string;
  agentId: string;
  agentName: string;
  agentType: string;
  title: string;
  description: string;
  outputType: 'file' | 'report' | 'analysis' | 'code' | 'documentation' | 'data' | 'image' | 'other';
  content?: string;
  structuredData?: any;
  qualityMetrics: {
    completeness: number;
    accuracy: number;
    relevance: number;
    clarity: number;
    overallScore: number;
  };
  feedback: Array<{rating: number, comment?: string}>;
  collaborators: Array<{userId: string, role: string}>;
  version: number;
  previousVersions: Array<{version: number, changes: string}>;
  createdAt: string;
  updatedAt: string;
  status: 'pending' | 'in_progress' | 'completed' | 'approved' | 'rejected';
  tags: string[];
  isBookmarked?: boolean;
}

export interface OutputGalleryProps {
  onSelectOutput?: (output: AgentOutput) => void;
  showCommissionButton?: boolean;
}

export const OutputGallery = ({ onSelectOutput, showCommissionButton = true }: OutputGalleryProps) => {
  const [outputs, setOutputs] = useState<AgentOutput[]>([]);
  const [filteredOutputs, setFilteredOutputs] = useState<AgentOutput[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOutput, setSelectedOutput] = useState<AgentOutput | null>(null);
  const [showCommissionModal, setShowCommissionModal] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // Filter states
  const [selectedAgentType, setSelectedAgentType] = useState<string>('all');
  const [selectedOutputType, setSelectedOutputType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'rating' | 'title'>('newest');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);

  useEffect(() => {
    fetchOutputs();
  }, []);

  useEffect(() => {
    filterAndSortOutputs();
  }, [outputs, searchTerm, selectedAgentType, selectedOutputType, selectedStatus, sortBy, showBookmarkedOnly]);

  const fetchOutputs = async () => {
    try {
      const response = await fetch('/api/outputs');
      if (response.ok) {
        const data = await response.json();
        setOutputs(data.outputs || []);
      }
    } catch (error) {
      console.error('Failed to fetch outputs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortOutputs = () => {
    let filtered = outputs.filter(output => {
      const matchesSearch = output.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           output.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           output.agentName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesAgentType = selectedAgentType === 'all' || output.agentType === selectedAgentType;
      const matchesOutputType = selectedOutputType === 'all' || output.outputType === selectedOutputType;
      const matchesStatus = selectedStatus === 'all' || output.status === selectedStatus;
      const matchesBookmark = !showBookmarkedOnly || output.isBookmarked;

      return matchesSearch && matchesAgentType && matchesOutputType && matchesStatus && matchesBookmark;
    });

    // Sort outputs
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'rating':
          return b.qualityMetrics.overallScore - a.qualityMetrics.overallScore;
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

    setFilteredOutputs(filtered);
  };

  const handleOutputSelect = (output: AgentOutput) => {
    setSelectedOutput(output);
    onSelectOutput?.(output);
  };

  const handleBookmarkToggle = async (outputId: string) => {
    try {
      const response = await fetch(`/api/outputs/${outputId}/bookmark`, {
        method: 'POST',
      });
      
      if (response.ok) {
        setOutputs(prev => prev.map(output => 
          output.outputId === outputId 
            ? { ...output, isBookmarked: !output.isBookmarked }
            : output
        ));
      }
    } catch (error) {
      console.error('Failed to toggle bookmark:', error);
    }
  };

  const agentTypes = [...new Set(outputs.map(o => o.agentType))];
  const outputTypes = [...new Set(outputs.map(o => o.outputType))];
  const statuses = [...new Set(outputs.map(o => o.status))];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Agent Output Gallery
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Browse, review, and manage all agent-generated content
          </p>
        </div>
        
        {showCommissionButton && (
          <button
            onClick={() => setShowCommissionModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Commission Work
          </button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search outputs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedAgentType}
              onChange={(e) => setSelectedAgentType(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            >
              <option value="all">All Agents</option>
              {agentTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>

            <select
              value={selectedOutputType}
              onChange={(e) => setSelectedOutputType(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            >
              <option value="all">All Types</option>
              {outputTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            >
              <option value="all">All Status</option>
              {statuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="rating">Highest Rated</option>
              <option value="title">Alphabetical</option>
            </select>

            <button
              onClick={() => setShowBookmarkedOnly(!showBookmarkedOnly)}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                showBookmarkedOnly
                  ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                  : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
              }`}
            >
              <Star className="w-4 h-4" />
            </button>

            <div className="flex border border-gray-300 dark:border-gray-600 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2 text-sm ${
                  viewMode === 'grid'
                    ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 text-sm ${
                  viewMode === 'list'
                    ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-sm text-gray-600 dark:text-gray-400">
        Showing {filteredOutputs.length} of {outputs.length} outputs
      </div>

      {/* Output Grid/List */}
      {filteredOutputs.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Filter className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No outputs found
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Try adjusting your search criteria or commission new work from agents.
          </p>
        </div>
      ) : (
        <div className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
            : 'space-y-4'
        }>
          {filteredOutputs.map((output) => (
            <OutputCard
              key={output.outputId}
              output={output}
              viewMode={viewMode}
              onClick={() => handleOutputSelect(output)}
              onBookmarkToggle={() => handleBookmarkToggle(output.outputId)}
            />
          ))}
        </div>
      )}

      {/* Output Viewer Modal */}
      {selectedOutput && (
        <OutputViewer
          output={selectedOutput}
          onClose={() => setSelectedOutput(null)}
          onUpdate={(updatedOutput) => {
            setOutputs(prev => prev.map(o => 
              o.outputId === updatedOutput.outputId ? updatedOutput : o
            ));
            setSelectedOutput(updatedOutput);
          }}
        />
      )}

      {/* Commission Work Modal */}
      {showCommissionModal && (
        <CommissionWorkModal
          onClose={() => setShowCommissionModal(false)}
          onCommissionSubmitted={() => {
            setShowCommissionModal(false);
            // Optionally refresh outputs or show success message
          }}
        />
      )}
    </div>
  );
};