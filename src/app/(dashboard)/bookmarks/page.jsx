import { useState } from 'react';
import { useMemoFirebase, useCollection, useFirebase } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExternalLink, Trash2, Loader2, Bookmark as BookmarkIcon, FileText } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { collection, deleteDoc, doc, orderBy, query } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { BookmarkReportDialog } from '@/components/bookmarks/bookmark-report-dialog';
export default function BookmarksPage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [reportPaper, setReportPaper] = useState(null);
    const bookmarksQuery = useMemoFirebase(() => {
        if (!firestore || !user)
            return null;
        return query(collection(firestore, 'userProfiles', user.uid, 'bookmarks'), orderBy('addedAt', 'desc'));
    }, [firestore, user?.uid]);
    const { data: bookmarks, isLoading: loading, error } = useCollection(bookmarksQuery);
    async function handleDelete(bookmarkId) {
        if (!firestore || !user)
            return;
        const docRef = doc(firestore, 'userProfiles', user.uid, 'bookmarks', bookmarkId);
        deleteDoc(docRef)
            .then(() => {
            toast({
                title: "Paper removed",
                description: "Successfully deleted from your saved list.",
            });
        })
            .catch(async (err) => {
            const permissionError = new FirestorePermissionError({
                path: docRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    }
    return (<div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline">Saved Papers</h1>
        <p className="text-muted-foreground">Manage your bookmarks and generate detailed future research reports.</p>
      </div>

      {loading ? (<div className="flex justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary"/>
        </div>) : error ? (<Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive font-medium">Unable to load your bookmarks at this time.</p>
          </CardContent>
        </Card>) : bookmarks && bookmarks.length > 0 ? (<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bookmarks.map((bookmark) => (<Card key={bookmark.id} className="flex flex-col h-full hover:shadow-md transition-shadow">
              <CardHeader className="flex-1">
                <CardTitle className="text-lg line-clamp-3 leading-tight">{bookmark.title}</CardTitle>
                <CardDescription className="text-xs pt-1">
                  {bookmark.authors?.join(', ')} {bookmark.year ? `(${bookmark.year})` : ''}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0 space-y-2">
                <Button onClick={() => setReportPaper({ id: bookmark.id, title: bookmark.title, paperId: bookmark.paperId })} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                  <FileText className="h-4 w-4 mr-2"/>
                  Generate Report
                </Button>
                <div className="flex justify-between items-center gap-2">
                  <Button variant="outline" size="sm" asChild className="flex-1">
                    <a href={bookmark.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4 mr-2"/>
                      View Paper
                    </a>
                  </Button>
                  {user?.emailVerified && !user.isAnonymous && <Button aria-label="Delete saved paper" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(bookmark.id)}>
                    <Trash2 className="h-4 w-4"/>
                  </Button>}
                </div>
              </CardContent>
            </Card>))}
        </div>) : (<Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center p-16 text-center">
            <BookmarkIcon className="h-16 w-16 text-muted-foreground/30 mb-4"/>
            <h3 className="text-xl font-semibold mb-2">Your collection is empty</h3>
            <p className="text-muted-foreground max-w-sm mb-8">Discover and save academic papers in the Paper Analyzer to build your research library.</p>
            <Button asChild size="lg">
              <a href="/research-ahead">Go to Paper Analyzer</a>
            </Button>
          </CardContent>
        </Card>)}

      {reportPaper && (<BookmarkReportDialog isOpen={!!reportPaper} onClose={() => setReportPaper(null)} paperTitle={reportPaper.title} paperId={reportPaper.paperId}/>)}
    </div>);
}
