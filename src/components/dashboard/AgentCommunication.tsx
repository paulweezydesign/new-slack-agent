// @ts-nocheck
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useChatSocket, useSocket } from '@/lib/socket/useSocket';
import type { Agent } from '@/types/agent';

interface AgentCommunicationProps {
  agents: Agent[];
  className?: string;
}

interface Message {
  id: string;
  fromAgent: string;
  toAgent: string;
  content: string;
  timestamp: Date;
  type: 'direct' | 'broadcast' | 'system';
  status: 'sent' | 'delivered' | 'read';
  conversationId?: string;
  senderType?: 'user' | 'agent';
  messageType?: 'text' | 'file' | 'system' | 'task_update' | 'status_change';
}

interface MessageThread {
  participants: string[];
  lastMessage: Message;
  unreadCount: number;
  messages: Message[];
}

export function AgentCommunication({ agents, className = '' }: AgentCommunicationProps) {
  const { data: session } = useSession();
  const { sendMessage, joinConversation, leaveConversation, startTyping, stopTyping } = useChatSocket();
  const { 
    isConnected, 
    on, 
    off 
  } = useSocket();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState('');
  const [messageType, setMessageType] = useState<'direct' | 'broadcast'>('direct');
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Group messages into threads
  const messageThreads = messages.reduce((threads, message) => {
    const threadKey = message.type === 'broadcast' 
      ? 'broadcast'
      : [message.fromAgent, message.toAgent].sort().join('-');
    
    if (!threads[threadKey]) {
      threads[threadKey] = {
        participants: message.type === 'broadcast' 
          ? ['broadcast']
          : [message.fromAgent, message.toAgent],
        lastMessage: message,
        unreadCount: 0,
        messages: []
      };
    }
    
    threads[threadKey].messages.push(message);
    threads[threadKey].lastMessage = message;
    
    return threads;
  }, {} as Record<string, MessageThread>);

  // Sort threads by last message timestamp
  const sortedThreads = Object.entries(messageThreads).sort(
    ([, a], [, b]) => b.lastMessage.timestamp.getTime() - a.lastMessage.timestamp.getTime()
  );

  const selectedThreadData = selectedThread ? messageThreads[selectedThread] : null;

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Set up Socket.IO event listeners
  useEffect(() => {
    if (!isConnected) {
      setConnectionStatus('disconnected');
      return;
    }

    setConnectionStatus('connected');

    // Handle incoming messages
    const handleMessageReceived = (messageData: any) => {
      const message: Message = {
        id: messageData.id,
        fromAgent: messageData.senderId,
        toAgent: messageData.conversationId,
        content: messageData.content,
        timestamp: new Date(messageData.timestamp),
        type: messageData.messageType === 'broadcast' ? 'broadcast' : 'direct',
        status: 'delivered',
        conversationId: messageData.conversationId,
        senderType: messageData.senderType,
        messageType: messageData.messageType
      };
      
      setMessages(prev => [...prev, message]);
      setTimeout(scrollToBottom, 100);
    };

    // Handle message sent confirmation
    const handleMessageSent = (data: any) => {
      setMessages(prev => prev.map(msg => 
        msg.id === data.messageId ? { ...msg, status: 'sent' } : msg
      ));
    };

    // Handle typing indicators
    const handleUserTyping = (data: any) => {
      setTypingUsers(prev => new Set([...prev, data.userId]));
    };

    const handleUserStoppedTyping = (data: any) => {
      setTypingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(data.userId);
        return newSet;
      });
    };

    // Register event listeners
    on('chat:message_received', handleMessageReceived);
    on('chat:message_sent', handleMessageSent);
    on('chat:user_typing', handleUserTyping);
    on('chat:user_stopped_typing', handleUserStoppedTyping);

    return () => {
      off('chat:message_received', handleMessageReceived);
      off('chat:message_sent', handleMessageSent);
      off('chat:user_typing', handleUserTyping);
      off('chat:user_stopped_typing', handleUserStoppedTyping);
    };
  }, [isConnected, on, off, scrollToBottom]);

  // Handle sending messages
  const handleSendMessage = useCallback(() => {
    if (!newMessage.trim() || !isConnected) return;

    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const conversationId = selectedThread || `${messageType}_${Date.now()}`;

    // Add message optimistically to UI
    const message: Message = {
      id: messageId,
      fromAgent: session?.user?.id || 'system',
      toAgent: messageType === 'broadcast' ? 'all' : selectedRecipient,
      content: newMessage.trim(),
      timestamp: new Date(),
      type: messageType,
      status: 'sent',
      conversationId,
      senderType: 'user',
      messageType: 'text'
    };

    setMessages(prev => [...prev, message]);
    
    // Send via Socket.IO
    const participants = messageType === 'broadcast' 
      ? agents.map(agent => agent.id)
      : [selectedRecipient].filter(Boolean);

    sendMessage({
      conversationId,
      content: newMessage.trim(),
      participants,
      metadata: { mode: messageType }
    });
    setNewMessage('');
    
    // Stop typing indicator
    if (selectedThread) {
      stopTyping(selectedThread);
    }

    setTimeout(scrollToBottom, 100);
  }, [newMessage, messageType, selectedRecipient, selectedThread, isConnected, session, agents, sendMessage, stopTyping, scrollToBottom]);

  // Handle typing indicators
  const handleTyping = useCallback((value: string) => {
    setNewMessage(value);
    
    if (!selectedThread || !isConnected) return;

    // Start typing indicator
    if (value.trim()) {
      startTyping(selectedThread);
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        stopTyping(selectedThread);
      }, 2000);
    } else {
      stopTyping(selectedThread);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  }, [selectedThread, isConnected, startTyping, stopTyping]);

  // Join/leave conversations
  useEffect(() => {
    if (selectedThread && isConnected) {
      joinConversation(selectedThread);
      return () => {
        leaveConversation(selectedThread);
      };
    }
  }, [selectedThread, isConnected, joinConversation, leaveConversation]);

  const getAgentName = (agentId: string | undefined) => {
    if (!agentId) return 'Unknown';
    if (agentId === 'system') return 'System';
    if (agentId === 'all' || agentId === 'broadcast') return 'All Agents';
    const agent = agents.find(a => a.id === agentId);
    return agent ? agent.name : agentId;
  };

  const getAgentTypeIcon = (agentId: string | undefined) => {
    if (!agentId) return '👤';
    if (agentId === 'system') return '🤖';
    if (agentId === 'all' || agentId === 'broadcast') return '📢';
    const agent = agents.find(a => a.id === agentId);
    if (!agent) return '👤';
    
    switch (agent.type) {
      case 'project-manager': return '📋';
      case 'frontend': return '🎨';
      case 'backend': return '⚙️';
      case 'designer': return '🎯';
      case 'research': return '🔍';
      case 'social': return '📱';
      default: return '👤';
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Demo messages on component mount
  useEffect(() => {
    if (agents.length > 1 && messages.length === 0) {
      const demoMessages: Message[] = [
        {
          id: 'demo1',
          fromAgent: agents[0]?.id || 'system',
          toAgent: agents[1]?.id || 'system',
          content: 'Hey! Ready to start working on the new project features?',
          timestamp: new Date(Date.now() - 300000), // 5 minutes ago
          type: 'direct',
          status: 'read'
        },
        {
          id: 'demo2',
          fromAgent: agents[1]?.id || 'system',
          toAgent: agents[0]?.id || 'system',
          content: 'Absolutely! I\'ve reviewed the requirements and have some ideas for the UI components.',
          timestamp: new Date(Date.now() - 240000), // 4 minutes ago
          type: 'direct',
          status: 'read'
        },
        {
          id: 'demo3',
          fromAgent: 'system',
          toAgent: 'all',
          content: 'Team sync meeting in 15 minutes. Please prepare your status updates.',
          timestamp: new Date(Date.now() - 60000), // 1 minute ago
          type: 'broadcast',
          status: 'delivered'
        }
      ];
      
      setMessages(demoMessages);
    }
  }, [agents, messages.length]);

  return (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg h-96 flex ${className}`}>
      {/* Thread List */}
      <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Messages</h3>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-500' : 
                connectionStatus === 'connecting' ? 'bg-yellow-500 dark:bg-yellow-400' : 'bg-red-500 dark:bg-red-400'
              }`} />
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {connectionStatus === 'connected' ? 'Live' : 
                 connectionStatus === 'connecting' ? 'Connecting...' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {sortedThreads.length === 0 ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
              No messages yet
            </div>
          ) : (
            sortedThreads.map(([threadKey, thread]) => (
              <div
                key={threadKey}
                className={`p-3 border-b border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ${
                  selectedThread === threadKey ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700' : ''
                }`}
                onClick={() => setSelectedThread(threadKey)}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{getAgentTypeIcon(thread.participants[0])}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {thread.participants.length === 1 && thread.participants[0] === 'broadcast'
                          ? 'Broadcast'
                          : thread.participants
                              .filter(p => p !== 'system')
                              .map(p => getAgentName(p))
                              .join(', ') || 'System'
                        }
                      </p>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatTime(thread.lastMessage.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                      {thread.lastMessage.content}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Message View */}
      <div className="flex-1 flex flex-col">
        {selectedThreadData ? (
          <>
            {/* Thread Header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{getAgentTypeIcon(selectedThreadData.participants[0])}</span>
                <h4 className="font-medium text-gray-900">
                  {selectedThreadData.participants.length === 1 && selectedThreadData.participants[0] === 'broadcast'
                    ? 'Broadcast Channel'
                    : selectedThreadData.participants
                        .filter(p => p !== 'system')
                        .map(p => getAgentName(p))
                        .join(', ') || 'System Messages'
                  }
                </h4>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {selectedThreadData.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.fromAgent === session?.user?.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                    message.fromAgent === session?.user?.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}>
                    <div className="flex items-center space-x-1 mb-1">
                      <span className="text-xs opacity-75">
                        {getAgentName(message.fromAgent)}
                      </span>
                      <span className="text-xs opacity-50">
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm">{message.content}</p>
                    {message.fromAgent === session?.user?.id && (
                      <div className="flex justify-end mt-1">
                        <span className="text-xs opacity-50">
                          {message.status === 'sent' && '✓'}
                          {message.status === 'delivered' && '✓✓'}
                          {message.status === 'read' && '✓✓'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {/* Typing indicators */}
              {typingUsers.size > 0 && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 text-gray-900 px-3 py-2 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span className="text-xs text-gray-500">
                        {Array.from(typingUsers).length === 1 ? 'Someone is typing...' : `${typingUsers.size} people are typing...`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => handleTyping(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder={isConnected ? "Type a message..." : "Connecting..."}
                  disabled={!isConnected}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:bg-gray-100"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || !isConnected}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  Send
                </button>
              </div>
              {!isConnected && (
                <div className="mt-2 text-xs text-red-500 dark:text-red-400 flex items-center space-x-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Chat is offline. Messages will be sent when connection is restored.</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No conversation selected</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Choose a conversation from the list to start messaging</p>
            </div>
          </div>
        )}
      </div>

      {/* New Message Panel */}
      {!selectedThread && (
        <div className="w-1/3 border-l border-gray-200 dark:border-gray-700 p-4">
          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Start New Conversation</h4>
          
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
              <select
                value={messageType}
                onChange={(e) => setMessageType(e.target.value as 'direct' | 'broadcast')}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="direct">Direct Message</option>
                <option value="broadcast">Broadcast</option>
              </select>
            </div>

            {messageType === 'direct' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recipient</label>
                <select
                  value={selectedRecipient}
                  onChange={(e) => setSelectedRecipient(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="">Select agent...</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {getAgentTypeIcon(agent.type)} {agent.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                value={newMessage}
                onChange={(e) => handleTyping(e.target.value)}
                placeholder={isConnected ? "Type your message..." : "Connecting..."}
                disabled={!isConnected}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:bg-gray-100"
              />
            </div>

            <button
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || (messageType === 'direct' && !selectedRecipient) || !isConnected}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {isConnected ? 'Send Message' : 'Connecting...'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
