"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import messages from "../../../messages/id.json";
import air from "../../../docs/validasi/iku.json";

export const g = messages.guest;
export const slugs = ["karhutla", "udara", "air"] as const;
const slug = z.enum(slugs);
export type Slug = z.infer<typeof slug>;
const action = z.enum(Object.keys(g.actions) as [keyof typeof g.actions, ...(keyof typeof g.actions)[]]);
const province = z.enum(Object.keys(air.values) as [string, ...string[]]);
const item = z.object({
  at:z.number().int().nonnegative().max(8640000000000000),
  kind:action, article:slug.optional(), region:province.optional()
});
type Item = z.infer<typeof item>;
const draft = z.object({
  title:z.string().max(140), body:z.string().max(20000),
  genre:z.number().int().min(0).max(g.genres.length-1),
  image:z.string().max(1500000).regex(/^(?:data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*)?$/),
  alt:z.string().max(160), credit:z.string().max(240)
});
export type Draft = z.infer<typeof draft>;
const schema = z.object({
  alias:z.string().max(36), theme:z.enum(["sistem","terang","gelap"]),
  recording:z.boolean(), events:z.array(item).max(100),
  campaigns:z.array(z.string().max(32)).max(3).optional(), saved:z.array(slug).max(slugs.length), draft:draft.optional()
});
type Session = z.infer<typeof schema>;
const empty:Session = {alias:"",theme:"sistem",recording:false,events:[],saved:[]};
const key = "ankara.guest.v1";
const listeners = new Set<()=>void>();
let snapshot = {state:empty, error:false, ready:false};
/** Mode tema juga dipasang di <html>, supaya latar, kursor dan menu bawah ikut berganti warna. */
function paint(theme:Session["theme"]) {
  if (typeof document !== "undefined") document.documentElement.dataset.mode = theme;
}
const initial = snapshot;
function subscribe(fn:()=>void) {
  listeners.add(fn);
  if (!snapshot.ready) {
    try {
      const raw = sessionStorage.getItem(key);
      const state = raw ? schema.parse(JSON.parse(raw)) : empty;
      snapshot = {state,ready:true,error:false};
    } catch {
      snapshot = {state:empty,ready:true,error:true};
    }
    paint(snapshot.state.theme);
  }
  return () => { listeners.delete(fn); };
}
export function useGuest() {
  return useSyncExternalStore(subscribe, () => snapshot, () => initial);
}

export function update(patch:Partial<Session>, event?:Omit<Item,"at">) {
  const next = {...snapshot.state,...patch};
  if (event && next.recording) {
    const prev = next.events[0];
    const at = Date.now();
    if (!(event.kind==="read" && prev?.kind==="read" && event.article===prev.article && at-prev.at<1500)) {
      next.events = [{...event,at},...next.events].slice(0,100);
    }
  }
  try {
    const state = schema.parse(next);
    sessionStorage.setItem(key,JSON.stringify(state));
    snapshot = {state,ready:true,error:false};
    paint(state.theme);
  } catch {
    snapshot = {...snapshot,error:true};
  }
  listeners.forEach(fn=>fn());
  return !snapshot.error;
}

export function record(kind:Item["kind"], detail:Pick<Item,"article"|"region">={}) {
  if (snapshot.state.recording) update({}, {kind,...detail});
}
export function endSession() {
  try {
    sessionStorage.removeItem(key);
    snapshot = {state:empty,ready:true,error:false};
    listeners.forEach(fn=>fn());
    window.location.replace("/");
  } catch {
    snapshot = {...snapshot,error:true};
    listeners.forEach(fn=>fn());
  }
}

export const messagesForMenu = {...messages.regional,ask:messages.nav.ask};
