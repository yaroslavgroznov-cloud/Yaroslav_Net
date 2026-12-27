// Показ «Связи Дома»: всё живёт в этой вкладке. Ни сети, ни хранилища, ни микрофона — ничего из введённого не уходит.
type Msg = { who: string; addr: string; time: string; kind: "text" | "photo" | "voice"; text: string; gone?: boolean };
type Room = "vera" | "family" | "garden";
const EMOJI = ["🌳", "🍎", "🔑", "🐴", "📕", "🔔", "🌙"];

export function tour(app: HTMLElement) {
  const t = JSON.parse(app.dataset.copy!), b = t.b;
  const q = <T extends HTMLElement>(s: string, root: ParentNode = app) => root.querySelector<T>(s)!;
  const log = q(".log"), over = q(".over"), form = q<HTMLFormElement>("form"), field = q<HTMLInputElement>("input");
  const tool = (a: string) => q(`.chat [data-act="${a}"]`);
  const msg = (who: string, addr: string, time: string, text: string, kind: Msg["kind"] = "text"): Msg => ({ who, addr, time, text, kind });
  const seed = (): Record<Room, Msg[]> => ({
    vera: [msg(t.vera, "@vera", "09:41", t.vera_msgs[0]), msg(t.vera, "@vera", "09:41", t.photo, "photo"), msg("", "@anna", "09:43", t.vera_msgs[1]), msg(t.vera, "@vera", "09:44", t.vera_msgs[2])],
    family: [msg(t.family_who[0], "@papa", "12:05", t.family_msgs[0]), msg(t.family_who[1], "@alex", "12:07", t.family_msgs[1]), msg("", "@anna", "12:10", t.family_msgs[2])],
    garden: [msg(t.garden_who, "@pavel", "18:20", t.garden_msgs[0]), msg(t.garden_who, "@pavel", "18:20", "0:17", "voice"), msg("", "@anna", "18:32", t.garden_msgs[1])],
  });
  let data = seed(), room: Room = "vera", server = false, replied = new Set<Room>(), back: HTMLElement | null = null;
  let timers: number[] = [];

  const el = (tag: string, cls = "", text = "") => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const icon = (id: string) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + id); s.setAttribute("aria-hidden", "true"); s.append(u); return s; };
  const button = (label: string, cls: string, run: () => void) => { const n = el("button", cls, label) as HTMLButtonElement; n.type = "button"; n.onclick = run; return n; };
  const iconButton = (id: string, label: string, cls: string, run: () => void) => { const n = button("", "tool " + cls, run); n.setAttribute("aria-label", label); n.title = label; n.append(icon(id)); return n; };

  function why(key: string) { const [h, p] = t.x[key]; q("[data-why-h]").textContent = h; q("[data-why-p]").textContent = p; }
  function done(step: string) {
    document.querySelector(`[data-step="${step}"]`)?.classList.add("ok");
    app.querySelectorAll(`.chat [data-act="${step}"]`).forEach((n) => n.classList.remove("hint"));
    if (!document.querySelector("[data-step]:not(.ok)")) document.querySelector<HTMLElement>("[data-done]")!.hidden = false;
  }

  // Знаки условные: настоящего шифра здесь нет, и пояснение об этом говорит.
  function cipher(m: Msg, n: number) {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789+/"; let h = 7 + n * 131, out = "";
    const size = m.kind === "text" ? Math.min(120, 24 + m.text.length) : 96;
    for (const c of m.text) h = (h * 31 + c.codePointAt(0)!) >>> 0;
    for (let i = 0; i < size; i++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; out += abc[(h >>> 16) % abc.length]; }
    return out;
  }
  function size(m: Msg) {
    const bytes = m.kind === "photo" ? 1840 : m.kind === "voice" ? 96 : 0;
    const f = (v: number, unit: string) => new Intl.NumberFormat(t.lang, { style: "unit", unit }).format(v);
    return bytes ? f(bytes, "kilobyte") : f(420 + new TextEncoder().encode(m.text).length, "byte");
  }

  function voice(m: Msg) {
    const v = el("div", "bub voice"), wave = el("span", "wave"); wave.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 22; i++) { const s = el("i"); s.style.height = 20 + ((i * 37 + m.text.length * 11) % 75) + "%"; s.style.setProperty("--n", String(i)); wave.append(s); }
    const play = iconButton("play", b.play, "hint", () => {
      const on = v.classList.toggle("on"), label = on ? b.pause : b.play;
      play.replaceChildren(icon(on ? "stop" : "play")); play.setAttribute("aria-label", label); play.title = label; play.classList.remove("hint");
      why("voice"); done("voice");
      if (on) timers.push(window.setTimeout(() => { if (v.classList.contains("on") && v.isConnected) play.click(); }, 6000));
    });
    play.dataset.act = "voice"; if (document.querySelector('[data-step="voice"].ok')) play.classList.remove("hint");
    v.append(play, wave, el("span", "", m.text)); return v;
  }

  function draw() {
    log.replaceChildren(el("p", "day", t.today));
    data[room].forEach((m, i) => {
      const mine = !m.who, box = el("div", "msg" + (mine ? " mine" : "")), small = el("small");
      let body: HTMLElement;
      if (m.gone) body = el("div", "bub gone", t.deleted);
      else if (server) { body = el("div", "bub code", cipher(m, i)); body.dir = "ltr"; }
      else if (m.kind === "photo") {
        body = button("", "bub pic", () => { why("photo"); show(t.letter, [picture()]); });
        body.setAttribute("aria-label", t.photo); body.append(picture());
      } else if (m.kind === "voice") body = voice(m);
      else { body = el("div", "bub", m.text); body.dir = "auto"; }
      if (server) { const a = el("bdi", "", m.addr); a.dir = "ltr"; small.append(a, el("span", "", m.time), ...(m.gone ? [] : [el("span", "", size(m))])); }
      else {
        small.append(el("span", "", mine ? t.me : m.who), el("span", "", m.time));
        if (mine && !m.gone) small.append(iconButton("bin", b.delete, "bin", () => { m.gone = true; draw(); why("delete"); done("delete"); log.focus(); }));
      }
      box.append(body, small); log.append(box);
    });
    log.scrollTop = log.scrollHeight;
  }
  const picture = () => { const p = el("img") as HTMLImageElement; p.src = "/capsule.webp"; p.width = 1080; p.height = 720; p.alt = t.photo; p.onload = () => { if (over.hidden) log.scrollTop = log.scrollHeight; }; return p; };

  function open(r: Room, explain = true) {
    room = r; hide(false); draw();
    app.querySelectorAll<HTMLElement>("[data-room]").forEach((n) => { if (n.dataset.room !== r) return n.removeAttribute("aria-current"); n.setAttribute("aria-current", "true"); n.classList.remove("new"); });
    q("[data-name]").textContent = t[r]; log.setAttribute("aria-label", t[r]);
    q("[data-sub]").textContent = r === "family" ? t.members : t.two;
    for (const a of ["verify", "call"]) tool(a).hidden = r !== "vera";
    if (explain) why(r);
  }
  function preview(r: Room, text: string) { q(`[data-room="${r}"] small`).textContent = text; }

  function send(m: Msg) {
    data[room].push(m); if (server) see(false); else draw();
    preview(room, m.kind === "photo" ? t.photo : m.text);
    const r = room; if (replied.has(r)) return; replied.add(r);
    const [who, addr] = r === "vera" ? [t.vera, "@vera"] : r === "family" ? [t.family_who[0], "@papa"] : [t.garden_who, "@pavel"];
    timers.push(window.setTimeout(() => { if (room === r) q("[data-sub]").textContent = `${who} ${t.typing}`; }, 700));
    timers.push(window.setTimeout(() => {
      const text = t.replies[["vera", "family", "garden"].indexOf(r)];
      data[r].push(msg(who, addr, now(), text)); preview(r, text);
      if (room === r) { draw(); q("[data-sub]").textContent = r === "family" ? t.members : t.two; } else q(`[data-room="${r}"]`).classList.add("new");
    }, 2300));
  }
  const now = () => new Date().toLocaleTimeString(t.lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  function see(on: boolean) { server = on; const e = tool("server"), l = on ? b.mine : b.server; e.setAttribute("aria-pressed", String(on)); e.setAttribute("aria-label", l); e.title = l; draw(); }

  function show(title: string, parts: HTMLElement[], buttons = [button(b.close, "main", () => hide())]) {
    if (over.hidden) back = document.activeElement as HTMLElement;
    const row = el("div", "row"); row.append(...buttons);
    over.replaceChildren(el("h3", "", title), ...parts, row); over.setAttribute("aria-label", title); over.hidden = false; over.scrollTop = 0;
    for (const n of over.parentElement!.children) if (n !== over) (n as HTMLElement).inert = true;
    q("button", row).focus({ preventScroll: true });
  }
  function hide(focus = true) {
    if (over.hidden) return; over.hidden = true; over.replaceChildren();
    for (const n of over.parentElement!.children) (n as HTMLElement).inert = false;
    if (focus) (back?.isConnected ? back : log).focus({ preventScroll: true });
  }
  function trust(ok: boolean) {
    tool("verify").replaceChildren(icon(ok ? "tick" : "shield")); hide(); why(ok ? "match" : "differ"); done("verify");
  }

  const acts: Record<string, () => void> = {
    server() { see(!server); if (server) { why("server"); done("server"); } else why(room); },
    verify() {
      why("verify"); const l = el("ul", "signs");
      EMOJI.forEach((e, i) => { const li = el("li"), s = el("span", "", e); s.setAttribute("aria-hidden", "true"); li.append(s, t.signs[i]); l.append(li); });
      show(t.verify_q, [l], [button(b.match, "main", () => trust(true)), button(b.differ, "", () => trust(false))]);
    },
    call() { why("call"); done("call"); const f = el("div", "face ring", [...t.vera][0] as string); f.setAttribute("aria-hidden", "true"); show(t.vera, [f, el("p", "", t.calling)], [button(b.hang, "main", () => hide())]); },
    info() {
      why("info"); const people = room === "vera" ? [t.me, t.vera] : room === "family" ? [t.me, ...t.family_who] : [t.me, t.garden_who];
      const l = el("ul", "people"); people.forEach((p: string) => l.append(el("li", "", p))); if (room === "vera") l.append(el("li", "", `${t.letter} · JPG`)); show(t[room], [l]);
    },
    photo() { send(msg("", "@anna", now(), t.photo, "photo")); why("photo"); done("photo"); },
    mic() { send(msg("", "@anna", now(), "0:05", "voice")); why("voice"); },
    again() {
      timers.forEach(clearTimeout); timers = []; data = seed(); replied = new Set(); field.value = "";
      tool("verify").replaceChildren(icon("shield")); server = false; see(false); open("vera", false); why("start");
      (["vera", "family", "garden"] as Room[]).forEach((r) => { preview(r, data[r].at(-1)!.text); q(`[data-room="${r}"]`).classList.remove("new"); });
      document.querySelectorAll("[data-step]").forEach((n) => n.classList.remove("ok")); document.querySelector<HTMLElement>("[data-done]")!.hidden = true; hints();
    },
  };
  const hints = () => ["server", "verify", "call", "photo"].forEach((a) => tool(a).classList.add("hint"));

  app.addEventListener("click", (e) => {
    const n = (e.target as HTMLElement).closest<HTMLElement>("[data-act],[data-room]"); if (!n) return;
    if (n.dataset.room) open(n.dataset.room as Room); else acts[n.dataset.act!]?.();
  });
  app.addEventListener("keydown", (e) => { if (e.key === "Escape" && !over.hidden) hide(); });
  form.addEventListener("submit", (e) => {
    e.preventDefault(); const text = field.value.trim(); if (!text) { field.focus(); return; }
    field.value = ""; send(msg("", "@anna", now(), text)); why("send"); done("send");
  });
  // Список «Попробуйте» подводит к нужной кнопке, а нажимает её человек.
  document.querySelectorAll<HTMLElement>("[data-go]").forEach((n) => n.addEventListener("click", () => {
    const k = n.dataset.go!; open(k === "voice" ? "garden" : "vera"); if (k !== "server" && server) see(false);
    const target = k === "send" ? field : k === "delete" ? [...log.querySelectorAll<HTMLElement>(".bin")].at(-1) : k === "voice" ? q('[data-act="voice"]', log) : tool(k);
    if (!target) return;
    app.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    target.focus({ preventScroll: true }); target.classList.remove("call-me"); void target.offsetWidth; target.classList.add("call-me");
  }));
  hints(); open("vera", false);
}
