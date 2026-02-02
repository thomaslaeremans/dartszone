import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";

// Schema for profile update
const profileSchema = z.object({
  name: z.string().min(2, "Naam moet minimaal 2 karakters zijn"),
  email: z.string().email("Ongeldig email adres"),
});

// Schema for password change
const passwordSchema = z.object({
  current_password: z.string().min(1, "Huidig wachtwoord is verplicht"),
  password: z.string().min(8, "Wachtwoord moet minimaal 8 karakters zijn"),
  password_confirmation: z.string().min(8, "Bevestig je wachtwoord"),
}).refine((data) => data.password === data.password_confirmation, {
  message: "Wachtwoorden komen niet overeen",
  path: ["password_confirmation"],
});

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isLoadingPassword, setIsLoadingPassword] = useState(false);

  // Profile form
 const profileForm = useForm<z.infer<typeof profileSchema>>({
  resolver: zodResolver(profileSchema),
  defaultValues: {
    name: "",
    email: "",
  },
});

useEffect(() => {
  if (user) {
    profileForm.reset({
      name: user.name || "",
      email: user.email || "",
    });
  }
}, [user, profileForm]);

  // Password form
  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: "",
      password: "",
      password_confirmation: "",
    },
  });

// Update profile
const onProfileSubmit = async (values: z.infer<typeof profileSchema>) => {
  console.log('🟢 Form submitted!', values);
  setIsLoadingProfile(true);
  try {
    console.log('🟢 Sending request...');
    const response = await api.put('/user/profile', values);
    console.log('🟢 Response:', response.data);
    
    // Update user via AuthContext
    const updatedUser = response.data.user;
    updateUser(updatedUser); // ← Gebruik de nieuwe functie
    
    toast({
      title: "Profiel bijgewerkt",
      description: "Je profiel gegevens zijn succesvol bijgewerkt.",
    });
  } catch (error: any) {
    console.error('🔴 Error:', error);
    toast({
      title: "Fout",
      description: error.response?.data?.message || "Er is iets misgegaan",
      variant: "destructive",
    });
  } finally {
    setIsLoadingProfile(false);
  }
};

  // Update password
  const onPasswordSubmit = async (values: z.infer<typeof passwordSchema>) => {
    setIsLoadingPassword(true);
    try {
      await api.put('/user/password', values);
      
      passwordForm.reset();
      
      toast({
        title: "Wachtwoord gewijzigd",
        description: "Je wachtwoord is succesvol gewijzigd.",
      });
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPassword(false);
    }
  };


  //handle avatar change
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('avatar', file);

  try {
    const response = await api.post('/user/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    // Update user via AuthContext
    const updatedUser = response.data.user;
    updateUser(updatedUser);

    toast({
      title: "Avatar bijgewerkt",
      description: "Je profiel foto is succesvol bijgewerkt.",
    });
  } catch (error: any) {
    toast({
      title: "Fout",
      description: error.response?.data?.message || "Er is iets misgegaan",
      variant: "destructive",
    });
  }
};

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Profiel 👤</h1>
        <p className="text-muted-foreground">
          Beheer je profiel gegevens
        </p>
      </div>

      {/* Profile Information */}
      <div className="flex flex-col w-full lg:flex-row gap-6 overflow-hidden">
      <Card className="w-full min-w-0 lg:w-1/2">
        <CardHeader>
          <CardTitle>Profiel Informatie</CardTitle>
          <CardDescription>
            Wijzig je profielfoto, naam en email adres
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Current avatar preview */}
    <div className="flex items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center overflow-hidden">
        {user?.avatar ? (
          <img 
            src={`http://localhost:8000/storage/${user.avatar}`} 
            alt="Avatar"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-4xl">{user?.name?.charAt(0).toUpperCase()}</span>
        )}
      </div>
      <div>
        <p className="font-medium">{user?.name}</p>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
      </div>
    </div>

    {/* Upload button */}
    <div>
      <Input
        type="file"
        accept="image/*"
        onChange={handleAvatarChange}
        className="my-2"
      />
    </div>
          <Form {...profileForm}>
            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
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

              <Button type="submit" disabled={isLoadingProfile}>
                {isLoadingProfile ? "Opslaan..." : "Profiel Opslaan"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>


      {/* Password Change */}
      <Card className="w-full min-w-0 lg:w-1/2">
        <CardHeader>
          <CardTitle>Wachtwoord Wijzigen</CardTitle>
          <CardDescription>
            Verander je wachtwoord
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
              <FormField
                control={passwordForm.control}
                name="current_password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Huidig Wachtwoord</FormLabel>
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
                    <FormLabel>Nieuw Wachtwoord</FormLabel>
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
                    <FormLabel>Bevestig Nieuw Wachtwoord</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={isLoadingPassword}>
                {isLoadingPassword ? "Wijzigen..." : "Wachtwoord Wijzigen"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
</div>
      {/* Avatar Upload */}

    </div>
  );
}