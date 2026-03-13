import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import logo from "@/assets/Logo.png";
import logoWhite from "@/assets/Logo-white.png";
import background from "@/assets/images-optimized/splashscreen.jpg";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const registerSchema = z
  .object({
    name: z.string().min(2, "Naam moet minstens 2 tekens bevatten"),
    email: z.string().email("Ongeldig e-mailadres"),
    password: z.string().min(6, "Minimaal 6 tekens"),
    password_confirmation: z.string().min(6, "Minimaal 6 tekens"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Wachtwoorden komen niet overeen",
    path: ["password_confirmation"],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function Register() {
  const { registerUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      password_confirmation: "",
    },
  });

  async function onSubmit(data: RegisterFormData) {
    setError("");
    setLoading(true);
    
    try {
      await registerUser(data.name, data.email, data.password);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Er is iets misgegaan bij het registreren");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center">
          <div className="min-h-screen w-full items-center justify-center hidden sm:flex">
            <img src={background} alt="" className="w-full h-screen object-cover" />
          </div>
    <div className="min-h-screen flex w-full items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          {/* Light mode logo */}
          <img src={logo} alt="DartsZone Logo" className="w-32 mb-4 dark:hidden" />
          {/* Dark mode logo */}
          <img src={logoWhite} alt="DartsZone Logo" className="w-32 mb-4 hidden dark:block" />
          <CardTitle className="text-2xl">Registreren</CardTitle>
          <CardDescription>Maak een nieuw account aan</CardDescription>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

              {error && (
                <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md">
                  {error}
                </div>
              )}

              {/* Naam */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Naam</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Jouw naam" 
                        disabled={loading}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Email */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="jij@example.com" 
                        disabled={loading}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Wachtwoord */}
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wachtwoord</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        disabled={loading}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Herhaal wachtwoord */}
              <FormField
                control={form.control}
                name="password_confirmation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Herhaal wachtwoord</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="••••••••" 
                        disabled={loading}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Account wordt aangemaakt..." : "Account aanmaken"}
              </Button>
            </form>
          </Form>
        </CardContent>

        <CardFooter className="flex justify-center">
          <a
            href="/login"
            className="text-sm text-muted-foreground hover:underline"
          >
            Heb je al een account? Log in
          </a>
        </CardFooter>
      </Card>
    </div>
    </div>
  );
}
