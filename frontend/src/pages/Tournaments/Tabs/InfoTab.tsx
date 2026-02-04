import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar, Clock, Users, Trophy } from "lucide-react"

export default function InfoTab({ tournament }: { tournament: any }) {
  return (
    <div className="space-y-6 mt-6">

      {/* INFO + DEELNEMERS */}
      <div className="flex flex-col md:flex-row gap-4">
        
        {/* INFO CARD */}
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
              Format: Knockout{tournament.has_group_stage ? " + Groepsfase" : ""}
            </div>
          </CardContent>
        </Card>

        {/* DEELNEMERS CARD */}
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
                <span>{p.user?.name || p.name || "Onbekende speler"}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* ADRES */}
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
  )
}