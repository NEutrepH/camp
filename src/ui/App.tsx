import React, { useEffect, useState } from "react";
import { useStore, useToday, Icon, ToastHost } from "./common";
import { dayStartHour } from "../engine/types";
import { RestBar } from "./timers";
import { Onboarding } from "./Onboarding";
import { Today } from "./Today";
import { SessionView } from "./SessionView";
import { Food } from "./Food";
import { Progress } from "./Progress";
import { Coach } from "./Coach";
import { CoachHandoff } from "./CoachHandoff";
import { PlanView } from "./PlanView";
import { Settings } from "./Settings";

const TABS = [
  { id: "jour", label: "Jour" },
  { id: "seance", label: "Séance" },
  { id: "assiette", label: "Assiette" },
  { id: "progres", label: "Progrès" },
  { id: "coach", label: "Coach" },
] as const;
const ROUTES = ["jour", "seance", "assiette", "progres", "coach", "plan", "reglages"];

function useRoute(): string {
  const read = () => {
    const h = location.hash.replace(/^#/, "");
    return ROUTES.includes(h) ? h : "jour";
  };
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => {
      setR(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}

export function App() {
  const s = useStore();
  const today = useToday(dayStartHour(s.profile));
  const route = useRoute();

  if (!s.ready || (s.mode === "connecting" && !s.profile)) {
    return (
      <div className="boot">
        <span className="boot-mark">Camp d'hiver</span>
        <span className="boot-sub">Connexion à tes données…</span>
      </div>
    );
  }
  if (!s.profile?.setupDone) {
    return (
      <div className="app">
        <Onboarding />
        <ToastHost />
      </div>
    );
  }

  let screen: React.ReactNode;
  switch (route) {
    case "seance":
      screen = <SessionView s={s} today={today} />;
      break;
    case "assiette":
      screen = <Food s={s} today={today} />;
      break;
    case "progres":
      screen = <Progress s={s} today={today} />;
      break;
    case "coach":
      screen = __TARGET__ === "pwa" ? <CoachHandoff s={s} today={today} /> : <Coach s={s} today={today} />;
      break;
    case "plan":
      screen = <PlanView s={s} today={today} />;
      break;
    case "reglages":
      screen = <Settings s={s} />;
      break;
    default:
      screen = <Today s={s} today={today} />;
  }
  const active = ["plan", "reglages"].includes(route) ? "jour" : route;

  return (
    <div className="app">
      <main key={route}>{screen}</main>
      <RestBar />
      <nav className="tabbar" aria-label="Navigation">
        <div className="tabbar-in">
          {TABS.map((t) => (
            <button key={t.id} type="button" className="tab" aria-current={active === t.id ? "page" : undefined} onClick={() => {
              location.hash = t.id;
              window.scrollTo({ top: 0 });
            }}>
              <Icon name={t.id} size={23} />
              {t.label}
            </button>
          ))}
        </div>
      </nav>
      <ToastHost />
    </div>
  );
}
