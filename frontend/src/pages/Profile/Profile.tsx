import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Goal, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge';
import { useLocation } from 'react-router-dom';

export default function Profile() {
  const { user } = useAuth();
  const location  = useLocation();

  const isOwnProfile = location.pathname === "/profile";

  return (
    <>
      <div
        className="profile-banner p-8 bg-gradient-to-br from-red-800 via-red-600 to-red-500"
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
                src={user?.avatar ?? undefined}
                alt={user?.name}
              />
              <AvatarFallback className='text-xl'>
                {user?.name?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div>
              <h1 className="text-2xl font-bold text-white mb-2">
                {user?.name}
              </h1>
              <div className='flex gap-2 items-center text-white'>
                <Goal className='w-4 h-4'></Goal>
                <p>{user?.stats?.average_score}</p>
              </div>
            </div>
          </div>

          {isOwnProfile ? (
        <Button variant="outline">Profiel bewerken</Button>
      ) : (
        <Button variant="default">Vriend toevoegen</Button>
      )}

        </div>
      </div>

      <div className="space-y-6 p-6">
        <Card className="min-w-[150px] flex-1 bg-foreground">
          <CardHeader className="flex flex-row items-center justify-between pt-8">
            <CardTitle className="text-sm font-medium w-full text-center text-backgroundMuted">180s</CardTitle>
            <CardTitle className="text-sm font-medium w-full text-center text-backgroundMuted">Darts</CardTitle>
            <CardTitle className="text-sm font-medium w-full text-center text-backgroundMuted">Vrienden</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-row items-center justify-between pb-8">
            <div className="text-6xl font-bold font-bebas w-full text-center text-background">{user?.stats?.total_180s || 0}</div>
            <div className="text-6xl font-bold font-bebas w-full text-center text-background">{user?.stats?.total_darts_thrown || 0}</div>
            <div className="text-6xl font-bold font-bebas w-full text-center text-background">20</div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 px-6 max-w-[700px] mx-auto">
          <div className="p-5 gap-2 space-y-2 border-r border-b">
            <Badge>Land</Badge>
            <p>{user?.profile?.country}</p>
          </div>

          <div className="p-5 space-y-2 border-b">
            <Badge>Darts</Badge>
            <p>{user?.profile?.dart_type}</p>
          </div>

          <div className="p-5 space-y-2 border-r border-b">
            <Badge>Team</Badge>
            <p>{user?.profile?.team}</p>
          </div>

          <div className="p-5 space-y-2 border-b">
            <Badge>Dartbond</Badge>
            <p>{user?.profile?.dartbond}</p>
          </div>

          <div className="p-5 space-y-2 border-r border-b">
            <Badge>Divisie</Badge>
            <p>{user?.profile?.division}</p>
          </div>

          <div className="p-5 space-y-2 border-b">
            <Badge>Lid sinds</Badge>
            <p>
              {user?.created_at
                ? new Date(user.created_at).toLocaleDateString("nl-BE", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })
                : ""}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}