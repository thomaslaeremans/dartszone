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
                setMatches(data.matches);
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

    return (
        <div className="overflow-x-auto max-w-full">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Datum</TableHead>
                        <TableHead>Spelers</TableHead>
                        <TableHead>Winnaar</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Best of</TableHead>
                        <TableHead></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {matches.map((match) => (
                        <TableRow key={match.id}>
                            <TableCell>
                                {new Date(match.created_at).toLocaleDateString('nl-NL')}
                            </TableCell>
                            <TableCell>
                                {match.settings.players.join(' vs ')}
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
                                {match.settings.bestOf}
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
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}