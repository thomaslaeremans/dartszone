import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, Check, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { tournamentAPI } from "@/services/tournamentService";
import { useToast } from "@/hooks/use-toast";

interface TournamentData {
  // Step 1
  name: string;
  description: string;
  tournament_type: string;
  gender: string;
  start_date: string;
  start_time: string;
  
  // Step 2
  max_players: number;
  has_group_stage: boolean;
  has_consolation_knockout: boolean;
  
  // Step 3
  allow_online_registration: boolean;
  registration_deadline_date: string;
  registration_deadline_time: string;
  registration_fee: number | null;
  tablet_scoring: boolean;
  money_in_out: boolean;
  
  // Step 4 (address)
  street: string;
  house_number: string;
  bus_number: string;
  postal_code: string;
  city: string;
  country: string;
}

interface ValidationErrors {
  [key: string]: string;
}

export default function CreateTournament() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formData, setFormData] = useState<TournamentData>({
    name: "",
    description: "",
    tournament_type: "",
    gender: "",
    start_date: "",
    start_time: "",
    max_players: 16,
    has_group_stage: false,
    has_consolation_knockout: false,
    allow_online_registration: true,
    registration_deadline_date: "",
    registration_deadline_time: "",
    registration_fee: null,
    tablet_scoring: false,
    money_in_out: false,
    street: "",
    house_number: "",
    bus_number: "",
    postal_code: "",
    city: "",
    country: "België",
  });

  const updateField = (field: keyof TournamentData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validateStep1 = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.name.trim()) {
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
    } else {
      const selectedDate = new Date(formData.start_date);
      selectedDate.setHours(0, 0, 0, 0);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        newErrors.start_date = "Startdatum moet vandaag of in de toekomst liggen";
      }
    }

    if (!formData.start_time) {
      newErrors.start_time = "Startuur is verplicht";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (formData.max_players < 2) {
      newErrors.max_players = "Minimum 2 spelers vereist";
    }

    if (formData.max_players > 128) {
      newErrors.max_players = "Maximum 128 spelers toegestaan";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (formData.allow_online_registration) {
      if (!formData.registration_deadline_date) {
        newErrors.registration_deadline_date = "Deadline datum is verplicht bij online registratie";
      } else {
        const deadline = new Date(formData.registration_deadline_date);
        const startDate = new Date(formData.start_date);
        if (deadline >= startDate) {
          newErrors.registration_deadline_date = "Deadline moet voor de startdatum liggen";
        }
      }

      if (!formData.registration_deadline_time) {
        newErrors.registration_deadline_time = "Deadline uur is verplicht bij online registratie";
      }
    }

    if (formData.registration_fee !== null && formData.registration_fee < 0) {
      newErrors.registration_fee = "Inschrijvingsprijs kan niet negatief zijn";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep4 = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.street.trim()) {
      newErrors.street = "Straat is verplicht";
    }

    if (!formData.house_number.trim()) {
      newErrors.house_number = "Huisnummer is verplicht";
    }

    if (!formData.postal_code.trim()) {
      newErrors.postal_code = "Postcode is verplicht";
    } else if (!/^\d{4}$/.test(formData.postal_code)) {
      newErrors.postal_code = "Postcode moet 4 cijfers zijn";
    }

    if (!formData.city.trim()) {
      newErrors.city = "Gemeente is verplicht";
    }

    if (!formData.country.trim()) {
      newErrors.country = "Land is verplicht";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    let isValid = false;

    switch (currentStep) {
      case 1:
        isValid = validateStep1();
        break;
      case 2:
        isValid = validateStep2();
        break;
      case 3:
        isValid = validateStep3();
        break;
      default:
        isValid = true;
    }

    if (isValid && currentStep < 4) {
      setCurrentStep(currentStep + 1);
      setErrors({});
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleSubmit = async () => {
    if (!validateStep4()) {
      return;
    }

    try {
      await tournamentAPI.create(formData);
      
      toast({
        title: "Toernooi aangemaakt!",
        description: "Je toernooi is succesvol aangemaakt.",
      });
      
      navigate("/tournaments");
    } catch (error: any) {
      setErrors({
        submit: error.response?.data?.message || "Er is een fout opgetreden bij het aanmaken van het toernooi"
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {/* Progress indicator */}
      <div className="flex items-center justify-between mb-8">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center flex-1">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                step === currentStep
                  ? "bg-primary text-white"
                  : step < currentStep
                  ? "bg-green-500 text-white"
                  : "bg-gray-200 text-gray-500"
              }`}
            >
              {step < currentStep ? <Check className="w-5 h-5" /> : step}
            </div>
            {step < 4 && (
              <div
                className={`flex-1 h-1 mx-2 ${
                  step < currentStep ? "bg-green-500" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Global error message */}
      {errors.submit && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errors.submit}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {currentStep === 1 && "Basis informatie"}
            {currentStep === 2 && "Toernooi instellingen"}
            {currentStep === 3 && "Registratie & opties"}
            {currentStep === 4 && "Locatie"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* STEP 1: Basis informatie */}
          {currentStep === 1 && (
            <>
              <div>
                <Label htmlFor="name">Naam *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Naam van het toernooi"
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-red-500 mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <Label htmlFor="description">Beschrijving</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Beschrijving van het toernooi"
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="tournament_type">Toernooitype *</Label>
                <Select
                  value={formData.tournament_type}
                  onValueChange={(value) => updateField("tournament_type", value)}
                >
                  <SelectTrigger className={errors.tournament_type ? "border-red-500" : ""}>
                    <SelectValue placeholder="Selecteer type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="enkel">Enkel</SelectItem>
                    <SelectItem value="dubbel">Dubbel</SelectItem>
                  </SelectContent>
                </Select>
                {errors.tournament_type && (
                  <p className="text-sm text-red-500 mt-1">{errors.tournament_type}</p>
                )}
              </div>

              <div>
                <Label htmlFor="gender">Geslacht *</Label>
                <Select
                  value={formData.gender}
                  onValueChange={(value) => updateField("gender", value)}
                >
                  <SelectTrigger className={errors.gender ? "border-red-500" : ""}>
                    <SelectValue placeholder="Selecteer geslacht" />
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
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="start_date">Startdatum *</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => updateField("start_date", e.target.value)}
                    className={errors.start_date ? "border-red-500" : ""}
                  />
                  {errors.start_date && (
                    <p className="text-sm text-red-500 mt-1">{errors.start_date}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="start_time">Startuur *</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => updateField("start_time", e.target.value)}
                    className={errors.start_time ? "border-red-500" : ""}
                  />
                  {errors.start_time && (
                    <p className="text-sm text-red-500 mt-1">{errors.start_time}</p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* STEP 2: Toernooi instellingen */}
          {currentStep === 2 && (
            <>
              <div>
                <Label htmlFor="max_players">Maximum aantal spelers *</Label>
                <Input
                  id="max_players"
                  type="number"
                  min="2"
                  max="128"
                  value={formData.max_players}
                  onChange={(e) => updateField("max_players", Number(e.target.value))}
                  className={errors.max_players ? "border-red-500" : ""}
                />
                {errors.max_players && (
                  <p className="text-sm text-red-500 mt-1">{errors.max_players}</p>
                )}
              </div>

              <Separator/>

              <div className="flex items-center space-x-2">
                <Switch
                  id="has_group_stage"
                  checked={formData.has_group_stage}
                  onCheckedChange={(checked) =>
                    updateField("has_group_stage", checked)
                  }
                />
                <Label htmlFor="has_group_stage" className="cursor-pointer">
                  Met groepsfase
                </Label>
              </div>
              <p className="text-xs">Wanneer deze optie is ingeschakeld, start het toernooi met een groepsfase. De spelers worden verdeeld in groepen en spelen eerst tegen iedereen binnen hun groep. De beste spelers uit elke groep plaatsen zich vervolgens voor de knockoutfase.</p>
              <Separator/>

              <div className="flex items-center space-x-2">
                <Switch
                  id="has_consolation_knockout"
                  checked={formData.has_consolation_knockout}
                  onCheckedChange={(checked) =>
                    updateField("has_consolation_knockout", checked)
                  }
                />
                <Label htmlFor="has_consolation_knockout" className="cursor-pointer">
                  Consolation knockout
                </Label>
              </div>
              <p className="text-xs">Wanneer deze optie is ingeschakeld, worden alle spelers die niet doorgaan uit de eerste ronde automatisch geplaatst in een aparte consolation‑knockout. Zo krijgen ook de verliezers van de eerste ronde nog een extra kans om verder te spelen in een aparte competitie.</p>
            </>
          )}

          {/* STEP 3: Registratie & opties */}
          {currentStep === 3 && (
            <>
              <div className="flex items-center space-x-2">
                <Switch
                  id="allow_online_registration"
                  checked={formData.allow_online_registration}
                  onCheckedChange={(checked) =>
                    updateField("allow_online_registration", checked)
                  }
                />
                <Label htmlFor="allow_online_registration" className="cursor-pointer">
                  Online registratie toestaan
                </Label>
              </div>
              <Separator/>

              {formData.allow_online_registration && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="registration_deadline_date">
                      Deadline registratie (datum) *
                    </Label>
                    <Input
                      id="registration_deadline_date"
                      type="date"
                      value={formData.registration_deadline_date}
                      onChange={(e) =>
                        updateField("registration_deadline_date", e.target.value)
                      }
                      className={errors.registration_deadline_date ? "border-red-500" : ""}
                    />
                    {errors.registration_deadline_date && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.registration_deadline_date}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="registration_deadline_time">
                      Deadline registratie (uur) *
                    </Label>
                    <Input
                      id="registration_deadline_time"
                      type="time"
                      value={formData.registration_deadline_time}
                      onChange={(e) =>
                        updateField("registration_deadline_time", e.target.value)
                      }
                      className={errors.registration_deadline_time ? "border-red-500" : ""}
                    />
                    {errors.registration_deadline_time && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.registration_deadline_time}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="registration_fee">
                  Inschrijvingsprijs (€) - optioneel
                </Label>
                <Input
                  id="registration_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.registration_fee ?? ""}
                  onChange={(e) =>
                    updateField(
                      "registration_fee",
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                  placeholder="0.00"
                  className={errors.registration_fee ? "border-red-500" : ""}
                />
                {errors.registration_fee && (
                  <p className="text-sm text-red-500 mt-1">{errors.registration_fee}</p>
                )}
              </div>
              <Separator/>

              <div className="flex items-center space-x-2">
                <Switch
                  id="tablet_scoring"
                  checked={formData.tablet_scoring}
                  onCheckedChange={(checked) =>
                    updateField("tablet_scoring", checked)
                  }
                />
                <Label htmlFor="tablet_scoring" className="cursor-pointer">
                  Tablet scoren
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="money_in_out"
                  checked={formData.money_in_out}
                  onCheckedChange={(checked) =>
                    updateField("money_in_out", checked)
                  }
                />
                <Label htmlFor="money_in_out" className="cursor-pointer">
                  Geld in / geld uit
                </Label>
              </div>
            </>
          )}

          {/* STEP 4: Locatie */}
          {currentStep === 4 && (
            <>
              <div>
                <Label htmlFor="street">Straat *</Label>
                <Input
                  id="street"
                  value={formData.street}
                  onChange={(e) => updateField("street", e.target.value)}
                  placeholder="Straatnaam"
                  className={errors.street ? "border-red-500" : ""}
                />
                {errors.street && (
                  <p className="text-sm text-red-500 mt-1">{errors.street}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="house_number">Huisnummer *</Label>
                  <Input
                    id="house_number"
                    value={formData.house_number}
                    onChange={(e) => updateField("house_number", e.target.value)}
                    placeholder="123"
                    className={errors.house_number ? "border-red-500" : ""}
                  />
                  {errors.house_number && (
                    <p className="text-sm text-red-500 mt-1">{errors.house_number}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="bus_number">Busnummer</Label>
                  <Input
                    id="bus_number"
                    value={formData.bus_number}
                    onChange={(e) => updateField("bus_number", e.target.value)}
                    placeholder="A"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="postal_code">Postcode *</Label>
                  <Input
                    id="postal_code"
                    value={formData.postal_code}
                    onChange={(e) => updateField("postal_code", e.target.value)}
                    placeholder="3290"
                    className={errors.postal_code ? "border-red-500" : ""}
                  />
                  {errors.postal_code && (
                    <p className="text-sm text-red-500 mt-1">{errors.postal_code}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="city">Gemeente *</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Diest"
                    className={errors.city ? "border-red-500" : ""}
                  />
                  {errors.city && (
                    <p className="text-sm text-red-500 mt-1">{errors.city}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="country">Land *</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => updateField("country", e.target.value)}
                  placeholder="België"
                  className={errors.country ? "border-red-500" : ""}
                />
                {errors.country && (
                  <p className="text-sm text-red-500 mt-1">{errors.country}</p>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Navigation buttons */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentStep === 1}
        >
          <ChevronLeft className="mr-2 h-4 w-4" />
          Vorige
        </Button>

        {currentStep < 4 ? (
          <Button onClick={handleNext}>
            Volgende
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleSubmit}>
            <Check className="mr-2 h-4 w-4" />
            Toernooi aanmaken
          </Button>
        )}
      </div>
    </div>
  );
}