import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";


// landen schema


const countries = [
  "België",
  "Nederland",
  "Duitsland",
  "Frankrijk",
  "Spanje",
  "Italië",
  "VerenigdKoninkrijk",
];



// ----------------------
// PROFILE SCHEMA
// ----------------------
const profileSchema = z.object({
  name: z.string().min(2, "Naam moet minimaal 2 karakters zijn"),
  email: z.string().email("Ongeldig email adres"),

  country: z.string().optional(),
  dart_type: z.string().optional(),
  team: z.string().optional(),
  dartbond: z.string().optional(),
  division: z.string().optional(),
});

// ----------------------
// PASSWORD SCHEMA
// ----------------------
const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Huidig wachtwoord is verplicht"),
    password: z.string().min(8, "Wachtwoord moet minimaal 8 karakters zijn"),
    password_confirmation: z.string().min(8, "Bevestig je wachtwoord"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Wachtwoorden komen niet overeen",
    path: ["password_confirmation"],
  });

export default function EditProfile() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isLoadingPassword, setIsLoadingPassword] = useState(false);

  // ----------------------
  // PROFILE FORM
  // ----------------------
  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      email: "",
      country: "",
      dart_type: "",
      team: "",
      dartbond: "",
      division: "",
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name,
        email: user.email,
        country: user.profile?.country ?? "",
        dart_type: user.profile?.dart_type ?? "",
        team: user.profile?.team ?? "",
        dartbond: user.profile?.dartbond ?? "",
        division: user.profile?.division ?? "",
      });
    }
  }, [user]);

  const onProfileSubmit = async (values: z.infer<typeof profileSchema>) => {
    setIsLoadingProfile(true);

    try {
      const response = await api.put("/user/profile", values);
      updateUser(response.data.user);

      toast({
        title: "Profiel bijgewerkt",
        description: "Je profiel is succesvol opgeslagen.",
      });
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.response?.data?.message || "Er ging iets mis",
        variant: "destructive",
      });
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // ----------------------
  // PASSWORD FORM
  // ----------------------
  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: "",
      password: "",
      password_confirmation: "",
    },
  });

  const onPasswordSubmit = async (values: z.infer<typeof passwordSchema>) => {
    setIsLoadingPassword(true);

    try {
      await api.put("/user/password", values);

      passwordForm.reset();

      toast({
        title: "Wachtwoord gewijzigd",
        description: "Je wachtwoord is succesvol aangepast.",
      });
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.response?.data?.message || "Er ging iets mis",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPassword(false);
    }
  };

  // ----------------------
  // AVATAR UPLOAD
  // ----------------------
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const response = await api.post("/user/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      updateUser(response.data.user);

      toast({
        title: "Avatar bijgewerkt",
        description: "Je profielfoto is succesvol gewijzigd.",
      });
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.response?.data?.message || "Er ging iets mis",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">

      <Button variant="ghost" onClick={() => navigate("/profile")}>
        ← Terug naar profiel
      </Button>
      <h1 className="text-3xl font-bold">Profiel bewerken</h1>


      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ---------------------- */}
        {/* PROFIEL GEGEVENS */}
        {/* ---------------------- */}
        <Card>
          <CardHeader>
            <CardTitle>Profielgegevens</CardTitle>
            <CardDescription>Pas je persoonlijke informatie aan</CardDescription>
          </CardHeader>

          <CardContent>
            {/* Avatar */}
            <div className="flex items-center gap-4 mb-4">
              <div className="min-w-20 h-20 rounded-full overflow-hidden flex items-center justify-center bg-muted">
                {user?.avatar ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL}/storage/${user.avatar}`}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl">{user?.name?.charAt(0).toUpperCase()}</span>
                )}
              </div>

              <Input type="file" accept="image/*" onChange={handleAvatarChange} />
            </div>

            <Form {...profileForm}>
              <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">

                {/* Name */}
                <FormField
                  control={profileForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Naam</FormLabel>
                      <FormControl>
                        <Input placeholder="Jouw naam" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Email */}
                <FormField
                  control={profileForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="je@email.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Country */}
                <FormField
                  control={profileForm.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Land</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Kies een land" />
                          </SelectTrigger>

                          <SelectContent>
                            {countries.map((country) => (
                              <SelectItem key={country} value={country}>
                                {country}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Dart type */}
                <FormField
                  control={profileForm.control}
                  name="dart_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Darts Type</FormLabel>
                      <FormControl>
                        <Input placeholder="Steel tip / Soft tip" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Team */}
                <FormField
                  control={profileForm.control}
                  name="team"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Team</FormLabel>
                      <FormControl>
                        <Input placeholder="Teamnaam" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Dartbond */}
                <FormField
                  control={profileForm.control}
                  name="dartbond"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dartbond</FormLabel>
                      <FormControl>
                        <Input placeholder="Vlaamse Darts Bond" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Division */}
                <FormField
                  control={profileForm.control}
                  name="division"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Divisie</FormLabel>
                      <FormControl>
                        <Input placeholder="Recreatief / Competitie" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isLoadingProfile}>
                  {isLoadingProfile ? "Opslaan..." : "Opslaan"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* ---------------------- */}
        {/* WACHTWOORD WIJZIGEN */}
        {/* ---------------------- */}
        <Card>
          <CardHeader>
            <CardTitle>Wachtwoord wijzigen</CardTitle>
            <CardDescription>Verander je wachtwoord</CardDescription>
          </CardHeader>

          <CardContent>
            <Form {...passwordForm}>
              <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">

                <FormField
                  control={passwordForm.control}
                  name="current_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Huidig wachtwoord</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={passwordForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nieuw wachtwoord</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={passwordForm.control}
                  name="password_confirmation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bevestig nieuw wachtwoord</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isLoadingPassword}>
                  {isLoadingPassword ? "Wijzigen..." : "Wachtwoord wijzigen"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}