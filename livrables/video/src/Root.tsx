import React from 'react';
import { Composition } from 'remotion';
import { TokamDemo, DUREE } from './TokamDemo';

export const Racine: React.FC = () => (
  <Composition id="TokamDemo" component={TokamDemo} durationInFrames={DUREE} fps={30} width={1920} height={1080} />
);
