import {Button} from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import {Tabs, TabsList, TabsTrigger, TabsContent} from "@/components/ui/tabs";
import AllTournaments from "./Index";

export default function Overview() {
    const navigate = useNavigate();

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
        <h1 className="text-3xl font-bold">Toernooien</h1>
        <p className="text-muted-foreground">
          Bekijk hier alle opkomende en gespeelde toernooien
        </p>
        </div>
        <Button onClick={()=>navigate("/tournaments/create")}>Toernooi aanmaken</Button>
      </div>
        {/* Tabs Section */}
      <Tabs defaultValue="all" className="w-full">
  <TabsList>
    <TabsTrigger value="all">Alle Toernooien</TabsTrigger>
    <TabsTrigger value="my" className="gap-2">Mijn Toernooien</TabsTrigger>
  </TabsList>
  <TabsContent value="all"><AllTournaments/></TabsContent>
  <TabsContent value="my"></TabsContent>
</Tabs>
    </div>
  );
}