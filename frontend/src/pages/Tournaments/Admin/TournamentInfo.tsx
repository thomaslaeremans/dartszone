import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Edit, Save, X } from "lucide-react";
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

    const validateForm = (): boolean => {
        const newErrors: ValidationErrors = {};

        if (!formData.name?.trim()) {
            newErrors.name = "Naam is verplicht";
        }

        if (!formData.tournament_type) {
            newErrors.tournament_type = "Toernooitype is verplicht";
        }

        if (!formData.gender) {
            newErrors.gender = "Geslacht is verplicht";
        }

        if (!formData.start_date) {
            newErrors.start_date = "Startdatum is verplicht";
        }

        if (!formData.start_time) {
            newErrors.start_time = "Startuur is verplicht";
        }

        if (formData.max_players < 2) {
            newErrors.max_players = "Minimum 2 spelers vereist";
        }

        if (formData.max_players > 128) {
            newErrors.max_players = "Maximum 128 spelers toegestaan";
        }

        if (formData.allow_online_registration) {
            if (!formData.registration_deadline_date) {
                newErrors.registration_deadline_date = "Deadline datum is verplicht bij online registratie";
            }

            if (!formData.registration_deadline_time) {
                newErrors.registration_deadline_time = "Deadline uur is verplicht bij online registratie";
            }
        }

        if (!formData.address?.street?.trim()) {
            newErrors.street = "Straat is verplicht";
        }

        if (!formData.address?.house_number?.trim()) {
            newErrors.house_number = "Huisnummer is verplicht";
        }

        if (!formData.address?.postal_code?.trim()) {
            newErrors.postal_code = "Postcode is verplicht";
        } else if (!/^\d{4}$/.test(formData.address.postal_code)) {
            newErrors.postal_code = "Postcode moet 4 cijfers zijn";
        }

        if (!formData.address?.city?.trim()) {
            newErrors.city = "Gemeente is verplicht";
        }

        if (!formData.address?.country?.trim()) {
            newErrors.country = "Land is verplicht";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validateForm()) {
            toast({
                title: "Validatiefout",
                description: "Controleer de verplichte velden",
                variant: "destructive",
            });
            return;
        }

        try {
            await tournamentAPI.update(tournament.id, formData);

            toast({
                title: "Gegevens opgeslagen!",
                description: "De toernooi instellingen zijn bijgewerkt.",
            });

            setIsEditing(false);
            setErrors({});
        } catch (error: any) {
            toast({
                title: "Fout bij opslaan",
                description: error.response?.data?.message || "Er is iets misgegaan",
                variant: "destructive",
            });
        }
    };

    const handleCancel = () => {
        setFormData(tournament);
        setIsEditing(false);
        setErrors({});
    };

    const updateField = (field: string, value: any) => {
        setFormData((prev: any) => ({ ...prev, [field]: value }));
        // Clear error for this field
        if (errors[field]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    return (
        <div className="space-y-6 pt-4">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold">Instellingen</h2>
                {isOwner && (
                    <div className="flex gap-2">
                        {isEditing ? (
                            <>
                                <Button variant="outline" onClick={handleCancel}>
                                    <X className="mr-2 h-4 w-4" />
                                    Annuleren
                                </Button>
                                <Button onClick={handleSave}>
                                    <Save className="mr-2 h-4 w-4" />
                                    Opslaan
                                </Button>
                            </>
                        ) : (
                            <Button variant="outline" onClick={() => setIsEditing(true)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Bewerken
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {/* Row 1: Basis informatie + Toernooi instellingen */}
            <div className="flex flex-col md:flex-row gap-6">
                {/* STEP 1 STYLE: Basis informatie */}
                <Card className="flex-1">
                    <CardHeader>
                        <CardTitle>Basis informatie</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Naam *</Label>
                            {isEditing ? (
                                <>
                                    <Input
                                        value={formData.name}
                                        onChange={(e) => updateField("name", e.target.value)}
                                        className={`mt-1 ${errors.name ? 'border-red-500' : ''}`}
                                    />
                                    {errors.name && (
                                        <p className="text-sm text-red-500 mt-1">{errors.name}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm mt-1">{formData.name}</p>
                            )}
                        </div>

                        <div>
                            <Label>Beschrijving</Label>
                            {isEditing ? (
                                <Textarea
                                    value={formData.description || ""}
                                    onChange={(e) => updateField("description", e.target.value)}
                                    className="mt-1"
                                    rows={3}
                                />
                            ) : (
                                formData.description && (
                                    <p className="text-sm mt-1 text-muted-foreground">{formData.description}</p>
                                )
                            )}
                        </div>

                        <div>
                            <Label>Toernooitype *</Label>
                            {isEditing ? (
                                <>
                                    <Select
                                        value={formData.tournament_type}
                                        onValueChange={(value) => updateField("tournament_type", value)}
                                    >
                                        <SelectTrigger className={`mt-1 ${errors.tournament_type ? 'border-red-500' : ''}`}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="enkel">Enkel</SelectItem>
                                            <SelectItem value="dubbel">Dubbel</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.tournament_type && (
                                        <p className="text-sm text-red-500 mt-1">{errors.tournament_type}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm mt-1 capitalize">{formData.tournament_type}</p>
                            )}
                        </div>

                        <div>
                            <Label>Geslacht *</Label>
                            {isEditing ? (
                                <>
                                    <Select
                                        value={formData.gender}
                                        onValueChange={(value) => updateField("gender", value)}
                                    >
                                        <SelectTrigger className={`mt-1 ${errors.gender ? 'border-red-500' : ''}`}>
                                            <SelectValue />
                                        </SelectTrigger>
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
                                    {errors.gender && (
                                        <p className="text-sm text-red-500 mt-1">{errors.gender}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm mt-1 capitalize">{formData.gender}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Startdatum *</Label>
                                {isEditing ? (
                                    <>
                                        <Input
                                            type="date"
                                            value={formatDateForInput(formData.start_date)}
                                            onChange={(e) => updateField("start_date", e.target.value)}
                                            className={`mt-1 ${errors.start_date ? 'border-red-500' : ''}`}
                                        />
                                        {errors.start_date && (
                                            <p className="text-sm text-red-500 mt-1">{errors.start_date}</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm mt-1">
                                        {new Date(formData.start_date).toLocaleDateString("nl-NL", {
                                            day: "numeric",
                                            month: "long",
                                            year: "numeric",
                                        })}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Startuur *</Label>
                                {isEditing ? (
                                    <>
                                        <Input
                                            type="time"
                                            value={formData.start_time}
                                            onChange={(e) => updateField("start_time", e.target.value)}
                                            className={`mt-1 ${errors.start_time ? 'border-red-500' : ''}`}
                                        />
                                        {errors.start_time && (
                                            <p className="text-sm text-red-500 mt-1">{errors.start_time}</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm mt-1">{formData.start_time}</p>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* STEP 2 STYLE: Toernooi instellingen */}
                <Card className="flex-1">
                    <CardHeader>
                        <CardTitle>Toernooi instellingen</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Maximum aantal spelers *</Label>
                            {isEditing ? (
                                <>
                                    <Input
                                        type="number"
                                        min="2"
                                        max="128"
                                        value={formData.max_players}
                                        onChange={(e) => updateField("max_players", Number(e.target.value))}
                                        className={`mt-1 ${errors.max_players ? 'border-red-500' : ''}`}
                                    />
                                    {errors.max_players && (
                                        <p className="text-sm text-red-500 mt-1">{errors.max_players}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm mt-1">{formData.max_players}</p>
                            )}
                        </div>

                        <Separator />

                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <Switch
                                    checked={formData.has_group_stage}
                                    onCheckedChange={(checked) => updateField("has_group_stage", checked)}
                                />
                            ) : (
                                <div className={`w-10 h-6 rounded-full ${formData.has_group_stage ? 'bg-primary' : 'bg-gray-300'} relative transition-colors`}>
                                    <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${formData.has_group_stage ? 'translate-x-5' : 'translate-x-1'}`} />
                                </div>
                            )}
                            <Label>Met groepsfase</Label>
                        </div>
                        <p className="text-xs text-muted-foreground pl-12">
                            Wanneer deze optie is ingeschakeld, start het toernooi met een groepsfase.
                        </p>

                        <Separator />

                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <Switch
                                    checked={formData.has_consolation_knockout}
                                    onCheckedChange={(checked) => updateField("has_consolation_knockout", checked)}
                                />
                            ) : (
                                <div className={`w-10 h-6 rounded-full ${formData.has_consolation_knockout ? 'bg-primary' : 'bg-gray-300'} relative transition-colors`}>
                                    <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${formData.has_consolation_knockout ? 'translate-x-5' : 'translate-x-1'}`} />
                                </div>
                            )}
                            <Label>Consolation knockout</Label>
                        </div>
                        <p className="text-xs text-muted-foreground pl-12">
                            Verliezers van de eerste ronde krijgen een extra kans.
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Row 2: Registratie & opties + Locatie */}
            <div className="flex flex-col md:flex-row gap-6">
                {/* STEP 3 STYLE: Registratie & opties */}
                <Card className="flex-1">
                    <CardHeader>
                        <CardTitle>Registratie & opties</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <Switch
                                    checked={formData.allow_online_registration}
                                    onCheckedChange={(checked) => updateField("allow_online_registration", checked)}
                                />
                            ) : (
                                <div className={`w-10 h-6 rounded-full ${formData.allow_online_registration ? 'bg-primary' : 'bg-gray-300'} relative transition-colors`}>
                                    <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${formData.allow_online_registration ? 'translate-x-5' : 'translate-x-1'}`} />
                                </div>
                            )}
                            <Label>Online registratie toestaan</Label>
                        </div>

                        <Separator />

                        {formData.allow_online_registration && (
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label>Deadline (datum) *</Label>
                                    {isEditing ? (
                                        <>
                                            <Input
                                                type="date"
                                                value={formatDateForInput(formData.registration_deadline_date)}
                                                onChange={(e) => updateField("registration_deadline_date", e.target.value)}
                                                className={`mt-1 ${errors.registration_deadline_date ? 'border-red-500' : ''}`}
                                            />
                                            {errors.registration_deadline_date && (
                                                <p className="text-sm text-red-500 mt-1">{errors.registration_deadline_date}</p>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-sm mt-1">
                                            {new Date(formData.registration_deadline_date).toLocaleDateString("nl-NL", {
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric",
                                            })}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <Label>Deadline (uur) *</Label>
                                    {isEditing ? (
                                        <>
                                            <Input
                                                type="time"
                                                value={formData.registration_deadline_time}
                                                onChange={(e) => updateField("registration_deadline_time", e.target.value)}
                                                className={`mt-1 ${errors.registration_deadline_time ? 'border-red-500' : ''}`}
                                            />
                                            {errors.registration_deadline_time && (
                                                <p className="text-sm text-red-500 mt-1">{errors.registration_deadline_time}</p>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-sm mt-1">{formData.registration_deadline_time || "-"}</p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div>
                            <Label>Inschrijvingsprijs (€)</Label>
                            {isEditing ? (
                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.registration_fee ?? ""}
                                    onChange={(e) => updateField("registration_fee", e.target.value ? Number(e.target.value) : null)}
                                    className="mt-1"
                                    placeholder="0.00"
                                />
                            ) : (
                                <p className="text-sm mt-1">
                                    {formData.registration_fee !== null && formData.registration_fee !== undefined
                                        ? formData.registration_fee === 0
                                            ? "Gratis"
                                            : `€${formData.registration_fee}`
                                        : "Niet ingesteld"}
                                </p>
                            )}
                        </div>

                        <Separator />

                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <Switch
                                    checked={formData.tablet_scoring}
                                    onCheckedChange={(checked) => updateField("tablet_scoring", checked)}
                                />
                            ) : (
                                <div className={`w-10 h-6 rounded-full ${formData.tablet_scoring ? 'bg-primary' : 'bg-gray-300'} relative transition-colors`}>
                                    <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${formData.tablet_scoring ? 'translate-x-5' : 'translate-x-1'}`} />
                                </div>
                            )}
                            <Label>Tablet scoren</Label>
                        </div>

                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <Switch
                                    checked={formData.money_in_out}
                                    onCheckedChange={(checked) => updateField("money_in_out", checked)}
                                />
                            ) : (
                                <div className={`w-10 h-6 rounded-full ${formData.money_in_out ? 'bg-primary' : 'bg-gray-300'} relative transition-colors`}>
                                    <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${formData.money_in_out ? 'translate-x-5' : 'translate-x-1'}`} />
                                </div>
                            )}
                            <Label>Geld in / geld uit</Label>
                        </div>
                    </CardContent>
                </Card>

                {/* STEP 4 STYLE: Locatie */}
                <Card className="flex-1">
                    <CardHeader>
                        <CardTitle>Locatie</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Straat *</Label>
                            {isEditing ? (
                                <>
                                    <Input
                                        value={formData.address.street}
                                        onChange={(e) => updateField("address", { ...formData.address, street: e.target.value })}
                                        className={`mt-1 ${errors.street ? 'border-red-500' : ''}`}
                                    />
                                    {errors.street && (
                                        <p className="text-sm text-red-500 mt-1">{errors.street}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm mt-1">{formData.address.street}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Huisnummer *</Label>
                                {isEditing ? (
                                    <>
                                        <Input
                                            value={formData.address.house_number}
                                            onChange={(e) => updateField("address", { ...formData.address, house_number: e.target.value })}
                                            className={`mt-1 ${errors.house_number ? 'border-red-500' : ''}`}
                                        />
                                        {errors.house_number && (
                                            <p className="text-sm text-red-500 mt-1">{errors.house_number}</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm mt-1">{formData.address.house_number}</p>
                                )}
                            </div>
                            <div>
                                <Label>Busnummer</Label>
                                {isEditing ? (
                                    <Input
                                        value={formData.address.bus_number || ""}
                                        onChange={(e) => updateField("address", { ...formData.address, bus_number: e.target.value })}
                                        className="mt-1"
                                    />
                                ) : (
                                    <p className="text-sm mt-1">{formData.address.bus_number || "-"}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Postcode *</Label>
                                {isEditing ? (
                                    <>
                                        <Input
                                            value={formData.address.postal_code}
                                            onChange={(e) => updateField("address", { ...formData.address, postal_code: e.target.value })}
                                            className={`mt-1 ${errors.postal_code ? 'border-red-500' : ''}`}
                                        />
                                        {errors.postal_code && (
                                            <p className="text-sm text-red-500 mt-1">{errors.postal_code}</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm mt-1">{formData.address.postal_code}</p>
                                )}
                            </div>
                            <div>
                                <Label>Gemeente *</Label>
                                {isEditing ? (
                                    <>
                                        <Input
                                            value={formData.address.city}
                                            onChange={(e) => updateField("address", { ...formData.address, city: e.target.value })}
                                            className={`mt-1 ${errors.city ? 'border-red-500' : ''}`}
                                        />
                                        {errors.city && (
                                            <p className="text-sm text-red-500 mt-1">{errors.city}</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm mt-1">{formData.address.city}</p>
                                )}
                            </div>
                        </div>

                        <div>
                            <Label>Land *</Label>
                            {isEditing ? (
                                <>
                                    <Input
                                        value={formData.address.country}
                                        onChange={(e) => updateField("address", { ...formData.address, country: e.target.value })}
                                        className={`mt-1 ${errors.country ? 'border-red-500' : ''}`}
                                    />
                                    {errors.country && (
                                        <p className="text-sm text-red-500 mt-1">{errors.country}</p>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm mt-1">{formData.address.country}</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}