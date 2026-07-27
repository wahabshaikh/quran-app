/**
 * Continuous recitation playback for a surah.
 *
 * Plays ayah by ayah, advancing automatically, so a reader can listen while
 * following along. Uses the downloaded file when present and streams otherwise
 * — the caller never has to know which.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getReciter, sourceForAyah, type Reciter } from './audio';

export type RecitationState = {
  /** Ayah number currently playing, or null when stopped. */
  playing: number | null;
  isLoading: boolean;
  reciter: Reciter | null;
};

export function useRecitation(
  db: SQLiteDatabase,
  surah: number,
  ayahCount: number,
  reciterId: string
) {
  const [reciter, setReciter] = useState<Reciter | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);
  // Guards against re-triggering advance on repeated didJustFinish frames.
  const advancing = useRef(false);

  useEffect(() => {
    getReciter(db, reciterId).then(setReciter);
  }, [db, reciterId]);

  useEffect(() => {
    // Keep playing when the phone is locked or the app is backgrounded — people
    // listen to recitation with the screen off.
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
  }, []);

  const playAyah = useCallback(
    (ayah: number) => {
      if (!reciter || ayah < 1 || ayah > ayahCount) return;
      player.replace(sourceForAyah(reciter, surah, ayah));
      player.play();
      setCurrent(ayah);
    },
    [player, reciter, surah, ayahCount]
  );

  const stop = useCallback(() => {
    player.pause();
    setCurrent(null);
  }, [player]);

  const toggle = useCallback(
    (ayah: number) => {
      if (current === ayah && status.playing) {
        player.pause();
        return;
      }
      if (current === ayah && !status.playing) {
        player.play();
        return;
      }
      playAyah(ayah);
    },
    [current, status.playing, player, playAyah]
  );

  // Advance to the next ayah when one finishes.
  useEffect(() => {
    if (!status.didJustFinish || current === null || advancing.current) return;
    advancing.current = true;
    const next = current + 1;
    if (next <= ayahCount) playAyah(next);
    else setCurrent(null);
    // Release on the next tick, once the new source has been swapped in.
    const h = setTimeout(() => {
      advancing.current = false;
    }, 250);
    return () => clearTimeout(h);
  }, [status.didJustFinish, current, ayahCount, playAyah]);

  return {
    current,
    isPlaying: status.playing,
    isBuffering: status.isBuffering,
    reciter,
    playAyah,
    toggle,
    stop,
  };
}
