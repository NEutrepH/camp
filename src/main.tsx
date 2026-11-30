import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { store } from "./store/store";

class Boundary extends React.Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  render() {
    if (this.state.err) {
      return (
        <div className="screen">
          <h1 className="h1">Oups</h1>
          <p>Un écran a planté. Tes données sont intactes : recharge la page.</p>
          <p className="tiny faint mono">{String(this.state.err.message || this.state.err)}</p>
          <button className="btn btn-ink" type="button" onClick={() => location.reload()}>Recharger</button>
        </div>
      );
    }
    return this.props.children;
  }
}

store.init();

// Web app : fonctionne hors ligne une fois ouverte (désactivé en local, sauf avec ?sw).
if (__TARGET__ === "pwa" && "serviceWorker" in navigator) {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!local || new URLSearchParams(location.search).has("sw")) {
    const register = () => navigator.serviceWorker.register("sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else addEventListener("load", register);
  }
}
const el = document.getElementById("app")!;
createRoot(el).render(
  <Boundary>
    <App />
  </Boundary>,
);
