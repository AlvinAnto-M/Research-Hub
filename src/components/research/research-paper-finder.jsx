import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { searchPapersAction } from '@/actions/search-papers';
import { summarizePaperAction } from '@/actions/summarize-paper';
import { Loader2, Search, ExternalLink, FileText, Bookmark } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Separator } from '../ui/separator';
import ReactMarkdown from 'react-markdown';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
const formSchema = z.object({
    query: z.string().min(3, "Please enter at least 3 characters."),
});
export function ResearchPaperFinder() {
    const { firestore, user } = useFirebase();
    const [searchState, setSearchState] = useState('idle');
    const [papers, setPapers] = useState([]);
    const [summary, setSummary] = useState('');
    const [selectedPaper, setSelectedPaper] = useState(null);
    const [isBookmarking, setIsBookmarking] = useState(null);
    const { toast } = useToast();
    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: { query: '' },
    });
    async function onSearchSubmit(values) {
        setSearchState('searching');
        setPapers([]);
        setSummary('');
        setSelectedPaper(null);
        const result = await searchPapersAction(values);
        if (result.papers) {
            if (result.papers.length === 0) {
                toast({
                    variant: "default",
                    title: "No Results",
                    description: "Your search did not return any papers. Try a different query.",
                });
                setSearchState('idle');
            }
            else {
                setPapers(result.papers);
                setSearchState('results');
            }
        }
        else {
            toast({
                variant: "destructive",
                title: "Error Searching Papers",
                description: result.error || "An unknown error occurred.",
            });
            setSearchState('error');
        }
    }
    async function onPaperSelect(paper) {
        setSearchState('summarizing');
        setSelectedPaper(paper);
        const result = await summarizePaperAction({ paperId: paper.paperId, title: paper.title });
        if (result.summary) {
            setSummary(result.summary);
            setSearchState('summary');
        }
        else {
            toast({
                variant: "destructive",
                title: "Error Generating Summary",
                description: result.error || "An unknown error occurred.",
            });
            setSearchState('results');
        }
    }
    async function handleBookmark(paper) {
        if (!firestore || !user) {
            toast({
                title: "Session not ready",
                description: "Please wait a moment for your session to initialize.",
            });
            return;
        }
        if (!user.emailVerified || user.isAnonymous) {
            toast({ title: 'Sign in with Google or a verified email account to save papers.' });
            return;
        }
        setIsBookmarking(paper.paperId);
        const bookmarksRef = collection(firestore, 'userProfiles', user.uid, 'bookmarks');
        const bookmarkData = {
            paperId: paper.paperId,
            title: paper.title,
            url: paper.url,
            authors: paper.authors.map(a => a.name),
            year: paper.year || null,
            addedAt: serverTimestamp(),
        };
        addDoc(bookmarksRef, bookmarkData)
            .then(() => {
            toast({
                title: "Paper Saved",
                description: `"${paper.title}" has been added to your collection.`,
            });
            setIsBookmarking(null);
        })
            .catch(async (error) => {
            const permissionError = new FirestorePermissionError({
                path: bookmarksRef.path,
                operation: 'create',
                requestResourceData: bookmarkData,
            });
            errorEmitter.emit('permission-error', permissionError);
            setIsBookmarking(null);
        });
    }
    const renderResults = () => {
        switch (searchState) {
            case 'searching':
            case 'summarizing':
                return (<div className="flex items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                  <p className="ml-4 text-muted-foreground">
                    {searchState === 'searching' ? 'Searching papers...' : 'Generating summary...'}
                  </p>
                </div>);
            case 'results':
                return (<div className="space-y-3 h-full max-h-[70vh] overflow-y-auto pr-2">
                    <h3 className="font-bold text-lg font-headline">Found Papers</h3>
                    {papers.map((paper) => (<Card key={paper.paperId} className="hover:bg-muted/50 transition-colors">
                            <CardHeader className="p-4">
                                <CardTitle className="text-base line-clamp-2">{paper.title}</CardTitle>
                                <CardDescription className="text-xs">
                                    {paper.authors.map(a => a.name).join(', ')} {paper.year ? `(${paper.year})` : ''}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-4 pt-0 flex gap-2">
                                <Button onClick={() => onPaperSelect(paper)} size="sm" variant="secondary" className="flex-1">
                                    <FileText className="mr-2 h-4 w-4"/>
                                    Summarize
                                </Button>
                                <Button onClick={() => handleBookmark(paper)} size="sm" variant="outline" disabled={isBookmarking === paper.paperId}>
                                    {isBookmarking === paper.paperId ? (<Loader2 className="h-4 w-4 animate-spin"/>) : (<Bookmark className="h-4 w-4"/>)}
                                </Button>
                            </CardContent>
                        </Card>))}
                </div>);
            case 'summary':
                if (!selectedPaper)
                    return null;
                return (<div className="rounded-md border p-6 bg-muted/50 h-full max-h-[70vh] overflow-y-auto">
                    <div className="flex justify-between items-start mb-4 gap-4">
                      <h3 className="font-bold text-lg font-headline">Executive Summary</h3>
                      <Button variant="outline" size="sm" onClick={() => handleBookmark(selectedPaper)} disabled={isBookmarking === selectedPaper.paperId}>
                         {isBookmarking === selectedPaper.paperId ? (<Loader2 className="h-4 w-4 animate-spin"/>) : (<Bookmark className="h-4 w-4 mr-2"/>)}
                        Save Paper
                      </Button>
                    </div>
                    <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-headline prose-headings:font-bold mb-6">
                      <ReactMarkdown>{summary}</ReactMarkdown>
                    </div>
                    <Separator className="my-6"/>
                    <div className="flex flex-col gap-2">
                      <h4 className="font-semibold text-sm">Reference</h4>
                      <p className="text-xs text-muted-foreground">{selectedPaper.title}</p>
                      <a href={selectedPaper.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline flex items-center">
                          View on Semantic Scholar <ExternalLink className="h-4 w-4 ml-2"/>
                      </a>
                    </div>
                </div>);
            case 'idle':
            default:
                return (<div className="flex items-center justify-center h-full border-2 border-dashed rounded-lg">
                    <p className="text-muted-foreground text-center p-8">Enter keywords on the left to discover and analyze research papers.</p>
                </div>);
        }
    };
    return (<div className="grid lg:grid-cols-2 gap-6 items-start">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Discover Research</CardTitle>
          <CardDescription>
            Search academic papers using the Semantic Scholar API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSearchSubmit)} className="space-y-4">
              <FormField control={form.control} name="query" render={({ field }) => (<FormItem>
                    <FormLabel>Research Topic</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., 'Deep Learning in Medicine'"/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>)}/>
              <Button type="submit" disabled={searchState === 'searching' || searchState === 'summarizing'} className="w-full">
                {searchState === 'searching' ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Search className="mr-2 h-4 w-4"/>}
                Search Papers
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="flex flex-col sticky top-20">
        <CardHeader>
          <CardTitle className="font-headline">Results & Analysis</CardTitle>
          <CardDescription>
            Insights and bookmarking options for your research.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-grow min-h-[400px]">
          {renderResults()}
        </CardContent>
      </Card>
    </div>);
}
