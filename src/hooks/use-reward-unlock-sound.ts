import { useCallback } from 'react';
import { useAudioPlayer } from 'expo-audio';

export function useRewardUnlockSound() {
  const player = useAudioPlayer(require('../../assets/sounds/reward.wav'));

  return useCallback(() => {
    if (player.currentTime === 0) {
      player.play();
      return;
    }

    void player
      .seekTo(0)
      .then(() => player.play())
      .catch(() => player.play());
  }, [player]);
}
