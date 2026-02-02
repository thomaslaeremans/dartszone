import { useAuth } from "@/context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Welkom terug, {user?.name}! 🎯</h1>
        <p className="text-muted-foreground">
          Klaar voor een nieuwe game?
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="border rounded-lg p-6">
          <h3 className="font-semibold">Games gespeeld</h3>
          <p className="text-4xl font-bold mt-2 font-bebas">0</p>
        </div>
        
        <div className="border rounded-lg p-6">
          <h3 className="font-semibold">Gewonnen</h3>
          <p className="text-4xl font-bold mt-2 font-bebas">0</p>
        </div>
        
        <div className="border rounded-lg p-6">
          <h3 className="font-semibold">Gemiddelde</h3>
          <p className="text-4xl font-bold mt-2 font-bebas">0.00</p>
        </div>
        
        <div className="border rounded-lg p-6">
          <h3 className="font-semibold">Toernooien</h3>
          <p className="text-4xl font-bold mt-2 font-bebas">0</p>
        </div>
      </div>
    </div>
  );
}