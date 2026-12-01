#!/usr/bin/env python3
"""Fabrique le raccourci iPhone « Camp matin » (fichier .shortcut non signé).

Ce qu'il fait :
- appelé par Camp avec le programme en entrée (Réglages > Raccourci du réveil) :
  il l'enregistre dans le dossier Raccourcis (camp-programme.txt) ;
- lancé par l'automatisation du réveil (sans entrée) : une seule fois par jour,
  il lit la séance du jour dans ce fichier, ajoute l'agenda du jour (Calendrier)
  et affiche le tout en notification.

Usage : python3 tools/reveil_shortcut.py sortie.shortcut [--dossier-absolu CHEMIN]
puis    shortcuts sign --mode anyone --input sortie.shortcut --output "Camp matin.shortcut"

Sans option, les fichiers vont dans le dossier Raccourcis d'iCloud Drive (le dossier par
défaut des raccourcis, celui du téléphone). --dossier-absolu sert au simulateur, qui n'a
pas d'iCloud : on y passe le dossier « Sur mon iPhone » tel que l'éditeur l'enregistre.
"""
import plistlib
import sys
import uuid

OBJ = "￼"  # emplacement d'une variable dans un texte

PROGRAMME = "camp-programme.txt"  # .txt : iOS ajoute .txt à un texte enregistré, même nommé .json
GARDE = "camp-reveil.txt"

# Dossier des fichiers : None = dossier Raccourcis d'iCloud Drive (par défaut).
DOSSIER: dict | None = None


def dossier_absolu(chemin: str) -> dict:
    """Référence de dossier « Absolute », comme l'éditeur l'écrit dans le simulateur."""
    nom = chemin.rstrip("/").split("/")[-1]
    return {"displayName": "Sur mon iPhone", "fileLocation": {"WFFileLocationType": "Absolute", "relativeSubpath": chemin}, "filename": nom}


def U() -> str:
    return str(uuid.uuid4()).upper()


# ---------- variables ----------

def out(uid: str, name: str) -> dict:
    return {"Type": "ActionOutput", "OutputUUID": uid, "OutputName": name}


def var(name: str, *aggr: dict) -> dict:
    d = {"Type": "Variable", "VariableName": name}
    if aggr:
        d["Aggrandizements"] = list(aggr)
    return d


def shortcut_input() -> dict:
    return {"Type": "ExtensionInput"}


def current_date(*aggr: dict) -> dict:
    d = {"Type": "CurrentDate"}
    if aggr:
        d["Aggrandizements"] = list(aggr)
    return d


def date_format(fmt: str) -> dict:
    return {"Type": "WFDateFormatVariableAggrandizement", "WFDateFormatStyle": "Custom", "WFDateFormat": fmt, "WFISO8601IncludeTime": False}


def as_dict() -> dict:
    return {"Type": "WFCoercionVariableAggrandizement", "CoercionItemClass": "WFDictionaryContentItem"}


def key(k: str) -> dict:
    return {"Type": "WFDictionaryValueVariableAggrandizement", "DictionaryKey": k}


def as_event() -> dict:
    return {"Type": "WFCoercionVariableAggrandizement", "CoercionItemClass": "WFCalendarEventContentItem"}


def prop(name: str) -> dict:
    return {"Type": "WFPropertyVariableAggrandizement", "PropertyName": name}


def attachment(a: dict) -> dict:
    return {"Value": a, "WFSerializationType": "WFTextTokenAttachment"}


def text(*parts) -> dict:
    """Texte avec variables : chaînes et variables mélangées."""
    s = ""
    atts = {}
    for p in parts:
        if isinstance(p, str):
            s += p
        else:
            pos = len(s.encode("utf-16-le")) // 2
            atts["{%d, 1}" % pos] = p
            s += OBJ
    return {"Value": {"string": s, "attachmentsByRange": atts}, "WFSerializationType": "WFTextTokenString"}


# ---------- actions ----------

def act(ident: str, **params) -> dict:
    return {"WFWorkflowActionIdentifier": ident, "WFWorkflowActionParameters": params}


def comment(t: str) -> dict:
    return act("is.workflow.actions.comment", WFCommentActionText=t)


def gettext(uid: str, *parts) -> dict:
    return act("is.workflow.actions.gettext", UUID=uid, WFTextActionText=text(*parts))


def setvar(name: str, value: dict) -> dict:
    return act("is.workflow.actions.setvariable", WFVariableName=name, WFInput=attachment(value))


def appendvar(name: str, value: dict) -> dict:
    return act("is.workflow.actions.appendvariable", WFVariableName=name, WFInput=attachment(value))


def stop() -> dict:
    return act("is.workflow.actions.exit")


def notify(title, body) -> dict:
    return act("is.workflow.actions.notification", WFNotificationActionTitle=title, WFNotificationActionBody=body, WFNotificationActionSound=True)


