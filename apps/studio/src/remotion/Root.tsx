import React from 'react';
import { Composition } from 'remotion';
import { AyahVideo, DEFAULT_PROPS } from './AyahVideo';
import { FORMATS } from './backgrounds';

/** Registered compositions for CLI/SSR rendering (`npm run render`). */
export const RemotionRoot: React.FC = () => (
  <>
    {Object.values(FORMATS).map((f) => (
      <Composition
        key={f.id}
        id={`ayah-${f.id}`}
        component={AyahVideo}
        durationInFrames={240}
        fps={30}
        width={f.width}
        height={f.height}
        defaultProps={DEFAULT_PROPS}
      />
    ))}
  </>
);
