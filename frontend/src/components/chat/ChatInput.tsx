'use client';

import { useState, useCallback, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getMeetingSocket } from '@/services/socket.service';
import { useAuthStore } from '@/store/authStore';

interface ChatInputProps {
  meetingId: string;
  senderName?: string;
  onSendError?: (reason: string) => void;
}

export function ChatInput({
  meetingId,
  senderName: _senderName,
  onSendError,
}: ChatInputProps) {
  const [text, setText] = useState('');
  const token = useAuthStore((s) => s.accessToken);

  const trimmedText = text.trim();

  const send = useCallback(() => {
    const body = text.trim();
    if (!body) return;

    if (!token) {
      onSendError?.('You are not authenticated.');
      return;
    }

    const socket = getMeetingSocket(token);
    if (!socket || !socket.connected) {
      onSendError?.('Connection lost. Please wait while reconnecting.');
      return;
    }

    socket.emit('send-message', {
      meetingId,
      message: body,
      type: 'text',
    });

    setText('');
  }, [text, token, meetingId, onSendError]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        send();
      }
    },
    [send]
  );

  return (
    <div className="flex items-end gap-2 border-t border-sky-100 p-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Type a message..."
        aria-label="Type a message"
        rows={2}
        className="flex-1 resize-none rounded-lg border border-sky-200 bg-sky-50/50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
      />
      <Button
        type="button"
        size="icon"
        onClick={send}
        disabled={!trimmedText || !token}
        aria-label="Send message"
      >
        <Send className="h-4 w-4" />
      </Button>
    </div>
  );
}
