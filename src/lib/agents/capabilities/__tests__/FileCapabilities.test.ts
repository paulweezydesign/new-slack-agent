/**
 * @jest-environment node
 */

import { FileCapabilities } from '../FileCapabilities';
import { fileSystemManager } from '@/lib/filesystem/FileSystemManager';
import { File } from '@/lib/models/File';
import { FileShare } from '@/lib/models/FileShare';
import bcrypt from 'bcryptjs';

jest.mock('@/lib/filesystem/FileSystemManager', () => ({
  fileSystemManager: {
    initialize: jest.fn(),
    createAgentWorkspace: jest.fn(),
    createFile: jest.fn(),
    readFile: jest.fn(),
    updateFile: jest.fn(),
    deleteFile: jest.fn(),
    listFiles: jest.fn(),
    getStats: jest.fn()
  }
}));

jest.mock('@/lib/models/File', () => {
  const mockFile = jest.fn().mockImplementation((doc) => ({
    ...doc,
    save: jest.fn().mockResolvedValue(undefined)
  }));

  Object.assign(mockFile, {
    findOneAndUpdate: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn()
  });

  return { File: mockFile };
});

jest.mock('@/lib/models/FileShare', () => {
  const mockFileShare = jest.fn().mockImplementation((doc) => ({
    ...doc,
    save: jest.fn().mockResolvedValue(undefined)
  }));

  return { FileShare: mockFileShare };
});

jest.mock('@/lib/models/FileOperation', () => ({
  FileOperation: jest.fn().mockImplementation((doc) => ({
    ...doc,
    save: jest.fn().mockResolvedValue(undefined)
  }))
}));

jest.mock('@/lib/security/auditLogger', () => ({
  auditLogger: {
    logEvent: jest.fn().mockResolvedValue(undefined)
  }
}));

jest.mock('bcryptjs', () => ({
  __esModule: true,
  default: {
    hash: jest.fn().mockResolvedValue('hashed-password')
  }
}));

const context = {
  userId: 'user-1',
  agentId: 'agent-1',
  tenantId: 'tenant-1',
  projectId: 'project-1'
};

const metadata = {
  id: 'file-1',
  filename: 'source.txt',
  originalPath: 'source.txt',
  size: 12,
  mimeType: 'text/plain',
  hash: 'hash-1',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  createdBy: 'user-1',
  tenantId: 'tenant-1',
  projectId: 'project-1',
  agentId: 'agent-1',
  permissions: {
    owner: 'user-1',
    read: ['user-1'],
    write: ['user-1'],
    execute: [],
    inherit: true,
    public: false
  },
  tags: ['original'],
  isDeleted: false,
  version: 1
};

describe('FileCapabilities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('persists a copied file in the database', async () => {
    (File.findOne as jest.Mock).mockResolvedValue({
      fileId: 'file-1'
    });
    (fileSystemManager.readFile as jest.Mock).mockResolvedValue({
      content: Buffer.from('hello'),
      metadata
    });
    (fileSystemManager.createFile as jest.Mock).mockResolvedValue({
      ...metadata,
      id: 'file-copy',
      filename: 'copy.txt',
      originalPath: 'copy.txt',
      hash: 'hash-copy',
      tags: ['original', 'copy']
    });

    const result = await new FileCapabilities(context).copyFile('source.txt', 'copy.txt');

    expect(result.success).toBe(true);
    expect(File).toHaveBeenCalledWith(expect.objectContaining({
      fileId: 'file-copy',
      originalPath: 'copy.txt',
      physicalPath: 'copy.txt',
      hash: 'hash-copy',
      status: 'active'
    }));
  });

  test('hashes share passwords and generates a share URL', async () => {
    (File.findOne as jest.Mock).mockResolvedValue({
      fileId: 'file-1'
    });

    const result = await new FileCapabilities(context).shareFile(
      'source.txt',
      [{
        type: 'user',
        id: 'user-2',
        name: 'User Two',
        permissions: {
          read: true,
          write: false,
          execute: false,
          share: false,
          delete: false
        }
      }],
      {
        shareType: 'temporary',
        accessLevel: 'view',
        password: 'plain-password'
      }
    );

    expect(result.success).toBe(true);
    expect(bcrypt.hash).toHaveBeenCalledWith('plain-password', 12);
    expect(FileShare).toHaveBeenCalledWith(expect.objectContaining({
      password: 'hashed-password',
      shareUrl: expect.stringMatching(/^\/shared\/share_/)
    }));
  });

  test('treats list file patterns as literal text', async () => {
    (fileSystemManager.listFiles as jest.Mock).mockResolvedValue([
      { ...metadata, filename: 'a[.txt' },
      { ...metadata, id: 'file-2', filename: 'abc.txt', originalPath: 'abc.txt' }
    ]);

    const result = await new FileCapabilities(context).listFiles('', { pattern: '[' });

    expect(result.success).toBe(true);
    expect(result.data.files).toHaveLength(1);
    expect(result.data.files[0].filename).toBe('a[.txt');
  });
});