def speak(t) -> dict:
    return act("is.workflow.actions.speaktext", WFText=t, WFSpeakTextLanguage="fr-FR", WFSpeakTextWait=True)


def get_file(uid: str, path: str) -> dict:
    p = {"UUID": uid, "WFGetFilePath": path, "WFFileErrorIfNotFound": False, "WFShowFilePicker": False}
    if DOSSIER:
        p["WFFile"] = DOSSIER
    return act("is.workflow.actions.documentpicker.open", **p)


def save_file(value: dict, path: str) -> dict:
    p = {"UUID": U(), "WFInput": attachment(value), "WFAskWhereToSave": False, "WFFileDestinationPath": path, "WFSaveFileOverwrite": True}
    if DOSSIER:
        p["WFFolder"] = DOSSIER
    return act("is.workflow.actions.documentpicker.save", **p)


IS, CONTAINS, NOT_CONTAINS, HAS_VALUE, NO_VALUE = 4, 99, 999, 100, 101


def if_(group: str, value: dict, cond: int, compare=None) -> dict:
    p = {"GroupingIdentifier": group, "WFControlFlowMode": 0, "WFCondition": cond,
         "WFInput": {"Type": "Variable", "Variable": attachment(value)}}
    if compare is not None:
        # Toujours un texte « à jetons » : une chaîne simple arrive vide dans Raccourcis
        # (« Please choose a value for each parameter in this action »).
        p["WFConditionalActionString"] = text(compare) if isinstance(compare, str) else compare
    return act("is.workflow.actions.conditional", **p)


def otherwise(group: str) -> dict:
    return act("is.workflow.actions.conditional", GroupingIdentifier=group, WFControlFlowMode=1)


def end_if(group: str) -> dict:
    return act("is.workflow.actions.conditional", GroupingIdentifier=group, WFControlFlowMode=2, UUID=U())


