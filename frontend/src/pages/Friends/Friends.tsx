import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, UserPlus, UserMinus, Users, MoreVertical, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { friendAPI } from "@/services/friendService";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import ChallengeModal from "./Challengemodal";

interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  is_online?: boolean;
  stats?: {
    average_score?: number;
    total_games?: number;
    win_percentage?: number;
  };
}

interface Friend {
  id: number;
  friend: User;
  status: 'pending' | 'accepted';
  received?: boolean;
}

export default function Friends() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [selectedOpponent, setSelectedOpponent] = useState<{id: number; name: string} | null>(null);

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    try {
      const data = await friendAPI.getAll();
      setFriends(data.friends || []);
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const data = await friendAPI.searchUsers(searchQuery);
      setSearchResults(data.users || []);
    } catch (error: any) {
      toast({
        title: "Fout bij zoeken",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddFriend = async (userId: number) => {
    try {
      await friendAPI.add(userId);
      toast({
        title: "Vriendschapsverzoek verstuurd!",
        description: "Wacht tot de persoon je verzoek accepteert.",
      });
      fetchFriends();
      setSearchResults(searchResults.filter(u => u.id !== userId));
    } catch (error: any) {
      toast({
        title: "Fout bij toevoegen",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  const handleRemoveFriend = async (friendId: number) => {
    try {
      await friendAPI.remove(friendId);
      toast({
        title: "Vriend verwijderd",
      });
      fetchFriends();
    } catch (error: any) {
      toast({
        title: "Fout bij verwijderen",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  const handleAcceptFriend = async (friendId: number) => {
    try {
      await friendAPI.accept(friendId);
      toast({
        title: "Vriend geaccepteerd!",
      });
      fetchFriends();
    } catch (error: any) {
      toast({
        title: "Fout bij accepteren",
        description: error.response?.data?.message || "Er is iets misgegaan",
        variant: "destructive",
      });
    }
  };

  const handleChallengeClick = (friend: Friend) => {
    setSelectedOpponent({ id: friend.friend.id, name: friend.friend.name });
    setChallengeModalOpen(true);
  };

  const acceptedFriends = friends
    .filter(f => f.status === 'accepted')
    .sort((a, b) => {
      return (b.friend.is_online ? 1 : 0) - (a.friend.is_online ? 1 : 0);
    });
    
  const pendingFriends = friends.filter(f => f.status === 'pending' && f.received === true);

  return (
    <div className="space-y-6 px-6 py-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold mb-2">Vrienden</h1>
        <p className="text-muted-foreground">
          Zoek naar spelers en voeg ze toe als vriend
        </p>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <Search className="w-5 h-5" />
            Zoek spelers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Zoek op naam of email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? 'Zoeken...' : 'Zoek'}
            </Button>
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-muted-foreground">{searchResults.length} resultaten</p>
              {searchResults.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={`http://localhost:8000/storage/${user.avatar}`} />
                      <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{user.name}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => handleAddFriend(user.id)}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Toevoegen
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Requests */}
      {pendingFriends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Verzoeken ({pendingFriends.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pendingFriends.map((friend: any) => (
                <div key={friend.id} className="flex items-center justify-between p-3 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={`http://localhost:8000/storage/${friend.friend.avatar}`} />
                      <AvatarFallback>{friend.friend.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{friend.friend.name}</p>
                      <p className="text-sm text-muted-foreground">Wil vrienden worden</p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => handleAcceptFriend(friend.id)}>
                    Accepteren
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Friends List */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6" />
          Mijn Vrienden
        </h2>

        {loading ? (
          <p className="text-muted-foreground">Laden...</p>
        ) : acceptedFriends.length === 0 ? (
          <div className="text-center py-8 rounded-lg">
            <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nog geen vrienden toegevoegd</p>
            <p className="text-sm text-muted-foreground">Zoek hierboven naar spelers!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {acceptedFriends.map((friend) => (
              <div key={friend.id} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar>
                      <AvatarImage src={`http://localhost:8000/storage/${friend.friend.avatar}`} />
                      <AvatarFallback>{friend.friend.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    {friend.friend.is_online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{friend.friend.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Gem: {friend.friend.stats?.average_score ?? '0'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {friend.friend.is_online && (
                    <Badge className="bg-green-100 text-green-700 border border-green-700 dark:bg-green-950 dark:text-green-500 dark:border-green-500">
                      ● Online
                    </Badge>
                    
                  )}
                   {friend.friend.is_online && (
                    <Button size="sm" variant="outline" onClick={() => handleChallengeClick(friend)} className="hidden lg:flex items-center">
                      <Trophy className="h-3 w-3 mr-1" />
                      Uitdagen
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                    {friend.friend.is_online && (
                      <DropdownMenuItem onClick={() => handleChallengeClick(friend)} className="flex items-center lg:hidden">
                        <Trophy className="mr-2 h-4 w-4" />
                        Uitdagen voor game
                      </DropdownMenuItem>)}
                      <DropdownMenuItem
                        onClick={() => handleRemoveFriend(friend.id)}
                        className="text-destructive"
                      >
                        <UserMinus className="mr-2 h-4 w-4" />
                        Vriend verwijderen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Challenge Modal */}
      {selectedOpponent && (
        <ChallengeModal
          open={challengeModalOpen}
          onClose={() => setChallengeModalOpen(false)}
          opponent={selectedOpponent}
        />
      )}
    </div>
  );
}