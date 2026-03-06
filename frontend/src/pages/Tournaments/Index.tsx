import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentAPI } from '@/services/tournamentService';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users, User, GalleryHorizontalEnd, Network, ChevronRight } from 'lucide-react';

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
                <div className="py-12 text-center border rounded-lg">
                    <p className="text-muted-foreground">Er zijn geen toernooien gevonden.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {tournaments.map((tournament) => {
                        const statusColor =
                            tournament.status === "ongoing"
                                ? "bg-green-100 dark:bg-green-950 border-green-500 text-green-800 dark:text-green-200"
                                : tournament.status === "completed"
                                ? "bg-red-100 dark:bg-red-950 border-red-500 text-red-800 dark:text-red-200"
                                : "bg-blue-100 dark:bg-blue-950 border-blue-500 text-blue-800 dark:text-blue-200";

                        const monthShort = new Date(tournament.start_date).toLocaleDateString("nl-NL", { month: "short" }).toUpperCase();
                        const day = new Date(tournament.start_date).getDate().toString().padStart(2, "0");

                        return (
                            <div
                                key={tournament.id}
                                className="hover:shadow-lg transition-shadow cursor-pointer border border-sidebar rounded-lg"
                                onClick={() => navigate(`/tournaments/${tournament.id}`)}
                            >
                                <div className="flex gap-4">

                                    {/* Linker kolom — datum + status + gender */}
                                    <div className={`flex flex-col items-center justify-center w-32 shrink-0 px-2 py-3 gap-2 text-center rounded-l bg-red-50 dark:bg-red-950`}>
                                        <span className="text-xs font-semibold uppercase tracking-wide">{isToday(tournament.start_date) ? "VDG" : monthShort}</span>
                                        <span className="text-3xl font-bold leading-none">{day}</span>
                                        <Badge variant="outline" className="text-xs font-bold uppercase mt-1 rounded-xl">
                                            {tournament.status === "upcoming" && tournament.start_time.slice(0, 5)}
                                            {tournament.status === "ongoing" && "BEZIG"}
                                            {tournament.status === "completed" && "KLAAR"}
                                        </Badge>
                                        <span className="text-xs font-bold uppercase tracking-wide mt-1 opacity-70">
                                            {tournament.gender.toUpperCase()}
                                        </span>
                                    </div>

                                    {/* Rechter kolom — inhoud */}
                                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 p-4">

                                        {/* Titel + badges rechtsboven */}
                                        <div className="flex flex-col md:flex-row gap-4 items-start justify-between">
                                            <p className="font-bold text-lg leading-tight">{tournament.name}</p>
                                            <div className="flex gap-1 flex-wrap justify-end shrink-0">
                                                {tournament.has_consolation_knockout && (
                                                    <Badge variant="outline" className="text-xs gap-1 whitespace-nowrap">
                                                        <Network className="w-3 h-3" />
                                                        Troost Knockout
                                                    </Badge>
                                                )}
                                                {tournament.has_group_stage && (
                                                    <Badge variant="outline" className="text-xs gap-1 whitespace-nowrap">
                                                        <GalleryHorizontalEnd className="w-3 h-3" />
                                                        Groepsfase
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>

                                        {/* Locatie + spelers */}
                                        <div className="flex flex-col gap-1">
                                            {tournament.address && (
                                                <div className="flex items-center text-sm text-muted-foreground gap-1">
                                                    <MapPin className="w-4 h-4 shrink-0" />
                                                    <span className="truncate">{tournament.address.city}, {tournament.address.country}</span>
                                                </div>
                                            )}
                                            <div className="flex items-center text-sm text-muted-foreground gap-1">
                                                <Users className="w-4 h-4 shrink-0" />
                                                <span>Max. {tournament.max_players} spelers</span>
                                            </div>
                                        </div>

                                        {/* Onderbalk — spelvorm + organisator + details link */}
                                        <div className="flex flex-col items-start md:flex-row md:items-end justify-between gap-2 pt-4 border-t">
                                            <div className="flex gap-6">
                                                <div>
                                                    <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Spelvorm</p>
                                                    <div className="flex items-center gap-1 text-sm font-semibold mt-0.5">
                                                        {tournament.tournament_type === "enkel" ? (
                                                            <User className="w-3.5 h-3.5" />
                                                        ) : (
                                                            <Users className="w-3.5 h-3.5" />
                                                        )}
                                                        {tournament.tournament_type.charAt(0).toUpperCase() + tournament.tournament_type.slice(1)}
                                                    </div>
                                                </div>
                                                {tournament.organizer && (
                                                    <div>
                                                        <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Organisator</p>
                                                        <p className="text-sm font-semibold mt-0.5">{tournament.organizer}</p>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1 text-red-600 text-sm font-semibold shrink-0">
                                                Details bekijken
                                                <ChevronRight className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}