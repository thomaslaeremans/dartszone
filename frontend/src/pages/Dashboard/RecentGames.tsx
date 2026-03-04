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

export default function RecentGames() {
    const [matches, setMatches] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        async function fetchMatches() {
            try {
                const data = await matchAPI.getUserMatches();
                setMatches(data.matches.slice(0,10));
            } catch (error) {
                console.error('Error:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchMatches();
    }, []);

    if (loading) {
        return <p className="text-center py-8">Laden...</p>;
    }

    if (matches.length === 0) {
        return <p className="text-center py-8 text-muted-foreground">Nog geen matches gespeeld!</p>;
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
                <Table>
                    <TableHeader>
                        <TableRow>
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
                                <TableRow key={match.id}>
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
        </>
    );
}