'use client';

import { SelectedPlanetProvider } from './contexts/SelectedPlanetContext';
import { SpeedControlProvider } from './contexts/SpeedControlContext';
import { CameraProvider } from './contexts/CameraContext';
import { SimulationClockProvider } from './contexts/SimulationClockContext';

export default function SolarSystemProviders({ children }) {
  return (
    <SelectedPlanetProvider>
      <SpeedControlProvider>
        <SimulationClockProvider>
          <CameraProvider>{children}</CameraProvider>
        </SimulationClockProvider>
      </SpeedControlProvider>
    </SelectedPlanetProvider>
  );
}
