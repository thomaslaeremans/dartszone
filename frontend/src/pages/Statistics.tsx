import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { History } from "lucide-react";
import RecentGames from "./Dashboard/RecentGames";
export default function Statistics() {
  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Statistieken</h1>
        <p className="text-muted-foreground">
          Bekijk je darts statistieken
        </p>
      </div>

       {/* Tabs Section */}
      <Tabs defaultValue="statistics" className="w-full">
  <TabsList>
    <TabsTrigger value="statistics">Statistieken</TabsTrigger>
    <TabsTrigger value="recentGames" className="gap-2"><History className="w-4 h-4" /> Recent Gespeelde Games</TabsTrigger>
  </TabsList>
  <TabsContent value="recentGames"><RecentGames /></TabsContent>
  <TabsContent value="statistics"> <div className="flex items-center justify-center h-[400px] border rounded-lg">
        <p className="text-muted-foreground">
          Statistieken komen hier
        </p>
      </div></TabsContent>
</Tabs>


     
    </div>
  );
}