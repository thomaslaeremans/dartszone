import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { api } from "@/lib/api";

import logo from "@/assets/Logo.png";
import logoWhite from "@/assets/Logo-white.png";
import background from "@/assets/splashscreen.jpg";

const loginSchema = z.object({
  email: z.string().email("Ongeldig e-mailadres"),
  password: z.string().min(6, "Minimaal 6 tekens"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: LoginFormData) {
    setError("");
    setUnverifiedEmail(null);
    setResendSuccess(false);
    setLoading(true);
    
    try {
      await login(data.email, data.password);
      navigate("/dashboard");
    } catch (err: any) {
      if (err.response?.data?.email_unverified) {
        setUnverifiedEmail(data.email);
      } else {
        setError(err.response?.data?.message || err.message || "Er is iets misgegaan bij het inloggen");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!unverifiedEmail) return;
    setResendLoading(true);
    try {
      await api.post("/email/resend", { email: unverifiedEmail });
      setResendSuccess(true);
    } catch {
      setError("Kon verificatie e-mail niet opnieuw sturen.");
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center">
      <div className="min-h-screen w-full hidden items-center justify-center sm:flex">
        <img src={background} alt="" className="w-full h-screen object-cover" />
      </div>
      <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <img src={logo} alt="DartsZone Logo" className="w-32 mb-4 dark:hidden" />
            <img src={logoWhite} alt="DartsZone Logo" className="w-32 mb-4 hidden dark:block" />
            <div className="w-full text-left">
              <CardTitle className="text-2xl mb-2">Aanmelden</CardTitle>
              <CardDescription>Meld je aan om verder te gaan</CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

                {error && (
                  <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md">
                    {error}
                  </div>
                )}

                {unverifiedEmail && (
                  <div className="bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 text-sm p-3 rounded-md space-y-2">
                    <p>Je e-mailadres is nog niet geverifieerd. Controleer je inbox.</p>
                    {resendSuccess ? (
                      <p className="font-semibold">✓ Verificatie e-mail opnieuw verstuurd!</p>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={resendLoading}
                        className="underline font-semibold"
                      >
                        {resendLoading ? "Bezig..." : "Opnieuw versturen"}
                      </button>
                    )}
                  </div>
                )}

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

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Bezig met aanmelden..." : "Aanmelden"}
                </Button>
              </form>
            </Form>
          </CardContent>

          <CardFooter className="flex justify-center">
            <a href="/register" className="text-sm text-muted-foreground hover:underline">
              Nog geen account? Registreer
            </a>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}