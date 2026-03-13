import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { matchAPI } from '@/services/matchService';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { Target, Loader2 } from 'lucide-react';

interface RecentGamesProps {
    limit?: number; // undefined = paginatie met load more
}

export default function RecentGames({ limit }: RecentGamesProps) {
    const [matches, setMatches] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [page, setPage] = useState(1);
    const { user } = useAuth();
    const navigate = useNavigate();

    const perPage = limit ?? 10;

    useEffect(() => {
        async function fetchMatches() {
            try {
                const data = await matchAPI.getUserMatches(1, limit ?? perPage);
                setMatches(data.matches);
                setHasMore(!limit && data.has_more);
                setPage(1);
            } catch (error) {
                console.error('Error:', error);
            } finally {
                setLoading(false);
            }
        }
        fetchMatches();
    }, [limit]);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const nextPage = page + 1;
            const data = await matchAPI.getUserMatches(nextPage, perPage);
            setMatches(prev => [...prev, ...data.matches]);
            setHasMore(data.has_more);
            setPage(nextPage);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoadingMore(false);
        }
    }

    if (loading) {
        return <p className="text-center py-8">Laden...</p>;
    }

    if (matches.length === 0) {
        return (
            <div className='p-8 rounded-xl bg-sidebar/50 w-full h-full flex flex-col items-center justify-center gap-4 mt-4'>
                <Target className="w-8 h-8 text-muted-foreground" />
                <div className='flex flex-col items-center lg:w-1/3 gap-2'>
                    <h2 className='text-lg font-bold'>Geen gegevens gevonden</h2>
                    <p className="text-center text-muted-foreground text-sm">Je hebt nog geen matches gespeeld. Start een nieuwe game of schrijf je in voor een tornooi om je voortgang hier te zien.</p>
                </div>
                <Button onClick={() => navigate("/quick-game")} variant="outline" className='p-5 mt-4'>Nieuwe activiteit</Button>
            </div>
        );
    }

    const getAverage = (match: any) => {
        const userPlayer = match.players?.find((p: any) => p.user_id === user?.id);
        const avg = userPlayer?.average;
        if (!avg) return null;
        return typeof avg === 'string' ? parseFloat(avg) : avg;
    };

    return (
        <>
            {/* Mobile: card layout */}
            <div className="flex flex-col gap-3 sm:hidden">
                {matches.map((match) => {
                    const avg = getAverage(match);
                    return (
                        <div
                            key={match.id}
                            className="rounded-xl border bg-background p-4 shadow-sm flex flex-col gap-3"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">
                                    {new Date(match.created_at).toLocaleDateString('nl-NL')}
                                </span>
                                {match.user_won ? (
                                    <Badge className="bg-green-100 border border-green-600 text-green-600 dark:bg-green-950">Gewonnen</Badge>
                                ) : (
                                    <Badge className="bg-red-100 border border-red-600 text-red-600 dark:bg-red-950" variant="destructive">Verloren</Badge>
                                )}
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="font-medium text-sm">{match.settings.players.join(' - ')}</span>
                                <span className="text-sm text-muted-foreground font-semibold">
                                    {match.legs_won[0]} - {match.legs_won[1]}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                {avg !== null ? (
                                    <Badge className="bg-yellow-100 text-yellow-700 border border-yellow-700 dark:bg-yellow-950 dark:text-yellow-500">
                                        Ø {avg.toFixed(2)}
                                    </Badge>
                                ) : (
                                    <span className="text-sm text-muted-foreground">-</span>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => navigate(`/match/${match.id}`)}
                                >
                                    Bekijk match
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Desktop: table layout */}
            <div className="hidden sm:block">
                <Table className="border-0">
                    <TableHeader>
                        <TableRow className="border-0 bg-transparent hover:bg-transparent">
                            <TableHead>Datum</TableHead>
                            <TableHead>Spelers</TableHead>
                            <TableHead>Winnaar</TableHead>
                            <TableHead>Score</TableHead>
                            <TableHead>Gemiddelde</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {matches.map((match) => {
                            const avg = getAverage(match);
                            return (
                                <TableRow
                                    key={match.id}
                                    className="border-0 even:bg-muted/30 odd:bg-transparent"
                                >
                                    <TableCell>
                                        {new Date(match.created_at).toLocaleDateString('nl-NL')}
                                    </TableCell>
                                    <TableCell>
                                        {match.settings.players.join(' - ')}
                                    </TableCell>
                                    <TableCell>
                                        {match.user_won ? (
                                            <Badge className="bg-green-100 border border-green-600 text-green-600 dark:bg-green-950">Gewonnen</Badge>
                                        ) : (
                                            <Badge className="bg-red-100 border border-red-600 text-red-600 dark:bg-red-950" variant="destructive">Verloren</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {match.legs_won[0]} - {match.legs_won[1]}
                                    </TableCell>
                                    <TableCell>
                                        {avg !== null ? (
                                            <Badge className="bg-yellow-100 text-yellow-700 border border-yellow-700 dark:bg-yellow-950 dark:text-yellow-500">
                                                Ø {avg.toFixed(2)}
                                            </Badge>
                                        ) : '-'}
                                    </TableCell>
                                    <TableCell className='flex justify-end'>
                                        <Button
                                            variant="outline"
                                            onClick={() => navigate(`/match/${match.id}`)}
                                        >
                                            Bekijk match
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            {limit ? (
                <div className="flex justify-end mt-1">
                    <Button variant="ghost" size="sm" className="text-red-700 font-bold hover:text-red-700" onClick={() => navigate('/statistics')}>
                        Alle matchen bekijken →
                    </Button>
                </div>
            ) : hasMore && (
                <div className="flex justify-center mt-4">
                    <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                        {loadingMore ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Laden...</>
                        ) : (
                            'Meer laden'
                        )}
                    </Button>
                </div>
            )}
        </>
    );
}