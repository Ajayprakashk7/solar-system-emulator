// SelectedPlanetContext.js - supports both planets and moons
'use client';

import bodies from '../lib/planetsData';
import React, { createContext, useContext, useMemo, useState } from 'react';

const SelectedPlanetContext = createContext(undefined);

export const useSelectedPlanet = () => {
  const context = useContext(SelectedPlanetContext);
  if (context === undefined) {
    throw new Error('useSelectedPlanet must be used within a SelectedPlanetProvider');
  }
  return context;
};

export const SelectedPlanetProvider = ({ children }) => {
  const [selectedPlanet, setSelectedPlanet] = useState(() => {
    const name = new URLSearchParams(window.location.search).get('body')?.trim().toLowerCase();
    return bodies.find((b) => b.name.toLowerCase() === name) ?? bodies[6];
  });
  const value = useMemo(() => [selectedPlanet, setSelectedPlanet], [selectedPlanet]);

  return <SelectedPlanetContext.Provider value={value}>{children}</SelectedPlanetContext.Provider>;
};
