import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentAPI } from '@/services/tournamentService';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users, User, GalleryHorizontalEnd, Network } from 'lucide-react';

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

    const isToday = (dateString: string) => {
        const date = new Date(dateString);
        const today = new Date();

        return (
            date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear()
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p>Laden...</p>
            </div>
        );
    }

    return (
        <div className="pt-6 space-y-6 max-w-6xl mx-auto">

            {tournaments.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <p className="text-muted-foreground mb-4">
                            Er zijn geen toernooien gevonden.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {tournaments.map((tournament) => (
                        <Card
                            key={tournament.id}
                            className="hover:shadow-lg transition-shadow cursor-pointer"
                            onClick={() => navigate(`/tournaments/${tournament.id}`)}
                        >
                            <CardContent className="pt-6">

                                {/* ⭐ 2 kolommen layout */}
                                <div className="flex gap-4">

                                    {/* Kolom 1 — datumblok + gender */}
                                    <div className="flex flex-col gap-2">

                                        {/* Datumblok met statuskleur */}
                                        <div
                                            className={`
                                                flex flex-col w-[120px] gap-2 px-3 py-1 rounded-lg text-sm items-center justify-center border h-full
                                               ${tournament.status === "ongoing"
                                                    ? "bg-green-100 dark:bg-green-950 border-green-500 text-green-800 dark:text-green-200"
                                                    : tournament.status === "completed"
                                                        ? "bg-red-100 dark:bg-red-950 border-red-500 text-red-800 dark:text-red-200"
                                                        : "bg-blue-100 dark:bg-blue-950 border-blue-500 text-blue-800 dark:text-blue-200"
                                                }
                                            `}
                                        >
                                            <p>
                                                {isToday(tournament.start_date)
                                                    ? "Vandaag"
                                                    : new Date(tournament.start_date).toLocaleDateString("nl-NL", {
                                                        day: "numeric",
                                                        month: "short",
                                                    })}
                                            </p>

                                            <p className="font-bold text-xl">
                                                {tournament.status === "upcoming" && tournament.start_time.slice(0, 5)}
                                                {tournament.status === "ongoing" && "Bezig"}
                                                {tournament.status === "completed" && "Afgelopen"}
                                            </p>
                                        </div>

                                        {/* Gender badge */}
                                        <Badge
                                            variant="outline"
                                            className="flex w-full items-center justify-center"
                                        >
                                            {tournament.gender.charAt(0).toUpperCase() + tournament.gender.slice(1)}
                                        </Badge>
                                    </div>

                                    {/* Kolom 2 — volledige inhoud */}
                                    <div className="flex-1 space-y-3">

                                        <p className="font-bold text-xl">{tournament.name}</p>

                                        {tournament.description && (
                                            <p className="text-sm text-muted-foreground line-clamp-3">
                                                {tournament.description}
                                            </p>
                                        )}

                                        <div className="space-y-2">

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

                                        <div className="flex gap-2 flex-wrap pt-2">

                                            {/* Type */}
                                            <Badge variant="outline" className="gap-1">
                                                {tournament.tournament_type === "enkel" ? (
                                                    <User className="w-3 h-3" />
                                                ) : (
                                                    <Users className="w-3 h-3" />
                                                )}
                                                {tournament.tournament_type.charAt(0).toUpperCase() +
                                                    tournament.tournament_type.slice(1)}
                                            </Badge>

                                            {/* Groepsfase */}
                                            {tournament.has_group_stage && (
                                                <Badge variant="outline" className="gap-1">
                                                    <GalleryHorizontalEnd className="w-3 h-3" />
                                                    Groepsfase
                                                </Badge>
                                            )}

                                            {/* Troost */}
                                            {tournament.has_consolation_knockout && (
                                                <Badge variant="outline" className="gap-1">
                                                    <Network className="w-3 h-3" />
                                                    Troost Knockout
                                                </Badge>
                                            )}
                                        </div>

                                    </div>

                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}