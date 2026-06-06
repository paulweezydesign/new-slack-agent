'use client';

import { useState } from 'react';
import { 
  X, 
  Download, 
  Star, 
  Share2, 
  Edit3, 
  MessageSquare, 
  ThumbsUp, 
  ThumbsDown,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  FileText,
  Code,
  Image as ImageIcon,
  ExternalLink,
  Copy,
  Eye
} from 'lucide-react';
import { AgentOutput } from './OutputGallery';

export interface OutputViewerProps {
  output: AgentOutput;
  onClose: () => void;
  onUpdate: (updatedOutput: AgentOutput) => void;
}

export const OutputViewer = ({ output, onClose, onUpdate }: OutputViewerProps) => {
  const [activeTab, setActiveTab] = useState<'content' | 'details' | 'feedback' | 'history'>('content');
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' });
  const [showApprovalActions, setShowApprovalActions] = useState(output.status === 'completed');

  const handleApproval = async (action: 'approve' | 'reject', comment?: string) => {
    try {
      const response = await fetch(`/api/outputs/${output.outputId}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, comment })
      });

      if (response.ok) {
        const updatedOutput = await response.json();
        onUpdate(updatedOutput);
        setShowApprovalActions(false);
      }
    } catch (error) {
      console.error('Approval action failed:', error);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (feedback.rating === 0) return;

    try {
      const response = await fetch(`/api/outputs/${output.outputId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedback)
      });

      if (response.ok) {
        const updatedOutput = await response.json();
        onUpdate(updatedOutput);
        setFeedback({ rating: 0, comment: '' });
      }
    } catch (error) {
      console.error('Feedback submission failed:', error);
    }
  };

  const handleDownload = async () => {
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
    }
  };

  const handleCopyContent = () => {
    if (output.content) {
      navigator.clipboard.writeText(output.content);
    }
  };

  const renderContent = () => {
    switch (output.outputType) {
      case 'code':
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900 dark:text-white">Code Output</h4>
              <button
                onClick={handleCopyContent}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
            </div>
            <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto text-sm">
              <code>{output.content}</code>
            </pre>
          </div>
        );

      case 'image':
        return (
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 dark:text-white">Image Output</h4>
            {output.content && output.content.startsWith('data:image') ? (
              <img 
                src={output.content} 
                alt={output.title}
                className="max-w-full h-auto rounded-lg border border-gray-200 dark:border-gray-700"
              />
            ) : (
              <div className="flex items-center justify-center h-64 bg-gray-50 dark:bg-gray-900 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
                <div className="text-center">
                  <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600 dark:text-gray-400">Image not available for preview</p>
                </div>
              </div>
            )}
          </div>
        );

      case 'report':
      case 'analysis':
      case 'documentation':
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900 dark:text-white">
                {output.outputType.charAt(0).toUpperCase() + output.outputType.slice(1)}
              </h4>
              <button
                onClick={handleCopyContent}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
            </div>
            <div className="prose dark:prose-invert max-w-none">
              {output.content ? (
                <div className="whitespace-pre-wrap">{output.content}</div>
              ) : (
                <p className="text-gray-600 dark:text-gray-400">No content available</p>
              )}
            </div>
          </div>
        );

      default:
        return (
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 dark:text-white">Content</h4>
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
              {output.content ? (
                <pre className="whitespace-pre-wrap text-sm">{output.content}</pre>
              ) : (
                <p className="text-gray-600 dark:text-gray-400">No content available</p>
              )}
            </div>
          </div>
        );
    }
  };

  const renderDetails = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Basic Information</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Agent:</span>
              <span className="text-gray-900 dark:text-white">{output.agentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Type:</span>
              <span className="text-gray-900 dark:text-white">{output.outputType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Status:</span>
              <span className="text-gray-900 dark:text-white">{output.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Created:</span>
              <span className="text-gray-900 dark:text-white">
                {new Date(output.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Version:</span>
              <span className="text-gray-900 dark:text-white">{output.version}</span>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Quality Metrics</h4>
          <div className="space-y-3">
            {Object.entries(output.qualityMetrics).map(([key, value]) => (
              <div key={key}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400 capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}:
                  </span>
                  <span className="text-gray-900 dark:text-white">
                    {Math.round(value * 100)}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${value * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {output.structuredData && (
        <div>
          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Structured Data</h4>
          <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto text-sm">
            {JSON.stringify(output.structuredData, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );

  const renderFeedback = () => (
    <div className="space-y-6">
      {/* Existing Feedback */}
      {output.feedback.length > 0 && (
        <div>
          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Previous Feedback</h4>
          <div className="space-y-3">
            {output.feedback.map((fb, index) => (
              <div key={index} className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star 
                        key={i} 
                        className={`w-4 h-4 ${
                          i < fb.rating ? 'text-yellow-500 fill-current' : 'text-gray-300'
                        }`} 
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Rating: {fb.rating}/5
                  </span>
                </div>
                {fb.comment && (
                  <p className="text-sm text-gray-700 dark:text-gray-300">{fb.comment}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Feedback Form */}
      <div>
        <h4 className="font-medium text-gray-900 dark:text-white mb-3">Add Feedback</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">
              Rating
            </label>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setFeedback(prev => ({ ...prev, rating: i + 1 }))}
                  className="p-1"
                >
                  <Star 
                    className={`w-6 h-6 ${
                      i < feedback.rating ? 'text-yellow-500 fill-current' : 'text-gray-300'
                    } hover:text-yellow-400 transition-colors`} 
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">
              Comment (optional)
            </label>
            <textarea
              value={feedback.comment}
              onChange={(e) => setFeedback(prev => ({ ...prev, comment: e.target.value }))}
              placeholder="Share your thoughts about this output..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <button
            onClick={handleFeedbackSubmit}
            disabled={feedback.rating === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Submit Feedback
          </button>
        </div>
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-4">
      <h4 className="font-medium text-gray-900 dark:text-white">Version History</h4>
      
      <div className="space-y-3">
        {/* Current Version */}
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-700">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-blue-900 dark:text-blue-200">
              Version {output.version} (Current)
            </span>
            <span className="text-sm text-blue-600 dark:text-blue-400">
              {new Date(output.updatedAt).toLocaleString()}
            </span>
          </div>
          <p className="text-sm text-blue-800 dark:text-blue-300">
            Current active version
          </p>
        </div>

        {/* Previous Versions */}
        {output.previousVersions.map((version, index) => (
          <div key={index} className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-gray-900 dark:text-white">
                Version {version.version}
              </span>
              <button className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
                View
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {version.changes}
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
              {output.title}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              {output.description}
            </p>
          </div>
          
          <div className="flex items-center gap-2 ml-4">
            <button
              onClick={handleDownload}
              className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
              title="Download"
            >
              <Download className="w-5 h-5" />
            </button>
            
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-red-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Approval Actions */}
        {showApprovalActions && (
          <div className="px-6 py-4 bg-yellow-50 dark:bg-yellow-900/20 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                <span className="text-sm text-yellow-800 dark:text-yellow-200">
                  This output is awaiting your review
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleApproval('approve')}
                  className="flex items-center gap-2 px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve
                </button>
                
                <button
                  onClick={() => handleApproval('reject')}
                  className="flex items-center gap-2 px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          {[
            { id: 'content', label: 'Content', icon: FileText },
            { id: 'details', label: 'Details', icon: Eye },
            { id: 'feedback', label: 'Feedback', icon: MessageSquare },
            { id: 'history', label: 'History', icon: Clock }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'content' && renderContent()}
          {activeTab === 'details' && renderDetails()}
          {activeTab === 'feedback' && renderFeedback()}
          {activeTab === 'history' && renderHistory()}
        </div>
      </div>
    </div>
  );
};