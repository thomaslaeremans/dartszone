import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Edit, Save, X, Info, Settings, MapPin, ClipboardList } from "lucide-react";
import { useState } from "react";
import { tournamentAPI } from "@/services/tournamentService";
import { useToast } from "@/hooks/use-toast";

interface TournamentInfoProps {
  tournament: any;
  isOwner?: boolean;
}

interface ValidationErrors {
  [key: string]: string;
}

function SectionHeader({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4 bg-muted/60 border-b border-border">
      <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-white" />
      </div>
      <span className="font-bold text-base">{title}</span>
    </div>
  );
}

function FieldRow({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div className="flex items-start gap-4 px-5 py-3 even:bg-muted/30">
      <span className="text-sm text-muted-foreground w-40 shrink-0 pt-1">{label}</span>
      <div className="flex-1 min-w-0">
        {children}
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    </div>
  );
}

function DisplayValue({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium">{children || <span className="text-muted-foreground">—</span>}</span>;
}

export default function TournamentInfo({ tournament, isOwner = false }: TournamentInfoProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(tournament);
  const [errors, setErrors] = useState<ValidationErrors>({});

  const formatDateForInput = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      const parts = dateString.replace(/\//g, "-").split("-");
      if (parts.length === 3) {
        const [y, m, d] = parts;
        return `${y.padStart(4, "0")}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
      }
      return "";
    }
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  };

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};
    if (!formData.name?.trim()) newErrors.name = "Naam is verplicht";
    if (!formData.tournament_type) newErrors.tournament_type = "Toernooitype is verplicht";
    if (!formData.gender) newErrors.gender = "Geslacht is verplicht";
    if (!formData.start_date) newErrors.start_date = "Startdatum is verplicht";
    if (!formData.start_time) newErrors.start_time = "Startuur is verplicht";
    if (formData.max_players < 2) newErrors.max_players = "Minimum 2 spelers vereist";
    if (formData.max_players > 128) newErrors.max_players = "Maximum 128 spelers toegestaan";
    if (formData.allow_online_registration) {
      if (!formData.registration_deadline_date) newErrors.registration_deadline_date = "Deadline datum is verplicht";
      if (!formData.registration_deadline_time) newErrors.registration_deadline_time = "Deadline uur is verplicht";
    }
    if (!formData.address?.street?.trim()) newErrors.street = "Straat is verplicht";
    if (!formData.address?.house_number?.trim()) newErrors.house_number = "Huisnummer is verplicht";
    if (!formData.address?.postal_code?.trim()) newErrors.postal_code = "Postcode is verplicht";
    else if (!/^\d{4}$/.test(formData.address.postal_code)) newErrors.postal_code = "Postcode moet 4 cijfers zijn";
    if (!formData.address?.city?.trim()) newErrors.city = "Gemeente is verplicht";
    if (!formData.address?.country?.trim()) newErrors.country = "Land is verplicht";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast({ title: "Validatiefout", description: "Controleer de verplichte velden", variant: "destructive" });
      return;
    }
    try {
      await tournamentAPI.update(tournament.id, formData);
      toast({ title: "Gegevens opgeslagen!", description: "De toernooi instellingen zijn bijgewerkt." });
      setIsEditing(false);
      setErrors({});
    } catch (error: any) {
      toast({ title: "Fout bij opslaan", description: error.response?.data?.message || "Er is iets misgegaan", variant: "destructive" });
    }
  };

  const handleCancel = () => { setFormData(tournament); setIsEditing(false); setErrors({}); };

  const updateField = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => { const e = { ...prev }; delete e[field]; return e; });
  };

  return (
    <div className="space-y-6 pt-4">

      {/* Header with edit buttons */}
      {isOwner && (
        <div className="flex justify-end gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={handleCancel}>
                <X className="mr-2 h-4 w-4" /> Annuleren
              </Button>
              <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white" onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" /> Opslaan
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              <Edit className="mr-2 h-4 w-4" /> Bewerken
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Basis informatie */}
        <div className="rounded-xl border border-border overflow-hidden">
          <SectionHeader icon={Info} title="Basis informatie" />
          <div className="py-2">
            <FieldRow label="Naam" error={errors.name}>
              {isEditing
                ? <Input value={formData.name} onChange={(e) => updateField("name", e.target.value)} className={errors.name ? "border-red-500" : ""} />
                : <DisplayValue>{formData.name}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Beschrijving">
              {isEditing
                ? <Textarea value={formData.description || ""} onChange={(e) => updateField("description", e.target.value)} rows={3} />
                : <DisplayValue>{formData.description}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Toernooitype" error={errors.tournament_type}>
              {isEditing
                ? <Select value={formData.tournament_type} onValueChange={(v) => updateField("tournament_type", v)}>
                    <SelectTrigger className={errors.tournament_type ? "border-red-500" : ""}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="enkel">Enkel</SelectItem>
                      <SelectItem value="dubbel">Dubbel</SelectItem>
                    </SelectContent>
                  </Select>
                : <DisplayValue><span className="capitalize">{formData.tournament_type}</span></DisplayValue>}
            </FieldRow>
            <FieldRow label="Geslacht" error={errors.gender}>
              {isEditing
                ? <Select value={formData.gender} onValueChange={(v) => updateField("gender", v)}>
                    <SelectTrigger className={errors.gender ? "border-red-500" : ""}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="heren">Heren</SelectItem>
                      <SelectItem value="dames">Dames</SelectItem>
                      <SelectItem value="gemengd">Gemengd</SelectItem>
                      <SelectItem value="aspiranten">Aspiranten</SelectItem>
                      <SelectItem value="junioren">Junioren</SelectItem>
                      <SelectItem value="g-darts">G-darts</SelectItem>
                      <SelectItem value="ander">Ander</SelectItem>
                    </SelectContent>
                  </Select>
                : <DisplayValue><span className="capitalize">{formData.gender}</span></DisplayValue>}
            </FieldRow>
            <FieldRow label="Startdatum" error={errors.start_date}>
              {isEditing
                ? <Input type="date" value={formatDateForInput(formData.start_date)} onChange={(e) => updateField("start_date", e.target.value)} className={errors.start_date ? "border-red-500" : ""} />
                : <DisplayValue>{formatDate(formData.start_date)}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Startuur" error={errors.start_time}>
              {isEditing
                ? <Input type="time" value={formData.start_time} onChange={(e) => updateField("start_time", e.target.value)} className={errors.start_time ? "border-red-500" : ""} />
                : <DisplayValue>{formData.start_time}</DisplayValue>}
            </FieldRow>
          </div>
        </div>

        {/* Toernooi instellingen */}
        <div className="rounded-xl border border-border overflow-hidden">
          <SectionHeader icon={Settings} title="Toernooi instellingen" />
          <div className="py-2">
            <FieldRow label="Max. spelers" error={errors.max_players}>
              {isEditing
                ? <Input type="number" min="2" max="128" value={formData.max_players} onChange={(e) => updateField("max_players", Number(e.target.value))} className={errors.max_players ? "border-red-500" : ""} />
                : <DisplayValue>{formData.max_players}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Groepsfase">
              <div className="flex items-center gap-3">
                <Switch checked={formData.has_group_stage} disabled={!isEditing} onCheckedChange={(v) => updateField("has_group_stage", v)} />
                <span className="text-xs text-muted-foreground">{formData.has_group_stage ? "Ingeschakeld" : "Uitgeschakeld"}</span>
              </div>
            </FieldRow>
            <FieldRow label="Consolation KO">
              <div className="flex items-center gap-3">
                <Switch checked={formData.has_consolation_knockout} disabled={!isEditing} onCheckedChange={(v) => updateField("has_consolation_knockout", v)} />
                <span className="text-xs text-muted-foreground">{formData.has_consolation_knockout ? "Ingeschakeld" : "Uitgeschakeld"}</span>
              </div>
            </FieldRow>
            <FieldRow label="Tablet scoren">
              <div className="flex items-center gap-3">
                <Switch checked={formData.tablet_scoring} disabled={!isEditing} onCheckedChange={(v) => updateField("tablet_scoring", v)} />
                <span className="text-xs text-muted-foreground">{formData.tablet_scoring ? "Ingeschakeld" : "Uitgeschakeld"}</span>
              </div>
            </FieldRow>
            <FieldRow label="Geld in/uit">
              <div className="flex items-center gap-3">
                <Switch checked={formData.money_in_out} disabled={!isEditing} onCheckedChange={(v) => updateField("money_in_out", v)} />
                <span className="text-xs text-muted-foreground">{formData.money_in_out ? "Ingeschakeld" : "Uitgeschakeld"}</span>
              </div>
            </FieldRow>
          </div>
        </div>

        {/* Registratie */}
        <div className="rounded-xl border border-border overflow-hidden">
          <SectionHeader icon={ClipboardList} title="Registratie & opties" />
          <div className="py-2">
            <FieldRow label="Online registratie">
              <div className="flex items-center gap-3">
                <Switch checked={formData.allow_online_registration} disabled={!isEditing} onCheckedChange={(v) => updateField("allow_online_registration", v)} />
                <span className="text-xs text-muted-foreground">{formData.allow_online_registration ? "Toegestaan" : "Uitgeschakeld"}</span>
              </div>
            </FieldRow>
            {formData.allow_online_registration && (
              <>
                <FieldRow label="Deadline datum" error={errors.registration_deadline_date}>
                  {isEditing
                    ? <Input type="date" value={formatDateForInput(formData.registration_deadline_date)} onChange={(e) => updateField("registration_deadline_date", e.target.value)} className={errors.registration_deadline_date ? "border-red-500" : ""} />
                    : <DisplayValue>{formatDate(formData.registration_deadline_date)}</DisplayValue>}
                </FieldRow>
                <FieldRow label="Deadline uur" error={errors.registration_deadline_time}>
                  {isEditing
                    ? <Input type="time" value={formData.registration_deadline_time} onChange={(e) => updateField("registration_deadline_time", e.target.value)} className={errors.registration_deadline_time ? "border-red-500" : ""} />
                    : <DisplayValue>{formData.registration_deadline_time || "—"}</DisplayValue>}
                </FieldRow>
              </>
            )}
            <FieldRow label="Inschrijvingsprijs">
              {isEditing
                ? <Input type="number" min="0" step="0.01" value={formData.registration_fee ?? ""} onChange={(e) => updateField("registration_fee", e.target.value ? Number(e.target.value) : null)} placeholder="0.00" />
                : <DisplayValue>
                    {formData.registration_fee !== null && formData.registration_fee !== undefined
                      ? formData.registration_fee === 0 ? "Gratis" : `€${formData.registration_fee}`
                      : "Niet ingesteld"}
                  </DisplayValue>}
            </FieldRow>
          </div>
        </div>

        {/* Locatie */}
        <div className="rounded-xl border border-border overflow-hidden">
          <SectionHeader icon={MapPin} title="Locatie" />
          <div className="py-2">
            <FieldRow label="Straat" error={errors.street}>
              {isEditing
                ? <Input value={formData.address.street} onChange={(e) => updateField("address", { ...formData.address, street: e.target.value })} className={errors.street ? "border-red-500" : ""} />
                : <DisplayValue>{formData.address.street}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Huisnummer" error={errors.house_number}>
              {isEditing
                ? <Input value={formData.address.house_number} onChange={(e) => updateField("address", { ...formData.address, house_number: e.target.value })} className={errors.house_number ? "border-red-500" : ""} />
                : <DisplayValue>{formData.address.house_number}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Busnummer">
              {isEditing
                ? <Input value={formData.address.bus_number || ""} onChange={(e) => updateField("address", { ...formData.address, bus_number: e.target.value })} />
                : <DisplayValue>{formData.address.bus_number || "—"}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Postcode" error={errors.postal_code}>
              {isEditing
                ? <Input value={formData.address.postal_code} onChange={(e) => updateField("address", { ...formData.address, postal_code: e.target.value })} className={errors.postal_code ? "border-red-500" : ""} />
                : <DisplayValue>{formData.address.postal_code}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Gemeente" error={errors.city}>
              {isEditing
                ? <Input value={formData.address.city} onChange={(e) => updateField("address", { ...formData.address, city: e.target.value })} className={errors.city ? "border-red-500" : ""} />
                : <DisplayValue>{formData.address.city}</DisplayValue>}
            </FieldRow>
            <FieldRow label="Land" error={errors.country}>
              {isEditing
                ? <Input value={formData.address.country} onChange={(e) => updateField("address", { ...formData.address, country: e.target.value })} className={errors.country ? "border-red-500" : ""} />
                : <DisplayValue>{formData.address.country}</DisplayValue>}
            </FieldRow>
          </div>
        </div>

      </div>
    </div>
  );
}