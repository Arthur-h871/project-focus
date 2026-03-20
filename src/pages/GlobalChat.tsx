import { useApp } from '@/lib/app-context';
import { ChatPanel } from '@/components/ChatPanel';
import { MessageSquare } from 'lucide-react';

export default function GlobalChat() {
  const { globalMessages, sendGlobalMessage, refreshGlobalChat } = useApp();

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] w-full">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          Global Chat
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Team-wide communication</p>
      </div>
      <div className="flex-1 min-h-0">
        <ChatPanel
          messages={globalMessages}
          onSend={async (content) => {
            await sendGlobalMessage(content);
          }}
          onRefresh={refreshGlobalChat}
        />
      </div>
    </div>
  );
}
