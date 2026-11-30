import React, { useEffect, useRef, useState } from "react";
import { store, type StoreState } from "../store/store";
import { askCoach } from "../claude/coach";
import { sampleCaps, sampleErrorText, errorCode, type Caps } from "../claude/claude";
import { Confirm, Icon } from "./common";

const QUICK = [
  { label: "Je pars en voyage", text: "Je pars en voyage du … au … à … . Sur place j'aurai : … Qu'est-ce que je prends et comment je cale mes séances ?" },
  { label: "J'ai mal dormi", text: "J'ai mal dormi cette nuit. Comment j'adapte ma journée ?" },
  { label: "Séance trop dure", text: "Ma dernière séance était trop dure. " },
  { label: "Une douleur", text: "J'ai une gêne à … quand je fais … . " },
  { label: "Au resto, je prends quoi ?", text: "Je suis au resto (…). Qu'est-ce que je prends pour rester dans mes calories ?" },
  { label: "Pas motivé", text: "Je n'ai aucune motivation aujourd'hui." },
  { label: "Le point sur ma semaine", text: "Fais le point sur ma semaine : qu'est-ce que je dois corriger en priorité ?" },
];

export function Coach({ s, today }: { s: StoreState; today: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState("");
  const [err, setErr] = useState("");
  const [caps, setCaps] = useState<Caps | null>(null);
  const [clear, setClear] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const msgs = s.chat.messages;

  useEffect(() => {
    void sampleCaps().then(setCaps);
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, live, busy]);
  useEffect(() => () => ctl.current?.abort(), []);

  const send = async (content: string) => {
    const body = content.trim();
    if (!body || busy) return;
    setErr("");
    setText("");
    store.setChat((c) => ({ ...c, messages: [...c.messages, { role: "user", content: body, t: Date.now() }] }));
    const history = [...store.state.chat.messages].map((m) => ({ role: m.role, content: m.content }));
    setBusy(true);
    setLive("");
    ctl.current = new AbortController();
    try {
      const r = await askCoach(history, today, { signal: ctl.current.signal, onText: setLive });
      store.setChat((c) => ({ ...c, messages: [...c.messages, { role: "assistant", content: r.text.trim(), t: Date.now(), tools: r.actions.length ? r.actions : undefined }] }));
    } catch (e) {
      const code = errorCode(e);
      const partial = (e as { text?: string })?.text;
      if (partial && code !== "refused") {
        store.setChat((c) => ({ ...c, messages: [...c.messages, { role: "assistant", content: partial.trim() + " […]", t: Date.now() }] }));
      }
      const msg = sampleErrorText(code);
      if (msg) setErr(msg);
    } finally {
      setBusy(false);
      setLive("");
    }
  };

  const unavailable = caps && !caps.available;

  return (
    <div className="screen" style={{ paddingBottom: 200 }}>
      <header className="top">
        <div className="top-row">
          <div>
            <span className="label">Il voit tes 7 derniers jours</span>
            <h1 className="h1">Coach</h1>
          </div>
          {msgs.length ? <button className="btn btn-s" type="button" onClick={() => setClear(true)}>Effacer</button> : null}
        </div>
      </header>

      {unavailable ? (
        <p className="banner warn">Le coach marche quand l'appli est ouverte dans Claude (claude.ai ou l'app Claude), connecté à ton compte.</p>
      ) : null}

      {!msgs.length ? (
        <section className="stack">
          <p>Dis-moi comment s'est passée ta séance, ce qui coince, ou que tu pars en voyage. Je réponds avec tes données, et je peux changer ton plan : séance du jour, période de voyage, calories, repas.</p>
          <p className="small muted">Chaque message utilise ton compte Claude. La première fois, Claude te demande l'autorisation.</p>
        </section>
      ) : null}

      <div className="chat" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.content}
            {m.tools?.length ? (
              <div className="msg-actions">
                {m.tools.map((t) => <span key={t}>✓ {t}</span>)}
              </div>
            ) : null}
          </div>
        ))}
        {busy ? (
          <div className="msg assistant">
            {live || <span className="thinking"><i /><i /><i /> Le coach réfléchit…</span>}
          </div>
        ) : null}
        {err ? <p className="banner warn">{err}</p> : null}
        <div ref={endRef} />
      </div>

      <div className="chips">
        {QUICK.map((q) => (
          <button key={q.label} type="button" className="chip" disabled={busy || !!unavailable} onClick={() => {
            if (q.text.includes("…")) {
              setText(q.text);
              setTimeout(() => {
                const el = boxRef.current;
                if (el) {
                  el.focus();
                  const at = q.text.indexOf("…");
                  el.setSelectionRange(at, at + 1);
                }
              }, 30);
            } else void send(q.text);
          }}>{q.label}</button>
        ))}
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <div className="composer-in">
          <textarea
            id="coach-input"
            ref={boxRef}
            className="textarea"
            rows={1}
            placeholder="Écris au coach…"
            value={text}
            disabled={!!unavailable}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
                e.preventDefault();
                void send(text);
              }
            }}
          />
          {busy ? (
            <button className="btn" type="button" onClick={() => ctl.current?.abort()} aria-label="Arrêter"><Icon name="stop" size={18} /></button>
          ) : (
            <button className="btn btn-ink" type="submit" disabled={!text.trim() || !!unavailable} aria-label="Envoyer"><Icon name="send" size={18} /></button>
          )}
        </div>
      </form>

      {clear ? (
        <Confirm text="Effacer toute la conversation avec le coach ? Tes données et tes séances ne changent pas." yes="Effacer" danger onYes={() => store.setChat(() => ({ messages: [] }))} onClose={() => setClear(false)} />
      ) : null}
    </div>
  );
}
