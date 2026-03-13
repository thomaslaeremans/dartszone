import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tournamentAPI } from '@/services/tournamentService';
import { Trophy, MapPin, Calendar, Users, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function UpcomingTournaments() {
    const [tournaments, setTournaments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        async function fetchTournaments() {
            try {
                const data = await tournamentAPI.getAll();
                const upcoming = (data.tournaments as any[])
                    .filter((t: any) => {
                        const start = new Date(t.start_date);
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        return start >= today && t.status !== 'completed';
                    })
                    .sort((a: any, b: any) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
                    .slice(0, 5);
                setTournaments(upcoming);
            } catch (error) {
                console.error('Error:', error);
            } finally {
                setLoading(false);
            }
        }
        fetchTournaments();
    }, []);

    function formatDate(dateStr: string) {
        return new Date(dateStr).toLocaleDateString('nl-NL', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    }

    function getDaysUntil(dateStr: string) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const start = new Date(dateStr);
        const diff = Math.round((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diff === 0) return 'Vandaag';
        if (diff === 1) return 'Morgen';
        return `Over ${diff} dagen`;
    }

    function getTypeLabel(type: string) {
        if (type === 'knockout') return 'Knockout';
        if (type === 'group_knockout') return 'Groep + Knockout';
        return type;
    }

    if (loading) {
        return <p className="text-center py-8 text-muted-foreground">Laden...</p>;
    }

    if (tournaments.length === 0) {
        return (
            <div className="p-8 rounded-xl bg-sidebar/50 w-full flex flex-col items-center justify-center gap-4 mt-4">
                <Trophy className="w-8 h-8 text-muted-foreground" />
                <div className="flex flex-col items-center gap-2">
                    <h2 className="text-lg font-bold">Geen opkomende tornooien</h2>
                    <p className="text-center text-muted-foreground text-sm">
                        Er zijn momenteel geen geplande tornooien. Maak zelf een tornooi aan!
                    </p>
                </div>
                <Button variant="outline" className="mt-2 p-5" onClick={() => navigate('/tournaments/create')}>
                    Tornooi aanmaken
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-2 mt-2">
            {tournaments.map((t: any) => {
                const daysUntil = getDaysUntil(t.start_date);
                const isToday = daysUntil === 'Vandaag';
                const isSoon = typeof daysUntil === 'string' && daysUntil.startsWith('Over') && parseInt(daysUntil.split(' ')[1]) <= 7;

                return (
                    <div
                        key={t.id}
                        onClick={() => navigate(`/tournaments/${t.id}`)}
                        className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl shadow-sm border bg-background hover:bg-muted/50 cursor-pointer transition-colors group"
                    >
                        {/* Left: icon + info */}
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-red-100 dark:bg-red-950 flex items-center justify-center shrink-0">
                                <Trophy className="w-4 h-4 text-red-600 dark:text-red-400" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-semibold truncate">{t.name}</p>
                                <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Calendar className="w-3 h-3" />
                                        {formatDate(t.start_date)}{t.start_time ? ` · ${t.start_time}` : ''}
                                    </span>
                                    {t.address?.city && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <MapPin className="w-3 h-3" />
                                            {t.address.city}
                                        </span>
                                    )}
                                    {t.max_players && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <Users className="w-3 h-3" />
                                            max {t.max_players}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right: badges + arrow */}
                        <div className="flex items-center gap-2 shrink-0">
                            <Badge
                                className={`text-xs font-medium hidden sm:inline-flex ${
                                    isToday
                                        ? 'bg-green-100 text-green-700 border-green-300 dark:bg-green-950 dark:text-green-400'
                                        : isSoon
                                        ? 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-400'
                                        : 'bg-muted text-muted-foreground border-border'
                                }`}
                                variant="outline"
                            >
                                {daysUntil}
                            </Badge>
                            <Badge variant="outline" className="text-xs hidden md:inline-flex">
                                {getTypeLabel(t.tournament_type)}
                            </Badge>
                            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        </div>
                    </div>
                );
            })}

            <div className="flex justify-end mt-1">
                <Button variant="ghost" size="sm" className="text-red-700 font-bold hover:text-red-700" onClick={() => navigate('/tournaments')}>
                    Alle tornooien bekijken →
                </Button>
            </div>
        </div>
    );
}
