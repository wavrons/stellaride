import { createContext, useContext } from 'react';
import type { NavigateOptions, To } from 'react-router-dom';

export interface RouteTransitionApi {
  navigateWithTransition: (to: To, options?: NavigateOptions) => void;
  visualPath: string;
}

export const RouteTransitionContext = createContext<RouteTransitionApi | null>(null);

export function useRouteTransition(): RouteTransitionApi {
  const context = useContext(RouteTransitionContext);
  if (!context) {
    throw new Error('useRouteTransition must be used inside RouteTransitionProvider');
  }
  return context;
}
