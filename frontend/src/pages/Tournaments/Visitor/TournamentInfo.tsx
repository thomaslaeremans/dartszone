import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Users, Trophy, Euro, TabletSmartphone, Coins, PersonStanding } from 'lucide-react';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

interface TournamentInfoProps {
    tournament: any;
}

export default function TournamentInfo({ tournament }: TournamentInfoProps) {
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
                                        {new Date(tournament.start_date).toLocaleDateString("nl-NL", {
                                            day: "numeric",
                                            month: "long",
                                            year: "numeric",
                                        })}{" "}
                                        om {tournament.start_time.slice(11, 16)}{'u'}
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
                                            className={Number(tournament.tablet_scoring) === 1 ? "bg-green-100 text-green-500 border border-green-500" : ""}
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
                                            className={Number(tournament.money_in_out) === 1 ? "bg-green-100 text-green-500 border border-green-500" : ""}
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
        </div>
    );
}