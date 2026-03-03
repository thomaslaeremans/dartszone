import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Goal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLocation, useNavigate } from 'react-router-dom';
import { friendAPI } from '@/services/friendService';
import { useState, useEffect } from 'react';

const countryToISO: Record<string, string> = {
  België: "be",
  Nederland: "nl",
  Duitsland: "de",
  Frankrijk: "fr",
  Spanje: "es",
  Italië: "it",
  VerenigdKoninkrijk: "gb",
};

export default function Profile({ userOverride }: { userOverride?: any }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activeUser = userOverride ?? user;
  const isOwnProfile = !userOverride; // alleen eigen profiel heeft edit button
  const [friendCount, setFriendCount] = useState<number>(0);

  useEffect(() => {
    if (!isOwnProfile) return;
    friendAPI.getAll().then((data) => {
      const accepted = (data.friends || []).filter((f: any) => f.status === "accepted");
      setFriendCount(accepted.length);
    }).catch(() => { });
  }, [isOwnProfile]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div
        className="profile-banner mx-1 p-8 bg-gradient-to-br from-red-800 via-red-600 to-red-500 rounded-b-lg"
        style={{
          "--avatar-size": "6rem",
          boxShadow: "inset 0 0 40px rgba(0,0,0,0.25)"
        } as React.CSSProperties}
      >
        <div className="flex flex-col items-left gap-4 sm:flex-row sm:items-center justify-between">

          {/* Avatar + Naam */}
          <div className="flex items-center gap-4">
            <Avatar className="h-24 w-24">
              <AvatarImage
                src={
                  activeUser?.avatar
                    ? `${import.meta.env.VITE_API_URL}/storage/${activeUser.avatar}`
                    : undefined
                }
                alt={activeUser?.name}
              />
              <AvatarFallback className="text-xl">
                {activeUser?.name?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div>
              <div className='flex gap-2 items-start'>
                <h1 className="text-2xl font-bold text-white mb-2">
                  {activeUser?.name}
                </h1>
                {activeUser?.profile?.country && countryToISO[activeUser.profile.country] && (
                  <img
                    src={`https://flagcdn.com/w20/${countryToISO[activeUser.profile.country]}.png`}
                    className="w-5 h-4 rounded-sm"
                  />
                )}
              </div>
              <div className='flex gap-2 items-center text-white'>
                <Goal className='w-4 h-4' />
                <p>{activeUser?.stats?.average_score}</p>
              </div>
            </div>
          </div>

          {isOwnProfile ? (
            <Button variant="outline" onClick={() => navigate("/profile/edit-profile")}>
              Profiel bewerken
            </Button>
          ) : (
            <Button variant="default">Vriend toevoegen</Button>
          )}

        </div>
      </div>

      <div className="space-y-6 p-6">
        <Card className="min-w-[150px] flex-1 bg-sidebar">
          <CardHeader className="flex flex-row items-center justify-between pt-8">
            <CardTitle className="text-sm font-medium w-full text-center text-muted-foreground">180s</CardTitle>
            <CardTitle className="text-sm font-medium w-full text-center text-muted-foreground">Darts</CardTitle>
            <CardTitle className="text-sm font-medium w-full text-center text-muted-foreground">Vrienden</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-row items-center justify-between pb-8">
            <div className="text-6xl font-bold font-bebas w-full text-center text-foreground">{activeUser?.stats?.total_180s || 0}</div>
            <div className="text-6xl font-bold font-bebas w-full text-center text-foreground">{activeUser?.stats?.total_darts_thrown || 0}</div>
            <div className="text-6xl font-bold font-bebas w-full text-center text-foreground">{friendCount}</div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 px-6 max-w-[700px] mx-auto">
          <div className="p-5 gap-2 space-y-2 border-r border-b">
            <Badge>Land</Badge>
            <div className="flex items-center gap-2">
              <p>{activeUser?.profile?.country}</p>
              {activeUser?.profile?.country && countryToISO[activeUser.profile.country] && (
                <img
                  src={`https://flagcdn.com/w20/${countryToISO[activeUser.profile.country]}.png`}
                  className="w-5 h-auto rounded-sm"
                />
              )}
            </div>
          </div>

          <div className="p-5 space-y-2 border-b">
            <Badge>Darts</Badge>
            <p>{activeUser?.profile?.dart_type}</p>
          </div>

          <div className="p-5 space-y-2 border-r border-b">
            <Badge>Team</Badge>
            <p>{activeUser?.profile?.team}</p>
          </div>

          <div className="p-5 space-y-2 border-b">
            <Badge>Dartbond</Badge>
            <p>{activeUser?.profile?.dartbond}</p>
          </div>

          <div className="p-5 space-y-2 border-r border-b">
            <Badge>Divisie</Badge>
            <p>{activeUser?.profile?.division}</p>
          </div>

          <div className="p-5 space-y-2 border-b">
            <Badge>Lid sinds</Badge>
            <p>
              {activeUser?.created_at
                ? new Date(activeUser.created_at).toLocaleDateString("nl-BE", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })
                : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}