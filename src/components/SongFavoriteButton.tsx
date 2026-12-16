import { Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toggleSongFavorite, useSongFavorites } from "@/lib/song-favorites";
import { cn } from "@/lib/utils";

export function SongFavoriteButton({ id }: { id: string }) {
  const isFavorite = useSongFavorites().includes(id);
  return (
    <Button variant="outline" onClick={() => toggleSongFavorite(id)} aria-pressed={isFavorite}>
      <Heart className={cn("size-4", isFavorite && "fill-gold text-gold")} />
      {isFavorite ? "في المفضلة" : "إضافة للمفضلة"}
    </Button>
  );
}
