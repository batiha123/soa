import { useState } from "react";
import HomePage from "./pages/HomePage";
import ExplorePage from "./pages/ExplorePage";
import "./App.css";

function App() {
  const [view, setView] = useState("home");

  if (view === "home") {
    return <HomePage onStartNavigating={() => setView("explore")} />;
  }

  return <ExplorePage onGoHome={() => setView("home")} />;
}

export default App;
