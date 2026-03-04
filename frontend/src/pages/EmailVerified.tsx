import { useSearchParams, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/Logo.png";
import logoWhite from "@/assets/Logo-white.png";

export default function EmailVerified() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const status = searchParams.get("status");

  const isSuccess = status === "success" || status === "already_verified";

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center space-y-6 max-w-sm w-full">
        <img src={logo} alt="DartsZone Logo" className="w-32 mx-auto dark:hidden" />
        <img src={logoWhite} alt="DartsZone Logo" className="w-32 mx-auto hidden dark:block" />

        {isSuccess ? (
          <>
            <div className="text-6xl">🎯</div>
            <h1 className="text-2xl font-bold">E-mailadres geverifieerd!</h1>
            <p className="text-muted-foreground">
              Je account is geactiveerd. Je kunt nu inloggen.
            </p>
            <Button className="w-full" onClick={() => navigate("/login")}>
              Inloggen
            </Button>
          </>
        ) : (
          <>
            <div className="text-6xl">❌</div>
            <h1 className="text-2xl font-bold">Verificatie mislukt</h1>
            <p className="text-muted-foreground">
              De verificatielink is ongeldig of verlopen.
            </p>
            <Button className="w-full" onClick={() => navigate("/login")}>
              Terug naar login
            </Button>
          </>
        )}
      </div>
    </div>
  );
}