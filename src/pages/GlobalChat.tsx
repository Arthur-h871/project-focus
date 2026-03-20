import { useApp } from '@/lib/app-context';
import { ChatPanel } from '@/components/ChatPanel';
import { MessageSquare } from 'lucide-react';

export default function GlobalChat() {
  const { globalMessages, addGlobalMessage, currentUser } = useApp();

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] max-w-3xl">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          Global Chat
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Team-wide communication</p>
      </div>
      <div className="flex-1 bg-card border border-border rounded-lg overflow-hidden">
        <ChatPanel
          messages={globalMessages}
          onSend={(content) => addGlobalMessage({
            id: `m${Date.now()}`,
            userId: currentUser.id,
            userName: currentUser.name,
            content,
            timestamp: new Date().toISOString(),
          })}
        />
      </div>
    </div>
  );
}
