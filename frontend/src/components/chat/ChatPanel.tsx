'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { useUiStore } from '@/store/uiStore';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { meetingService } from '@/services/meeting.service';
import { getMeetingSocket } from '@/services/socket.service';
import type { ChatMessage } from '@/types/chat.types';

interface ChatPanelProps {
  meetingId: string;
}

interface SocketErrorPayload {
  code?: string;
  message?: string;
}

export function ChatPanel({ meetingId }: ChatPanelProps) {
  const toggleChat = useUiStore((s) => s.toggleChat);
  const messages = useChatStore((s) => s.messages);
  const addMessage = useChatStore((s) => s.addMessage);
  const loadHistory = useChatStore((s) => s.loadHistory);
  const markRead = useChatStore((s) => s.markRead);

  const token = useAuthStore((s) => s.accessToken);
  const senderName = useAuthStore((s) => s.user?.name ?? 'Guest');

  useEffect(() => {
    let isMounted = true;
    markRead();

    meetingService
      .getChat(meetingId)
      .then(({ data }) => {
        if (!isMounted || !data.success) return;
        loadHistory(data.data.messages);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error('Failed to load chat history:', err);
        toast.error('Could not load chat history');
      });

    return () => {
      isMounted = false;
    };
  }, [meetingId, loadHistory, markRead]);

  useEffect(() => {
    if (!token) return;

    const socket = getMeetingSocket(token);

    const handleNewMessage = ({ message }: { message: ChatMessage }) => {
      addMessage(message);
    };

    const handleSocketError = (err: SocketErrorPayload) => {
      if (err?.code === 'CHAT_FAILED') {
        toast.error(err.message ?? 'Chat failed');
      }
    };

    socket.on('new-message', handleNewMessage);
    socket.on('error', handleSocketError);

    return () => {
      socket.off('new-message', handleNewMessage);
      socket.off('error', handleSocketError);
    };
  }, [token, addMessage]);

  return (
    <aside className="flex w-80 flex-col border-l border-sky-100 bg-white shadow-lg">
      <header className="flex items-center justify-between border-b border-sky-100 p-4">
        <h3 className="font-semibold text-slate-900">In-call messages</h3>
        <button
          type="button"
          onClick={toggleChat}
          aria-label="Close chat panel"
          className="rounded p-1 text-slate-400 transition-colors hover:bg-sky-50 hover:text-sky-700"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <MessageList messages={messages} />
      <ChatInput meetingId={meetingId} senderName={senderName} />
    </aside>
  );
}
