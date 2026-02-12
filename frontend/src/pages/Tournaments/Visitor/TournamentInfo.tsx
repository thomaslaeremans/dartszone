import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, UserPlus, Users, Trophy, Euro, TabletSmartphone, Coins, PersonStanding, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface TournamentInfoProps {
    tournament: any;
}

export default function TournamentInfo({ tournament }: TournamentInfoProps) {
    const participants = tournament.participants || [];
    const spotsLeft = tournament.max_players - participants.length;

    const formatDateToDutch = (dateString: string) => {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("nl-NL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

    return (
        <div className='pt-4 space-y-6'>
            <div className='flex flex-col lg:flex-row gap-4'>
                <Card className='w-full'>
                    <CardHeader>
                        <CardTitle>Toernooi Informatie</CardTitle>
                    </CardHeader>

                    <CardContent>
                        <Table>
                            <TableBody>

                                {/* Toernooi type */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <Trophy className="h-4 w-4 text-muted-foreground" />
                                        Type
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline">
                                            {tournament.tournament_type.charAt(0).toUpperCase() +
                                                tournament.tournament_type.slice(1)}
                                        </Badge>
                                    </TableCell>
                                </TableRow>

                                {/* Datum & tijd */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                        Begint om
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {formatDateToDutch(tournament.start_date)}{" om "}{tournament.start_time}
                                    </TableCell>
                                </TableRow>

                                {/* Geslacht */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <PersonStanding className="h-4 w-4 text-muted-foreground" />
                                        Geslacht
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        <Badge variant="outline">
                                            {tournament.gender.charAt(0).toUpperCase() +
                                                tournament.gender.slice(1)}
                                        </Badge>
                                    </TableCell>
                                </TableRow>


                                {/* Deelnemers */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                        Deelnemers
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        Maximum {tournament.max_players} spelers
                                    </TableCell>
                                </TableRow>

                                {/* Inschrijvingsprijs */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <Euro className="h-4 w-4 text-muted-foreground" />
                                        Inschrijvingsprijs
                                    </TableCell>

                                    <TableCell className="text-muted-foreground">
                                        {tournament.registration_fee === null
                                            ? "Gratis"
                                            : `€${tournament.registration_fee}`}
                                    </TableCell>
                                </TableRow>

                                {/* Tablet score */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <TabletSmartphone className="h-4 w-4 text-muted-foreground" />
                                        Tablet scoren
                                    </TableCell>

                                    <TableCell>
                                        <Badge
                                            variant={Number(tournament.tablet_scoring) === 1 ? "default" : "outline"}
                                            className={Number(tournament.tablet_scoring) === 1 ? "bg-green-100 text-green-700 border border-green-700 dark:bg-green-950 dark:text-green-100" : ""}
                                        >
                                            {Number(tournament.tablet_scoring) === 1 ? "Ja" : "Nee"}
                                        </Badge>
                                    </TableCell>
                                </TableRow>

                                {/* Money in money out */}
                                <TableRow>
                                    <TableCell className="font-medium flex items-center gap-2">
                                        <Coins className="h-4 w-4 text-muted-foreground" />
                                        Geld in geld uit
                                    </TableCell>

                                    <TableCell>
                                        <Badge
                                            variant={Number(tournament.money_in_out) === 1 ? "default" : "outline"}
                                            className={Number(tournament.money_in_out) === 1 ? "bg-green-100 text-green-700 border border-green-700 dark:bg-green-950 dark:text-green-100" : ""}
                                        >
                                            {Number(tournament.money_in_out) === 1 ? "Ja" : "Nee"}
                                        </Badge>
                                    </TableCell>
                                </TableRow>


                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                <Card className='w-full'>
                    <CardHeader>
                        <CardTitle>Locatie</CardTitle>
                    </CardHeader>

                    <CardContent>
                        <div className="rounded-md overflow-hidden">
                            <iframe
                                width="100%"
                                height="300"
                                style={{ border: 0 }}
                                loading="lazy"
                                allowFullScreen
                                referrerPolicy="no-referrer-when-downgrade"
                                src={`https://www.google.com/maps?q=${encodeURIComponent(
                                    `${tournament.address.street} ${tournament.address.house_number} ${tournament.address.postal_code} ${tournament.address.city}`
                                )}&output=embed`}
                            ></iframe>
                        </div>
                    </CardContent>
                </Card>
            </div>
            {/* Deelnemers overzicht */}
            <Card className='w-full'>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Deelnemers
                            <Badge className={spotsLeft > 0 ? 'bg-green-100 border border-green-700 text-green-700 dark:bg-green-950 dark:text-green-100' : 'bg-red-100 border border-red-700 text-red-700'}>
                                {spotsLeft > 0 ? `${spotsLeft} ${spotsLeft === 1 ? 'plaats' : 'plaatsen'} beschikbaar` : 'Volzet'}
                            </Badge>
                        </CardTitle>
                        <Badge variant={spotsLeft > 0 ? "default" : "secondary"}>
                            {participants.length} / {tournament.max_players}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {participants.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">
                            Nog geen deelnemers ingeschreven
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto">
                            {participants.map((participant: any, index: number) => (
                                <div
                                    key={participant.id}
                                    className="flex justify-between items-center p-3 rounded-lg border"
                                >
                                    <div className="flex flex-row justify-between items-center w-full">
                                        <p className="font-medium">{participant.name}</p>
                                        {participant.user_id && (
                                            <Badge variant="outline" className="text-xs w-fit">
                                                DartsZone
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}