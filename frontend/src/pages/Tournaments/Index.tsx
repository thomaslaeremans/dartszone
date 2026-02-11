import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentAPI } from '@/services/tournamentService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Users, Plus, User, GalleryHorizontalEnd, Network } from 'lucide-react';

export default function TournamentsIndex() {
    const navigate = useNavigate();
    const [tournaments, setTournaments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchTournaments() {
            try {
                const data = await tournamentAPI.getAll();
                setTournaments(data.tournaments);
            } catch (error) {
                console.error('Failed to fetch tournaments:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchTournaments();
    }, []);

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'upcoming':
                return <Badge className="bg-blue-500">Aankomend</Badge>;
            case 'ongoing':
                return <Badge className="bg-green-500">Bezig</Badge>;
            case 'completed':
                return <Badge className="bg-gray-500">Afgelopen</Badge>;
            case 'cancelled':
                return <Badge variant="destructive">Geannuleerd</Badge>;
            default:
                return <Badge>{status}</Badge>;
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p>Laden...</p>
            </div>
        );
    }

    return (
        <div className="pt-6 space-y-6">


            {/* Tournaments Grid */}
            {tournaments.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <p className="text-muted-foreground mb-4">
                            Er zijn geen toernooien gevonden.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="flex justify-between items-center gap-4">
                    {tournaments.map((tournament) => (
                        <Card
                            key={tournament.id}
                            className="hover:shadow-lg transition-shadow cursor-pointer w-1/2"
                            onClick={() => navigate(`/tournaments/${tournament.id}`)}
                        >
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <CardTitle className="text-xl">{tournament.name}</CardTitle>
                                    {getStatusBadge(tournament.status)}
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {tournament.description && (
                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                        {tournament.description}
                                    </p>
                                )}

                                <div className="space-y-2">
                                    <div className="flex items-center text-sm">
                                        <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                                        <span>
                                            {new Date(tournament.start_date).toLocaleDateString('nl-NL', {
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric',
                                            })}
                                            {' om '}
                                            {tournament.start_time.slice(11, 16)}
                                            {'u'}
                                        </span>
                                    </div>

                                    {tournament.address && (
                                        <div className="flex items-center text-sm">
                                            <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                                            <span>
                                                {tournament.address.city}, {tournament.address.country}
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex items-center text-sm">
                                        <Users className="mr-2 h-4 w-4 text-muted-foreground" />
                                        <span>Max. {tournament.max_players} spelers</span>
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-2">
                                    <Badge variant="outline" className="gap-1">
                                        {tournament.tournament_type === "enkel" ? (
                                            <User className="w-3 h-3" />
                                        ) : (
                                            <Users className="w-3 h-3" />
                                        )}
                                        {tournament.tournament_type.charAt(0).toUpperCase() + tournament.tournament_type.slice(1)}
                                    </Badge>
                                    <Badge variant="outline">
                                        {tournament.gender.charAt(0).toUpperCase() + tournament.gender.slice(1)}
                                    </Badge>
                                    {tournament.has_group_stage ? (<Badge variant="outline" className='gap-1'><GalleryHorizontalEnd className='w-3 h-3'/>Groepsfase</Badge>) : null}
                                    {tournament.has_consolation_knockout ? (<Badge variant="outline" className='gap-1'><Network className='w-3 h-3'/>Troost Knockout</Badge>) : null}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}