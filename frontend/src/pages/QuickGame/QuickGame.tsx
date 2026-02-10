import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Target, Users, Play, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

type GameMode = 'classic' | 'cricket';
type ClassicScore = '170' | '301' | '501' | '701';
type LegsMode = 'best-of' | 'first-to';

export default function QuickGame() {
  const navigate = useNavigate();

  // Step 1: Mode Selection

    return (
      <div className="max-w-full mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Target className="h-8 w-8" />
            Quick Game
          </h1>
          <p className="text-muted-foreground mt-1">
            Kies je game mode
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Klassiek Mode */}
          <Card
            className="cursor-pointer bg-backgroundMuted hover:border-primary transition-colors"
            onClick={() => navigate("/quick-game/x01")}
          >
            <CardHeader>
              <CardTitle className="text-2xl">Klassiek</CardTitle>
              <CardDescription>
                501, 301, 701, of 170
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Start met een score en werk af naar 0. De klassieke darts modus.
              </p>
            </CardContent>
          </Card>

          {/* Other game modes */}
          
        </div>
      </div>
    );
  
}