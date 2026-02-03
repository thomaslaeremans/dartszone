import { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Separator } from "@/components/ui/separator"

export default function CreateTournament() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    description: "",
    game_type: "501",
    format: "double_elimination",
    max_participants: "",
    legs_per_match: "",
    registration_opens_at: "",
    registration_closes_at: "",
    starts_at: "",
  })

  const update = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const onSubmit = (e) => {
    e.preventDefault()
    console.log("FORM VALUES:", form)
    // hier doe je je POST request naar Laravel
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
          <h1 className="text-3xl font-bold">Toernooi aanmaken</h1>
          <p className="text-muted-foreground">
            Maak een nieuw toernooi aan door het formulier hieronder in te vullen
          </p>
        </div>
      </div>
      <Card className="max-w-full mx-auto">
        <CardHeader>
        </CardHeader>

        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">

            <div>
              <label>Naam</label>
              <Input
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </div>

            <div>
              <label>Beschrijving</label>
              <Textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </div>
            <Separator />
            <div>
              <label>Toernooitype</label>
              <Select
                value={form.type}
                onValueChange={(v) => update("type", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Kies een toernooitype" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="enkel">Enkel</SelectItem>
                  <SelectItem value="koppel">Koppels</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="w-full">
                <label>Start Score</label>
                <Input
                  type="number"
                  value={form.start_score}
                  onChange={(e) => update("start_score", e.target.value)}
                />
              </div>

              <div className="w-full">
                <label>Best of</label>
                <Input
                  type="number"
                  value={form.legs_per_match}
                  onChange={(e) => update("legs_per_match", e.target.value)}
                />
              </div>

              <div className="w-full">
                <label>Max deelnemers</label>
                <Input
                  type="number"
                  value={form.max_participants}
                  onChange={(e) => update("max_participants", e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label>Inschrijvingen open</label>
                <Input
                  type="datetime-local"
                  value={form.registration_opens_at}
                  onChange={(e) => update("registration_opens_at", e.target.value)}
                />
              </div>

              <div>
                <label>Inschrijvingen sluiten</label>
                <Input
                  type="datetime-local"
                  value={form.registration_closes_at}
                  onChange={(e) => update("registration_closes_at", e.target.value)}
                />
              </div>

              <div>
                <label>Startdatum</label>
                <Input
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={(e) => update("starts_at", e.target.value)}
                />
              </div>
            </div>
            <Separator />
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="w-full">
                <label>Straat</label>
                <Input
                  value={form.street}
                  onChange={(e) => update("street", e.target.value)}
                />
              </div>

              <div className="w-full md:w-1/2">
                <label>Huisnummer</label>
                <Input
                  value={form.house_number}
                  onChange={(e) => update("house_number", e.target.value)}
                />
              </div>

              <div className="w-full md:w-1/2">
                <label>Busnummer</label>
                <Input
                  value={form.bus_number}
                  onChange={(e) => update("bus_number", e.target.value)}
                />
              </div>
              </div>
              <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="w-full">
                <label>Postcode</label>
                <Input
                  value={form.postal_code}
                  onChange={(e) => update("postal_code", e.target.value)}
                />
              </div>

              <div className="w-full">
                <label>Stad</label>
                <Input
                  value={form.city}
                  onChange={(e) => update("city", e.target.value)}
                />
              </div>
              </div>

              <div className="w-full md:w-1/2">
                <label>Land</label>
                <Input
                  value={form.country}
                  onChange={(e) => update("country", e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" className="w-full">
              Toernooi aanmaken
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}