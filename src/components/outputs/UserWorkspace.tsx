'use client';

import { useState, useEffect } from 'react';
import { 
  Folder, 
  Plus, 
  Star, 
  Clock, 
  Bookmark, 
  Filter, 
  Search,
  Grid,
  List,
  FolderPlus,
  Edit3,
  Trash2,
  Move
} from 'lucide-react';
import { OutputCard } from './OutputCard';
import { AgentOutput } from './OutputGallery';

export interface WorkspaceFolder {
  id: string;
  name: string;
  description?: string;
  color: string;
  outputIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserWorkspaceProps {
  onSelectOutput?: (output: AgentOutput) => void;
}

export const UserWorkspace = ({ onSelectOutput }: UserWorkspaceProps) => {
  const [folders, setFolders] = useState<WorkspaceFolder[]>([]);
  const [outputs, setOutputs] = useState<AgentOutput[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [editingFolder, setEditingFolder] = useState<WorkspaceFolder | null>(null);
  const [loading, setLoading] = useState(true);

  // Default folders
  const defaultFolders: WorkspaceFolder[] = [
    {
      id: 'all',
      name: 'All Outputs',
      description: 'All your agent outputs',
      color: 'gray',
      outputIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'bookmarked',
      name: 'Bookmarked',
      description: 'Your starred outputs',
      color: 'yellow',
      outputIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'recent',
      name: 'Recent',
      description: 'Recently created outputs',
      color: 'blue',
      outputIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  useEffect(() => {
    loadWorkspaceData();
  }, []);

  const loadWorkspaceData = async () => {
    try {
      // Load folders
      const foldersResponse = await fetch('/api/workspace/folders');
      if (foldersResponse.ok) {
        const foldersData = await foldersResponse.json();
        setFolders([...defaultFolders, ...foldersData.folders]);
      } else {
        setFolders(defaultFolders);
      }

      // Load outputs
      const outputsResponse = await fetch('/api/outputs');
      if (outputsResponse.ok) {
        const outputsData = await outputsResponse.json();
        setOutputs(outputsData.outputs || []);
      }
    } catch (error) {
      console.error('Failed to load workspace data:', error);
      setFolders(defaultFolders);
    } finally {
      setLoading(false);
    }
  };

  const createFolder = async (folderData: Partial<WorkspaceFolder>) => {
    try {
      const response = await fetch('/api/workspace/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(folderData)
      });

      if (response.ok) {
        const newFolder = await response.json();
        setFolders(prev => [...prev, newFolder.folder]);
        setShowCreateFolder(false);
      }
    } catch (error) {
      console.error('Failed to create folder:', error);
    }
  };

  const updateFolder = async (folderId: string, updates: Partial<WorkspaceFolder>) => {
    try {
      const response = await fetch(`/api/workspace/folders/${folderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        const updatedFolder = await response.json();
        setFolders(prev => prev.map(f => f.id === folderId ? updatedFolder.folder : f));
        setEditingFolder(null);
      }
    } catch (error) {
      console.error('Failed to update folder:', error);
    }
  };

  const deleteFolder = async (folderId: string) => {
    if (defaultFolders.some(f => f.id === folderId)) return; // Can't delete default folders

    try {
      const response = await fetch(`/api/workspace/folders/${folderId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setFolders(prev => prev.filter(f => f.id !== folderId));
        if (selectedFolder === folderId) {
          setSelectedFolder('all');
        }
      }
    } catch (error) {
      console.error('Failed to delete folder:', error);
    }
  };

  const addOutputToFolder = async (outputId: string, folderId: string) => {
    try {
      const response = await fetch(`/api/workspace/folders/${folderId}/outputs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outputId })
      });

      if (response.ok) {
        setFolders(prev => prev.map(f => 
          f.id === folderId 
            ? { ...f, outputIds: [...f.outputIds, outputId] }
            : f
        ));
      }
    } catch (error) {
      console.error('Failed to add output to folder:', error);
    }
  };

  const removeOutputFromFolder = async (outputId: string, folderId: string) => {
    try {
      const response = await fetch(`/api/workspace/folders/${folderId}/outputs/${outputId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setFolders(prev => prev.map(f => 
          f.id === folderId 
            ? { ...f, outputIds: f.outputIds.filter(id => id !== outputId) }
            : f
        ));
      }
    } catch (error) {
      console.error('Failed to remove output from folder:', error);
    }
  };

  const getFilteredOutputs = () => {
    let filtered = outputs;

    // Filter by folder
    if (selectedFolder) {
      const folder = folders.find(f => f.id === selectedFolder);
      if (folder) {
        switch (folder.id) {
          case 'all':
            // Show all outputs
            break;
          case 'bookmarked':
            filtered = filtered.filter(output => output.isBookmarked);
            break;
          case 'recent':
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            filtered = filtered.filter(output => new Date(output.createdAt) > oneDayAgo);
            break;
          default:
            filtered = filtered.filter(output => folder.outputIds.includes(output.outputId));
        }
      }
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(output =>
        output.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        output.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        output.agentName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
  };

  const folderColors = {
    gray: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    green: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    red: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    pink: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
    indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200'
  };

  const filteredOutputs = getFilteredOutputs();
  const selectedFolderData = folders.find(f => f.id === selectedFolder) || folders[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar - Folders */}
      <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              My Workspace
            </h2>
            <button
              onClick={() => setShowCreateFolder(true)}
              className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
              title="Create folder"
            >
              <FolderPlus className="w-5 h-5" />
            </button>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search outputs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            />
          </div>
        </div>

        {/* Folders List */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {folders.map((folder) => {
              const outputCount = folder.id === 'all' 
                ? outputs.length 
                : folder.id === 'bookmarked'
                ? outputs.filter(o => o.isBookmarked).length
                : folder.id === 'recent'
                ? outputs.filter(o => new Date(o.createdAt) > new Date(Date.now() - 24 * 60 * 60 * 1000)).length
                : folder.outputIds.length;

              return (
                <div
                  key={folder.id}
                  onClick={() => setSelectedFolder(folder.id)}
                  className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedFolder === folder.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className={`p-2 rounded-lg ${folderColors[folder.color as keyof typeof folderColors]}`}>
                      <Folder className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 dark:text-white truncate">
                        {folder.name}
                      </h3>
                      {folder.description && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                          {folder.description}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {outputCount}
                    </span>
                  </div>

                  {!defaultFolders.some(f => f.id === folder.id) && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingFolder(folder);
                        }}
                        className="p-1 text-gray-400 hover:text-blue-500 transition-colors"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFolder(folder.id);
                        }}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                {selectedFolderData?.name || 'All Outputs'}
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {filteredOutputs.length} outputs
              </p>
            </div>

            <div className="flex items-center gap-2">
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredOutputs.length === 0 ? (
            <div className="text-center py-12">
              <Folder className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No outputs in this folder
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {selectedFolder === 'all' 
                  ? 'Commission some work from agents to get started.'
                  : 'Add outputs to this folder to organize your work.'
                }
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
                  onClick={() => onSelectOutput?.(output)}
                  onBookmarkToggle={() => {
                    // Handle bookmark toggle
                    setOutputs(prev => prev.map(o => 
                      o.outputId === output.outputId 
                        ? { ...o, isBookmarked: !o.isBookmarked }
                        : o
                    ));
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Folder Modal */}
      {showCreateFolder && (
        <CreateFolderModal
          onClose={() => setShowCreateFolder(false)}
          onSave={createFolder}
        />
      )}

      {/* Edit Folder Modal */}
      {editingFolder && (
        <EditFolderModal
          folder={editingFolder}
          onClose={() => setEditingFolder(null)}
          onSave={(updates) => updateFolder(editingFolder.id, updates)}
        />
      )}
    </div>
  );
};

// Helper Components
const CreateFolderModal = ({ onClose, onSave }: { 
  onClose: () => void; 
  onSave: (data: Partial<WorkspaceFolder>) => void; 
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('blue');

  const colors = ['blue', 'green', 'yellow', 'red', 'purple', 'pink', 'indigo', 'gray'];

  const handleSave = () => {
    if (name.trim()) {
      onSave({ name: name.trim(), description: description.trim(), color });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-96">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Create New Folder
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Folder Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter folder name"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Color
            </label>
            <div className="flex gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 ${
                    color === c ? 'border-gray-900 dark:border-white' : 'border-gray-300 dark:border-gray-600'
                  } bg-${c}-500`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

const EditFolderModal = ({ folder, onClose, onSave }: { 
  folder: WorkspaceFolder;
  onClose: () => void; 
  onSave: (updates: Partial<WorkspaceFolder>) => void; 
}) => {
  const [name, setName] = useState(folder.name);
  const [description, setDescription] = useState(folder.description || '');
  const [color, setColor] = useState(folder.color);

  const colors = ['blue', 'green', 'yellow', 'red', 'purple', 'pink', 'indigo', 'gray'];

  const handleSave = () => {
    if (name.trim()) {
      onSave({ name: name.trim(), description: description.trim(), color });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-96">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Edit Folder
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Folder Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Color
            </label>
            <div className="flex gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 ${
                    color === c ? 'border-gray-900 dark:border-white' : 'border-gray-300 dark:border-gray-600'
                  } bg-${c}-500`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};