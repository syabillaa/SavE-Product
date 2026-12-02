import React from "react";
import AppRoutes from "./routes/AppRoutes";
import { DataProvider } from "./context/DataProvider";
import { SplashTransitionProvider } from "./components/SplashTransition";

export const App = () => {
  return (
    <SplashTransitionProvider>
      <DataProvider>
        <AppRoutes />
      </DataProvider>
    </SplashTransitionProvider>
  );
};

export default App;
