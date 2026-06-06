'use client';

import { useState } from 'react';
import { 
  Star, 
  Eye, 
  Download, 
  Clock, 
  User, 
  FileText, 
  Code, 
  Image, 
  BarChart3,
  File,
  Database,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Loader
} from 'lucide-react';
import { AgentOutput } from './OutputGallery';

export interface OutputCardProps {
  output: AgentOutput;
  viewMode: 'grid' | 'list';
  onClick: () => void;
  onBookmarkToggle: () => void;
}

const getOutputTypeIcon = (type: string) => {
  switch (type) {
    case 'file': return <File className="w-4 h-4" />;
    case 'report': return <FileText className="w-4 h-4" />;
    case 'analysis': return <BarChart3 className="w-4 h-4" />;
    case 'code': return <Code className="w-4 h-4" />;
    case 'documentation': return <FileText className="w-4 h-4" />;
    case 'data': return <Database className="w-4 h-4" />;
    case 'image': return <Image className="w-4 h-4" />;
    default: return <File className="w-4 h-4" />;
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': 
    case 'approved': 
      return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    case 'pending': 
      return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    case 'in_progress': 
      return <Loader className="w-4 h-4 text-blue-500 animate-spin" />;
    case 'rejected': 
      return <XCircle className="w-4 h-4 text-red-500" />;
    default: 
      return <AlertCircle className="w-4 h-4 text-gray-500" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed': 
    case 'approved': 
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'pending': 
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
    case 'in_progress': 
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    case 'rejected': 
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    default: 
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
  }
};

const getAgentTypeColor = (agentType: string) => {
  switch (agentType.toLowerCase()) {
    case 'designer':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
    case 'frontenddeveloper':
    case 'frontend':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    case 'backenddeveloper':
    case 'backend':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'projectmanager':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
    case 'research':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
    case 'socialmedia':
      return 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200';
    case 'qa':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
  }
};

const formatRelativeTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);
  
  if (diffInHours < 1) {
    return 'Just now';
  } else if (diffInHours < 24) {
    return `${Math.floor(diffInHours)} hours ago`;
  } else if (diffInHours < 48) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString();
  }
};

const QualityIndicator = ({ score }: { score: number }) => {
  const getColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-500';
    if (score >= 0.6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="flex items-center gap-1">
      <div className="w-16 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div 
          className={`h-full ${getColor(score)} transition-all duration-300`}
          style={{ width: `${score * 100}%` }}
        />
      </div>
      <span className="text-xs text-gray-600 dark:text-gray-400">
        {Math.round(score * 100)}%
      </span>
    </div>
  );
};

export const OutputCard = ({ output, viewMode, onClick, onBookmarkToggle }: OutputCardProps) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDownloading(true);
    
    try {
      const response = await fetch(`/api/outputs/${output.outputId}/download`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${output.title}.${output.outputType === 'code' ? 'zip' : 'txt'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBookmarkToggle();
  };

  if (viewMode === 'list') {
    return (
      <div 
        onClick={onClick}
        className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <div className="flex items-center gap-2">
              {getOutputTypeIcon(output.outputType)}
              <div className="flex flex-col">
                <h3 className="font-medium text-gray-900 dark:text-white line-clamp-1">
                  {output.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1">
                  {output.description}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAgentTypeColor(output.agentType)}`}>
                {output.agentName}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(output.status)}`}>
                {output.status}
              </span>
            </div>

            <QualityIndicator score={output.qualityMetrics.overallScore} />

            <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
              <Clock className="w-4 h-4" />
              {formatRelativeTime(output.createdAt)}
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleBookmark}
                className={`p-1 rounded transition-colors ${
                  output.isBookmarked
                    ? 'text-yellow-500 hover:text-yellow-600'
                    : 'text-gray-400 hover:text-yellow-500'
                }`}
              >
                <Star className={`w-4 h-4 ${output.isBookmarked ? 'fill-current' : ''}`} />
              </button>
              
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="p-1 text-gray-400 hover:text-blue-500 transition-colors disabled:opacity-50"
              >
                {isDownloading ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </button>
              
              <button
                onClick={onClick}
                className="p-1 text-gray-400 hover:text-blue-500 transition-colors"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {getOutputTypeIcon(output.outputType)}
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAgentTypeColor(output.agentType)}`}>
            {output.agentName}
          </span>
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={handleBookmark}
            className={`p-1 rounded transition-colors ${
              output.isBookmarked
                ? 'text-yellow-500 hover:text-yellow-600'
                : 'text-gray-400 hover:text-yellow-500'
            }`}
          >
            <Star className={`w-4 h-4 ${output.isBookmarked ? 'fill-current' : ''}`} />
          </button>
          
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="p-1 text-gray-400 hover:text-blue-500 transition-colors disabled:opacity-50"
          >
            {isDownloading ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Title and Description */}
      <div className="mb-3">
        <h3 className="font-medium text-gray-900 dark:text-white mb-1 line-clamp-2">
          {output.title}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
          {output.description}
        </p>
      </div>

      {/* Quality Metrics */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
          <span>Quality Score</span>
          <span>{Math.round(output.qualityMetrics.overallScore * 100)}%</span>
        </div>
        <QualityIndicator score={output.qualityMetrics.overallScore} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getStatusIcon(output.status)}
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(output.status)}`}>
            {output.status}
          </span>
        </div>
        
        <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
          <Clock className="w-3 h-3" />
          {formatRelativeTime(output.createdAt)}
        </div>
      </div>

      {/* Tags */}
      {output.tags && output.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {output.tags.slice(0, 3).map((tag, index) => (
            <span 
              key={index}
              className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-400 rounded"
            >
              {tag}
            </span>
          ))}
          {output.tags.length > 3 && (
            <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-400 rounded">
              +{output.tags.length - 3}
            </span>
          )}
        </div>
      )}
    </div>
  );
};