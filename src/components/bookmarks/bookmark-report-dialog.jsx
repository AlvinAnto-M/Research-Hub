import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Loader2, Send, MessageSquare, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { generateBookmarkReportAction } from '@/actions/generate-bookmark-report';
import { researchMentorChatAction } from '@/actions/research-mentor-chat';
import { useToast } from '@/hooks/use-toast';
export function BookmarkReportDialog({ isOpen, onClose, paperTitle, paperId }) {
    const [report, setReport] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [chatInput, setChatInput] = useState('');
    const [chatHistory, setChatHistory] = useState([]);
    const [isChatLoading, setIsChatLoading] = useState(false);
    const { toast } = useToast();
    const reportRequest = useRef(null);
    useEffect(() => {
        if (!isOpen || !paperId) return;
        let active = true;
        setIsLoading(true);
        setReport('');
        setChatHistory([]);
        if (reportRequest.current?.paperId !== paperId) {
            reportRequest.current = { paperId, promise: generateBookmarkReportAction({ paperId }) };
        }
        reportRequest.current.promise.then(result => {
            if (!active) return;
            if (result.report) setReport(result.report);
            else {
                toast({ variant: 'destructive', title: 'Report Failed', description: result.error });
                onClose();
            }
            setIsLoading(false);
        });
        return () => { active = false; };
    }, [isOpen, paperId]);
    async function handleChat() {
        if (isChatLoading || !chatInput.trim() || !report)
            return;
        const userMsg = chatInput;
        setChatInput('');
        setChatHistory(prev => [...prev, { role: 'user', content: userMsg }]);
        setIsChatLoading(true);
        const result = await researchMentorChatAction({
            reportContext: report,
            userQuery: userMsg,
            history: chatHistory.slice(-100),
        });
        if (result.response) {
            setChatHistory(prev => [...prev, { role: 'model', content: result.response }]);
        }
        else {
            toast({
                variant: "destructive",
                title: "Mentor Offline",
                description: result.error,
            });
        }
        setIsChatLoading(false);
    }
    return (<Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 border-b shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary"/>
            <DialogTitle className="font-headline text-xl">Future Research Report</DialogTitle>
          </div>
          <DialogDescription className="line-clamp-1">
            Analyzing: {paperTitle}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row min-h-0">
          {/* Report Section */}
          <div className="flex-1 p-6 flex flex-col border-b lg:border-b-0 lg:border-r min-h-0">
            <h3 className="font-bold mb-4 flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground shrink-0">
              Future Work Analysis
            </h3>
            <ScrollArea className="flex-1 pr-4">
              {isLoading ? (<div className="flex flex-col items-center justify-center h-full space-y-4">
                  <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                  <p className="text-sm text-muted-foreground animate-pulse">Expanding research horizons...</p>
                </div>) : (<div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{report}</ReactMarkdown>
                </div>)}
            </ScrollArea>
          </div>

          {/* Chat Section */}
          <div className="w-full lg:w-[380px] p-6 flex flex-col bg-muted/10 min-h-0">
            <h3 className="font-bold mb-4 flex items-center gap-2 text-sm uppercase tracking-wider text-muted-foreground shrink-0">
              <MessageSquare className="h-4 w-4"/>
              Research Mentor
            </h3>
            <ScrollArea className="flex-1 mb-4 pr-2">
              <div className="space-y-4">
                {chatHistory.length === 0 && !isLoading && (<p className="text-xs text-muted-foreground text-center py-4 italic">
                    Ask me how to implement these future research paths!
                  </p>)}
                {chatHistory.map((msg, i) => (<div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] rounded-lg px-3 py-2 text-xs ${msg.role === 'user'
                ? 'bg-primary text-primary-foreground'
                : 'bg-card border shadow-sm'}`}>
                      <ReactMarkdown className="prose prose-xs dark:prose-invert">{msg.content}</ReactMarkdown>
                    </div>
                  </div>))}
                {isChatLoading && (<div className="flex justify-start">
                    <div className="bg-card border rounded-lg px-3 py-2">
                      <Loader2 className="h-3 w-3 animate-spin text-primary"/>
                    </div>
                  </div>)}
              </div>
            </ScrollArea>
            <div className="flex gap-2 shrink-0">
              <Input placeholder="Ask follow-up..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleChat()} className="text-xs h-9" suppressHydrationWarning/>
              <Button size="sm" onClick={handleChat} disabled={isChatLoading || !chatInput.trim() || !report}>
                <Send className="h-3 w-3"/>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>);
}
