import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { dashboardPath } from "./ProtectRoutes";
import { BrandLogo } from "./BrandLogo";

const SplashContext = createContext(null);

export function SplashTransitionProvider({ children }) {
  const navigate = useNavigate();
  const [role, setRole] = useState("");

  const startSplash = useCallback((userRole) => {
    setRole(userRole);
  }, []);

  useEffect(() => {
    if (!role) return undefined;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const navigateTimer = window.setTimeout(
      () => navigate(dashboardPath[role], { replace: true }),
      reducedMotion ? 200 : 1200,
    );
    const finishTimer = window.setTimeout(
      () => setRole(""),
      reducedMotion ? 300 : 1600,
    );

    return () => {
      window.clearTimeout(navigateTimer);
      window.clearTimeout(finishTimer);
    };
  }, [navigate, role]);

  return (
    <SplashContext.Provider value={{ active: Boolean(role), startSplash }}>
      {children}
      {role && (
        <div className="splash-transition" role="status" aria-live="polite">
          <BrandLogo size="lg" className="splash-transition__brand" />
        </div>
      )}
    </SplashContext.Provider>
  );
}

export function useSplashTransition() {
  const value = useContext(SplashContext);
  if (!value) {
    throw new Error(
      "useSplashTransition harus dipakai di dalam SplashTransitionProvider.",
    );
  }
  return value;
}
