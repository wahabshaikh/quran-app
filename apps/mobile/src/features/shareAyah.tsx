/**
 * Share an ayah as a parchment image (plus a plain-text fallback).
 */
import React, { useRef, type ReactElement } from 'react';
import { Share, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

import { ShareCard } from '../components/ShareCard';
import { BRAND } from '../brand/brand';

export async function shareAyahText(opts: {
  arabic: string;
  translation?: string | null;
  reference: string;
}): Promise<void> {
  const body = [opts.arabic, opts.translation ?? '', '', `— ${opts.reference}`, BRAND.siteUrl]
    .filter(Boolean)
    .join('\n');
  await Share.share({ message: body });
}

/**
 * Renders an offscreen ShareCard, captures it, and opens the native share sheet.
 * Falls back to plain text if capture/sharing is unavailable (e.g. web).
 */
export function useAyahImageShare(): {
  ShareHost: (props: {
    arabic: string;
    translation?: string | null;
    reference: string;
  }) => ReactElement;
  shareImage: (opts: {
    arabic: string;
    translation?: string | null;
    reference: string;
  }) => Promise<void>;
} {
  const ref = useRef<View>(null);

  function ShareHost(props: {
    arabic: string;
    translation?: string | null;
    reference: string;
  }): ReactElement {
    return (
      <View
        style={{ position: 'absolute', left: -4000, top: 0 }}
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <ShareCard
          ref={ref}
          arabic={props.arabic}
          translation={props.translation}
          reference={props.reference}
        />
      </View>
    );
  }

  const shareImage = async (opts: {
    arabic: string;
    translation?: string | null;
    reference: string;
  }) => {
    try {
      if (!ref.current) {
        await shareAyahText(opts);
        return;
      }
      const uri = await captureRef(ref, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: opts.reference,
        });
      } else {
        await shareAyahText(opts);
      }
    } catch {
      await shareAyahText(opts).catch(() => {});
    }
  };

  return { ShareHost, shareImage };
}
