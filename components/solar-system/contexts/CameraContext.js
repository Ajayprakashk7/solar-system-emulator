// CameraContext.js
'use client';

import bodies from '../lib/planetsData';
import React, { createContext, useContext, useMemo, useState } from 'react';

const CameraContext = createContext(null);

export const CameraProvider = ({ children }) => {
  const [cameraState, setCameraState] = useState(() =>
    bodies.some(
      (b) =>
        b.name.toLowerCase() ===
        new URLSearchParams(window.location.search).get('body')?.trim().toLowerCase(),
    )
      ? 'DETAIL_VIEW'
      : 'PORTRAIT',
  );
  const value = useMemo(() => ({ cameraState, setCameraState }), [cameraState]);

  return <CameraContext.Provider value={value}>{children}</CameraContext.Provider>;
};

export const useCameraContext = () => {
  const context = useContext(CameraContext);
  if (context === undefined) {
    throw new Error('useCameraContext must be used within a CameraProvider');
  }
  return context;
};
