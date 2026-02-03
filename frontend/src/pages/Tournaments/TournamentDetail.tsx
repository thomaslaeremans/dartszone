import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Clock, Users, Trophy, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const statusColors: Record<string, string> = {
    upcoming: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    in_progress: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
    completed: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
};

export default function TournamentDetail() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [tournament, setTournament] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTournament = async () => {
            try {
                const response = await api.get(`/tournaments/${id}`);
                setTournament(response.data.data);
            } catch (error) {
                console.error("Error fetching tournament:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchTournament();
    }, [id]);

    if (loading) {
        return (
            <div className="p-6">
                <p className="text-muted-foreground">Laden...</p>
            </div>
        );
    }

    if (!tournament) {
        return (
            <div className="p-6">
                <p className="text-muted-foreground">Toernooi niet gevonden</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-6">
            <Button
                variant="ghost"
                onClick={() => navigate("/tournaments")}
                className="mb-4"
            >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Terug naar overzicht
            </Button>
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">{tournament.name}</h1>
                    <p className="text-muted-foreground">{tournament.description}</p>
                </div>
                <Badge className={statusColors[tournament.status]}>
                    {tournament.status}
                </Badge>
            </div>
            {/* Als tornooi upcoming is div laten zien met deelnemen knop */}
            {tournament.status === "upcoming" && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex flex-col items-left gap-4 md:flex-row md:items-center justify-between dark:bg-green-950 dark:border-green-800">
                    <div>
                        <p className="font-bold text-green-700 dark:text-green-400">De inschrijvingen zijn geopend.</p>

                        <p className="text-green-900 text-sm dark:text-green-200">
                            Je kan je inschrijven voor dit tornooi tot{" "}
                            {new Date(tournament.registration_closes_at.replace(" ", "T")).toLocaleString(
                                "nl-BE",
                                {
                                    weekday: "long",
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                }
                            )}
                        </p>
                    </div>
                    <Button>Deelnemen aan toernooi</Button>
                </div>
            )}
            <div className="flex flex-col md:flex-row gap-4">
                <Card className="w-full md:w-1/2">
                    <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                            <p>Informatie</p>
                        </CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="flex items-center gap-2 text-sm">
                            <Calendar className="w-4 h-4 text-muted-foreground" />
                            Datum:{" "}
                            {new Date(tournament.starts_at).toLocaleDateString("nl-BE", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        </div>

                        <div className="flex items-center gap-2 text-sm">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            Uur:{" "}
                            {new Date(tournament.starts_at).toLocaleTimeString("nl-BE", {
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                        </div>

                        <div className="flex items-center gap-2 text-sm">
                            <Users className="w-4 h-4 text-muted-foreground" />
                            Max deelnemers: {tournament.max_participants}
                        </div>

                        <div className="flex items-center gap-2 text-sm">
                            <Trophy className="w-4 h-4 text-muted-foreground" />
                            Format: {tournament.format}
                        </div>
                    </CardContent>
                </Card>
                <Card className="w-full md:w-1/2">
                    <CardHeader>
                        <CardTitle>Deelnemers</CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-2">
                        {(tournament.participant_records ?? []).length === 0 && (
                            <p className="text-muted-foreground">Nog geen deelnemers</p>
                        )}

                        {(tournament.participant_records ?? []).map((p: any) => (
                            <div
                                key={`${p.id}-${p.user_id}`}
                                className="flex justify-between items-center rounded-md"
                            >
                                <span>{p.user?.name ?? "Onbekende speler"}</span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
            <Card className="w-full">
                <CardHeader>
                    <CardTitle>Adres</CardTitle>
                    <p>{tournament.address?.street} {tournament.address?.house_number}</p>
                    <p>{tournament.address?.postal_code} {tournament.address?.city}</p>
                </CardHeader>

                <CardContent className="space-y-2">
                    {tournament.address && (
                        <div>
                            <iframe
                                width="100%"
                                height="450"
                                style={{ border: 0, borderRadius: "8px" }}
                                loading="lazy"
                                allowFullScreen
                                src={`https://www.google.com/maps?q=${encodeURIComponent(
                                    `${tournament.address.street} ${tournament.address.house_number}, ${tournament.address.postal_code} ${tournament.address.city}, ${tournament.address.country}`
                                )}&output=embed`}
                            />
                        </div>
                    )}

                </CardContent>
            </Card>
        </div>
    );
}