def build() -> list:
    a = []
    a.append(comment("Camp matin : séance du jour de Camp et agenda du jour, une fois par matin. "
                     "Camp lui envoie ton programme depuis Réglages > Raccourci du réveil."))

    # 1. Programme envoyé par Camp : on l'enregistre.
    #    Les comparaisons portent toujours sur la sortie d'une action « Texte » : sur l'entrée
    #    brute du raccourci (ou sur une date), Raccourcis laisse la valeur comparée vide.
    g, t_in = U(), U()
    a += [
        gettext(t_in, shortcut_input()),
        if_(g, out(t_in, "Text"), CONTAINS, '"camp"'),
        save_file(shortcut_input(), PROGRAMME),
        notify(text("Camp"), text("Programme enregistré : il servira chaque matin à ton réveil.")),
        stop(),
        end_if(g),
    ]

    # 2. Une seule fois par jour, même avec plusieurs réveils : la date du dernier affichage
    #    est dans camp-reveil.txt (enregistrée tout à la fin, après la notification).
    t_today, f_garde, t_garde = U(), U(), U()
    a += [
        gettext(t_today, current_date(date_format("yyyy-MM-dd"))),
        setvar("Aujourdhui", out(t_today, "Text")),
        get_file(f_garde, GARDE),
        act("is.workflow.actions.detect.text", UUID=t_garde, WFInput=attachment(out(f_garde, "File"))),
    ]
    g = U()
    a += [
        if_(g, out(t_garde, "Text"), IS, text(var("Aujourdhui"))),
        stop(),
        end_if(g),
    ]

    # 3. La séance du jour, dans le programme envoyé par Camp.
    f_prog, d_prog, v_jour = U(), U(), U()
    a.append(get_file(f_prog, PROGRAMME))
    g = U()
    a += [
        if_(g, out(f_prog, "File"), NO_VALUE),
        notify(text("Camp"), text("Ouvre Camp, Réglages > Raccourci du réveil, et touche « Envoyer mon programme ».")),
        stop(),
        end_if(g),
        act("is.workflow.actions.detect.dictionary", UUID=d_prog, WFInput=attachment(out(f_prog, "File"))),
        act("is.workflow.actions.getvalueforkey", UUID=v_jour, WFInput=attachment(out(d_prog, "Dictionary")),
            WFGetDictionaryValueType="Value", WFDictionaryKey=text(var("Aujourdhui"))),
    ]
    g = U()
    a += [
        if_(g, out(v_jour, "Dictionary Value"), NO_VALUE),
        stop(),
        end_if(g),
        setvar("Jour", out(v_jour, "Dictionary Value")),
    ]

    # 4. L'agenda du jour (cours, boxe…), lu dans le Calendrier.
    e_up = U()
    a.append(act("is.workflow.actions.getupcomingevents", UUID=e_up, WFGetUpcomingItemCount=30))
    g_rep, g = U(), U()
    item = lambda *aggr: var("Repeat Item", as_event(), *aggr)
    t_ev, t_jour_ev = U(), U()
    a += [
        act("is.workflow.actions.repeat.each", GroupingIdentifier=g_rep, WFControlFlowMode=0, WFInput=attachment(out(e_up, "Upcoming Events"))),
        gettext(t_jour_ev, item(prop("Start Date"), date_format("yyyy-MM-dd"))),
        if_(g, out(t_jour_ev, "Text"), IS, text(var("Aujourdhui"))),
    ]
    # Événement « toute la journée » : pas d'heure (sinon « 00:00 »). iOS écrit la valeur
    # dans la langue du téléphone (Yes/No, Oui/Non…) : on cherche donc ce texte dans une liste
    # de « oui ». Les nombres n'y changent rien (la conversion en 1/0 est ignorée).
    t_ad, t_oui, g_ad, t_l1 = U(), U(), U(), U()
    a += [
        gettext(t_ad, item(prop("Is All Day"))),
        gettext(t_oui, "Yes Oui Sí Ja Sì Sim"),
        if_(g_ad, out(t_oui, "Text"), CONTAINS, text(out(t_ad, "Text"))),
        gettext(t_l1, "Toute la journée : ", item(prop("Title"))),
        setvar("Ligne", out(t_l1, "Text")),
        otherwise(g_ad),
        gettext(t_ev, item(prop("Start Date"), date_format("HH:mm")), " ", item(prop("Title"))),
        setvar("Ligne", out(t_ev, "Text")),
        end_if(g_ad),
        appendvar("Agenda", var("Ligne")),
        end_if(g),
        act("is.workflow.actions.repeat.each", GroupingIdentifier=g_rep, WFControlFlowMode=2, UUID=U()),
    ]
    c_ag, l_ag = U(), U()
    a += [
        act("is.workflow.actions.text.combine", UUID=c_ag, text=attachment(var("Agenda")), WFTextSeparator="Custom", WFTextCustomSeparator=" · "),
        setvar("AgendaTexte", out(c_ag, "Combined Text")),
        act("is.workflow.actions.text.changecase", UUID=l_ag, WFCaseType="lowercase", text=text(var("AgendaTexte"))),
    ]

    # 5. Jour de boxe au club sans boxe dans l'agenda : la séance de remplacement.
    t_txt, t_sb = U(), U()
    a += [
        gettext(t_txt, var("Jour", as_dict(), key("texte"))),
        setvar("Texte", out(t_txt, "Text")),
    ]
    g1, g2 = U(), U()
    a += [
        if_(g1, var("Jour", as_dict(), key("boxe")), HAS_VALUE),
        if_(g2, out(l_ag, "Updated Text"), NOT_CONTAINS, "box"),
        gettext(t_sb, var("Jour", as_dict(), key("sansBoxe"))),
        setvar("Texte", out(t_sb, "Text")),
        end_if(g2),
        end_if(g1),
    ]

    # 6. La notification.
    g = U()
    t_m1, t_m2 = U(), U()
    a += [
        if_(g, var("AgendaTexte"), HAS_VALUE),
        gettext(t_m1, var("Texte"), "\nAgenda : ", var("AgendaTexte")),
        setvar("Message", out(t_m1, "Text")),
        otherwise(g),
        gettext(t_m2, var("Texte"), "\nRien dans ton agenda aujourd'hui."),
        setvar("Message", out(t_m2, "Text")),
        end_if(g),
        notify(text(var("Jour", as_dict(), key("titre"))), text(var("Message"))),
        # Lu à voix haute, avec une voix française même si le téléphone est en anglais.
        speak(text(var("Jour", as_dict(), key("titre")), ". ", var("Message"))),
        # Affiché : plus rien jusqu'à demain, même si un autre réveil sonne.
        save_file(var("Aujourdhui"), GARDE),
    ]
    return a


def main() -> None:
    global DOSSIER
    args = sys.argv[1:]
    if "--dossier-absolu" in args:
        i = args.index("--dossier-absolu")
        DOSSIER = dossier_absolu(args[i + 1])
        del args[i:i + 2]
    dest = args[0] if args else "camp-matin.shortcut"
    wf = {
        "WFWorkflowActions": build(),
        "WFWorkflowClientVersion": "2700",
        "WFWorkflowIcon": {"WFWorkflowIconStartColor": 4282601983, "WFWorkflowIconGlyphNumber": 59511},
        "WFWorkflowImportQuestions": [],
        "WFWorkflowInputContentItemClasses": ["WFStringContentItem"],
        "WFWorkflowMinimumClientVersion": 900,
        "WFWorkflowMinimumClientVersionString": "900",
        "WFWorkflowOutputContentItemClasses": [],
        "WFWorkflowTypes": [],
        "WFWorkflowHasShortcutInputVariables": True,
    }
    with open(dest, "wb") as f:
        plistlib.dump(wf, f, fmt=plistlib.FMT_BINARY)
    print(f"{dest} : {len(wf['WFWorkflowActions'])} actions")


if __name__ == "__main__":
    main()
