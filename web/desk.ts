import examples from "../data/examples.json" with { type: "json" };
import { addressOf, articleAt, articleHtml, called, type Candidate, candidatesHtml, LAWS, titleOf } from "./view.ts";
import { CACHE, OURS } from "./cache.ts";
import type { Reply } from "./worker.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("ask");
const question = $<HTMLTextAreaElement>("question");
const error = $("error");
const consent = $("consent");
const running = $("running");
const status = $("status");
const bar = $<HTMLProgressElement>("bar");
const list = $("candidates");
const results = $("results");
const note = $("note");
const article = $("article");
const phone = matchMedia("(max-width: 899px)");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const MODELS = 2;
const MB = 1e6;

let found: Candidate[] = [];
let worker: Worker | undefined;
let asked = 0;

async function downloaded(): Promise<boolean> {
  try {
    if (!(await caches.has(CACHE))) return false;
    const keys = await (await caches.open(CACHE)).keys();
    return keys.filter((r) => r.url.endsWith(".onnx")).length >= MODELS;
  } catch {
    return false;
  }
}
/** Whole or half, or an older model's. */
const ours = async () => {
  try {
    return (await caches.keys()).filter((k) => k.startsWith(OURS));
  } catch {
    return [];
  }
};
const offerRemoval = async () => { $("remove").hidden = !(await ours()).length; };

function show(focus: boolean): void {
  const a = articleAt(location.hash);
  $("empty").hidden = !!a;
  article.hidden = !a;
  list.innerHTML = candidatesHtml(found, a?.id);
  if (!a) {
    document.title = "mevzuat-agent";
    return;
  }
  const at = found.findIndex((f) => f.id === a.id);
  const [law] = a.id.split("/");
  article.dataset.law = law;
  $("heading").textContent = titleOf(a);
  $("where").textContent = `${law} sayılı ${LAWS[law]}, ${/^\d/.test(called(a.id)) ? "madde " : ""}${called(a.id)}`;
  const n = $("numeral");
  n.textContent = called(a.id);
  article.dataset.size = n.dataset.size = called(a.id).length > 4 ? "long" : called(a.id).length > 2 ? "three" : "";
  if (!still.matches) n.animate([{ transform: "translateY(18%)" }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
  $("text").innerHTML = articleHtml(a, at < 0 ? undefined : found[at].line);
  $("tomark").hidden = at < 0;
  const next = found[at + 1];
  $("next").hidden = at < 0 || !next;
  if (at >= 0 && next) ($("next") as HTMLAnchorElement).href = addressOf(next.id);
  $("back").hidden = !found.length;
  document.title = `${called(a.id)}: ${titleOf(a)} (mevzuat-agent)`;
  if (focus) {
    if (phone.matches) article.scrollIntoView();
    else scrollTo(0, 0);
    $("heading").focus({ preventScroll: true });
  }
}

function present(candidates: Candidate[], about: string): void {
  found = candidates;
  results.hidden = false;
  $<HTMLDetailsElement>("ready").open = false;
  note.textContent = about;
  note.hidden = !about;
  // On a phone the list is the answer to the click: opening the first article would scroll past it.
  if (phone.matches) {
    history.replaceState(null, "", location.pathname);
    show(false);
    results.scrollIntoView({ block: "start" });
    $("results-title").focus({ preventScroll: true });
    return;
  }
  history.pushState(null, "", addressOf(candidates[0].id));
  show(false);
  scrollTo(0, 0);
  $("results-title").focus({ preventScroll: true });
}

function stop(message = ""): void {
  worker?.terminate();
  worker = undefined;
  asked++;
  running.hidden = true;
  void offerRemoval();
  error.textContent = message;
}

function asks(): boolean {
  error.textContent = "";
  if (/\p{L}/u.test(question.value)) return true;
  error.textContent = "Önce sorunuzu yazın.";
  question.focus();
  return false;
}

function run(): void {
  if (!asks()) return;
  consent.hidden = true;
  results.hidden = true;
  // The last question's marks don't belong beside this one.
  found = [];
  show(false);
  running.hidden = false;
  bar.removeAttribute("value");
  status.textContent = "Hazırlanıyor";
  $("count").textContent = "";
  worker ??= new Worker("worker.js", { type: "module" });
  const id = ++asked;
  worker.onerror = () => stop("Arama başlatılamadı. Sayfayı yenileyip yeniden deneyin.");
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (data.kind === "progress") {
      if (data.id !== undefined && data.id !== id) return;
      bar.max = data.of;
      bar.value = data.done;
      const stage = data.step === "load" ? "Modeller yükleniyor" : "Maddeler okunuyor";
      if (status.textContent !== stage) status.textContent = stage;
      $("count").textContent = data.step === "load" ? `${Math.round(data.done / MB)} MB` : `${data.done} / ${data.of}`;
      return;
    }
    if (data.id !== id) return;
    running.hidden = true;
    void offerRemoval();
    if (data.kind === "failed") {
      // A worker that failed while loading holds half a model.
      stop("Arama tamamlanamadı. Bağlantınızı ve boş yerinizi denetleyip yeniden deneyin.");
      return;
    }
    present(data.found, "");
  };
  $("stop").focus();
  worker.postMessage({ id, question: question.value.trim() });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!asks()) return;
  if (worker || (await downloaded())) run();
  else {
    consent.hidden = false;
    // Not the button: a second Enter would start the download.
    $("consent-title").focus();
  }
});
question.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    form.requestSubmit();
  }
});
$("yes").addEventListener("click", run);
$("no").addEventListener("click", () => { consent.hidden = true; question.focus(); });
$("stop").addEventListener("click", () => { stop(); question.focus(); });
$("remove").addEventListener("click", async () => {
  stop();
  for (const k of await ours()) await caches.delete(k);
  await offerRemoval();
  error.textContent = "İndirilen modeller bu tarayıcıdan silindi.";
});
$("up").addEventListener("click", () => { scrollTo(0, 0); question.focus({ preventScroll: true }); });
$("back").addEventListener("click", () => { results.scrollIntoView(); list.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }); });
$("tomark").addEventListener("click", (e) => {
  e.preventDefault();
  $("isaret").scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
});
for (const { soru, found: ready, not } of examples) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = soru;
  b.addEventListener("click", () => {
    stop();
    consent.hidden = true;
    question.value = soru;
    present(ready, not);
  });
  const li = document.createElement("li");
  li.append(b);
  $("examples").append(li);
}
addEventListener("hashchange", () => show(true));
addEventListener("popstate", () => show(false));
void offerRemoval();
// A shared link opens at its article, also on a phone, where the search is above it.
show(!!articleAt(location.hash));
