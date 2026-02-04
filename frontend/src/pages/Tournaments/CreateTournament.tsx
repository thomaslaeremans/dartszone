import { useState } from "react"
import { Card, CardHeader, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import api from "@/services/api"

export default function CreateTournament() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    name: "",
    description: "",
    max_participants: "16",
    has_group_stage: false,
    registration_opens_at: "",
    registration_closes_at: "",
    starts_at: "",

    // address
    street: "",
    house_number: "",
    bus_number: "",
    postal_code: "",
    city: "",
    country: "Belgium",
  })

  const update = (key: string, value: any) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await api.post('/tournaments', {
        name: form.name,
        description: form.description,
        max_participants: parseInt(form.max_participants),
        has_group_stage: form.has_group_stage,
        registration_opens_at: form.registration_opens_at || null,
        registration_closes_at: form.registration_closes_at || null,
        starts_at: form.starts_at || null,
        
        // Address
        street: form.street,
        house_number: form.house_number,
        bus_number: form.bus_number || null,
        postal_code: form.postal_code,
        city: form.city,
        country: form.country,
      })

      toast({
        title: "Toernooi aangemaakt!",
        description: `${form.name} is succesvol aangemaakt.`,
      })

      navigate('/tournaments')
    } catch (error: any) {
      console.error('Error creating tournament:', error)
      toast({
        title: "Fout bij aanmaken",
        description: error.response?.data?.message || "Toernooi kon niet worden aangemaakt.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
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

      <div>
        <h1 className="text-3xl font-bold">Toernooi aanmaken</h1>
        <p className="text-muted-foreground">
          Vul het formulier hieronder in om een nieuw toernooi aan te maken
        </p>
      </div>

      <Card className="max-w-full mx-auto">
        <CardHeader />

        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">

            {/* Naam */}
            <div className="space-y-2">
              <Label htmlFor="name">Naam *</Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Bijv. Zomer Toernooi 2026"
              />
            </div>

            {/* Beschrijving */}
            <div className="space-y-2">
              <Label htmlFor="description">Beschrijving</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Optionele beschrijving..."
                rows={4}
              />
            </div>

            <Separator />

            {/* Max deelnemers */}
            <div className="space-y-2">
              <Label htmlFor="max_participants">Max deelnemers *</Label>
              <Input
                id="max_participants"
                type="number"
                required
                min="4"
                max="128"
                value={form.max_participants}
                onChange={(e) => update("max_participants", e.target.value)}
              />
            </div>

            {/* Groepsfase */}
            <div className="flex items-center gap-2">
              <Checkbox
                id="has_group_stage"
                checked={form.has_group_stage}
                onCheckedChange={(checked) => update("has_group_stage", checked)}
              />
              <Label htmlFor="has_group_stage" className="cursor-pointer">
                Groepsfase inschakelen
              </Label>
            </div>

            {/* Datums */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="registration_opens_at">Inschrijvingen open</Label>
                <Input
                  id="registration_opens_at"
                  type="datetime-local"
                  value={form.registration_opens_at}
                  onChange={(e) => update("registration_opens_at", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="registration_closes_at">Inschrijvingen sluiten</Label>
                <Input
                  id="registration_closes_at"
                  type="datetime-local"
                  value={form.registration_closes_at}
                  onChange={(e) => update("registration_closes_at", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="starts_at">Startdatum</Label>
                <Input
                  id="starts_at"
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={(e) => update("starts_at", e.target.value)}
                />
              </div>
            </div>

            <Separator />

            {/* Adres */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Adres</h3>

              <div className="flex flex-col md:flex-row gap-4">
                <div className="w-full space-y-2">
                  <Label htmlFor="street">Straat *</Label>
                  <Input
                    id="street"
                    required
                    value={form.street}
                    onChange={(e) => update("street", e.target.value)}
                    placeholder="Straatnaam"
                  />
                </div>

                <div className="w-full md:w-1/2 space-y-2">
                  <Label htmlFor="house_number">Huisnummer *</Label>
                  <Input
                    id="house_number"
                    required
                    value={form.house_number}
                    onChange={(e) => update("house_number", e.target.value)}
                    placeholder="123"
                  />
                </div>

                <div className="w-full md:w-1/2 space-y-2">
                  <Label htmlFor="bus_number">Busnummer</Label>
                  <Input
                    id="bus_number"
                    value={form.bus_number}
                    onChange={(e) => update("bus_number", e.target.value)}
                    placeholder="A"
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4">
                <div className="w-full space-y-2">
                  <Label htmlFor="postal_code">Postcode *</Label>
                  <Input
                    id="postal_code"
                    required
                    value={form.postal_code}
                    onChange={(e) => update("postal_code", e.target.value)}
                    placeholder="1000"
                  />
                </div>

                <div className="w-full space-y-2">
                  <Label htmlFor="city">Stad *</Label>
                  <Input
                    id="city"
                    required
                    value={form.city}
                    onChange={(e) => update("city", e.target.value)}
                    placeholder="Brussel"
                  />
                </div>
              </div>

              <div className="w-full md:w-1/2 space-y-2">
                <Label htmlFor="country">Land *</Label>
                <Input
                  id="country"
                  required
                  value={form.country}
                  onChange={(e) => update("country", e.target.value)}
                  placeholder="Belgium"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Aanmaken..." : "Toernooi aanmaken"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}