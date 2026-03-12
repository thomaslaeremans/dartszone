import { Badge } from '@/components/ui/badge';
import { Calendar, Users, Trophy, Euro, TabletSmartphone, Coins, PersonStanding, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TournamentInfoProps {
    tournament: any;
}

export default function TournamentInfo({ tournament }: TournamentInfoProps) {
    const participants = tournament.participants || [];
    const spotsLeft = tournament.max_players - participants.length;
    const navigate = useNavigate();

    const formatDateToDutch = (dateString: string) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        return date.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
    };

    const infoRows = [
        {
            icon: <Trophy className="h-4 w-4" />,
            label: "Type",
            value: (
                <Badge variant="outline" className="font-medium">
                    {tournament.tournament_type.charAt(0).toUpperCase() + tournament.tournament_type.slice(1)}
                </Badge>
            ),
        },
        {
            icon: <Calendar className="h-4 w-4" />,
            label: "Begint om",
            value: `${formatDateToDutch(tournament.start_date)} om ${tournament.start_time}`,
        },
        {
            icon: <PersonStanding className="h-4 w-4" />,
            label: "Geslacht",
            value: (
                <Badge variant="outline">
                    {tournament.gender.charAt(0).toUpperCase() + tournament.gender.slice(1)}
                </Badge>
            ),
        },
        {
            icon: <Users className="h-4 w-4" />,
            label: "Deelnemers",
            value: `Maximum ${tournament.max_players} spelers`,
        },
        {
            icon: <Euro className="h-4 w-4" />,
            label: "Inschrijvingsprijs",
            value: tournament.registration_fee === null ? "Gratis" : `€${tournament.registration_fee}`,
        },
        {
            icon: <TabletSmartphone className="h-4 w-4" />,
            label: "Tablet scoren",
            value: (
                <Badge className={Number(tournament.tablet_scoring) === 1
                    ? "bg-green-100 text-green-700 border border-green-600 dark:bg-green-950 dark:text-green-400"
                    : "bg-muted text-muted-foreground border"}>
                    {Number(tournament.tablet_scoring) === 1 ? "Ja" : "Nee"}
                </Badge>
            ),
        },
        {
            icon: <Coins className="h-4 w-4" />,
            label: "Geld in geld uit",
            value: (
                <Badge className={Number(tournament.money_in_out) === 1
                    ? "bg-green-100 text-green-700 border border-green-600 dark:bg-green-950 dark:text-green-400"
                    : "bg-muted text-muted-foreground border"}>
                    {Number(tournament.money_in_out) === 1 ? "Ja" : "Nee"}
                </Badge>
            ),
        },
    ];

    return (
        <div className="pt-4 space-y-4">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* Toernooi info */}
                <div className="rounded-xl border border-border overflow-hidden bg-background">
                    <div className="flex items-center gap-3 px-5 py-4 bg-muted/60 border-b border-border">
                        <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                            <Trophy className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-bold text-base">Toernooi Informatie</span>
                    </div>
                    <div className="divide-y divide-border/50">
                        {infoRows.map((row, i) => (
                            <div key={i} className={`flex items-center justify-between px-5 py-3 ${i % 2 !== 0 ? 'bg-muted/20' : ''}`}>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span className="text-muted-foreground/70">{row.icon}</span>
                                    {row.label}
                                </div>
                                <div className="text-sm font-medium text-right">{row.value}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Locatie */}
                <div className="rounded-xl border border-border overflow-hidden bg-background">
                    <div className="flex items-center gap-3 px-5 py-4 bg-muted/60 border-b border-border">
                        <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-bold text-base">Locatie</span>
                    </div>
                    <div className="p-0">
                        <iframe
                            width="100%"
                            height="320"
                            style={{ border: 0, display: 'block' }}
                            loading="lazy"
                            allowFullScreen
                            referrerPolicy="no-referrer-when-downgrade"
                            src={`https://www.google.com/maps?q=${encodeURIComponent(
                                `${tournament.address.street} ${tournament.address.house_number} ${tournament.address.postal_code} ${tournament.address.city}`
                            )}&output=embed`}
                        />
                    </div>
                </div>

            </div>

            {/* Deelnemers */}
            <div className="rounded-xl border border-border overflow-hidden bg-background">
                <div className="flex items-center justify-between px-5 py-4 bg-muted/60 border-b border-border">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <span className="font-bold text-base">Deelnemers</span>
                            <p className="text-xs text-muted-foreground">{participants.length} / {tournament.max_players} ingeschreven</p>
                        </div>
                    </div>
                    <Badge className={spotsLeft > 0
                        ? 'bg-green-100 text-green-700 border border-green-600 dark:bg-green-950 dark:text-green-400'
                        : 'bg-red-100 text-red-700 border border-red-600 dark:bg-red-950 dark:text-red-400'
                    }>
                        {spotsLeft > 0 ? `${spotsLeft} ${spotsLeft === 1 ? 'plaats' : 'plaatsen'} vrij` : 'Volzet'}
                    </Badge>
                </div>

                {participants.length === 0 ? (
                    <div className="py-10 text-center text-muted-foreground text-sm">
                        Nog geen deelnemers ingeschreven
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 p-4 max-h-[400px] overflow-y-auto">
                        {participants.map((participant: any, index: number) => (
                            <div
                                key={participant.id}
                                className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-muted/30 hover:bg-muted/60 transition-colors"
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                        <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 text-xs font-bold text-muted-foreground">
                                            {index + 1}
                                        </div>
                                        {participant.user_id ? (
                                            <button
                                                onClick={() => navigate(`/users/${participant.user_id}`)}
                                                className="font-medium text-sm truncate hover:text-red-600 hover:underline transition-colors text-left"
                                            >
                                                {participant.name}
                                            </button>
                                        ) : (
                                            <span className="font-medium text-sm truncate">{participant.name}</span>
                                        )}
                                    </div>
                                {participant.user_id && (
                                    <Badge variant="outline" className="text-xs shrink-0 ml-2">
                                        DZ
                                    </Badge>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
}