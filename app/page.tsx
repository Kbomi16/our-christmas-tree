"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowRight, Check, ChevronLeft, ChevronRight, CircleCheck, Download, Heart, Plus,
  Rotate3D, Share2, Users, X,
} from "lucide-react";
import type { TreeHandle } from "./tree/Tree";
import {
  capacity, celebrationAt, colors, limits, parseDraft, shapes, type Color,
  type Draft, type Ornament, type Shape, type TreePage,
} from "../lib/ornaments";
import { addOrnament, listFeed, listOrnaments, loadMine, updateOrnament, watchOrnaments } from "../lib/tree";
import { visitorId } from "../lib/visitor";
import Music from "./Music";
import OrnamentIcon from "./OrnamentIcon";
import Tree from "./tree/Tree";
import Winter from "./Winter";
import logo from "./icon.svg";

type Step = "intro" | "home" | "choose" | "write" | "success";
const emptyDraft: Draft = { shape: "ball", color: "red", nickname: "", memo: "" };
const feedStep = 8;
const formatDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

function Note({
  item, close, start, edit, hung, mine,
}: {
  item: Ornament; close: () => void; start: () => void; edit: () => void; hung: boolean; mine: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} onCancel={close} aria-labelledby="author"
      onClick={e => { if (e.target === dialog.current) close(); }}>
      <div className="note">
        <button className="close round" aria-label="메모 닫기" onClick={close}><X /></button>
        <div className="flex items-center gap-4">
          <div className="icon-box"><OrnamentIcon {...item} /></div>
          <div>
            <p className="eyebrow">{colors[item.color].name} {shapes[item.shape]} 장식을 단 사람</p>
            <h2 id="author">{item.nickname}</h2>
          </div>
        </div>
        <p className="memo">{item.memo}</p>
        <div className="text-sm text-stone-500">{formatDate.format(item.createdAt)} (KST)</div>
        {mine && <button className="primary" onClick={edit}>내 장식 수정</button>}
        {!hung && !mine && <button className="primary" onClick={start}>나도 장식 달기</button>}
      </div>
    </dialog>
  );
}

export default function Page() {
  const [step, setStep] = useState<Step>("intro");
  const [page, setPage] = useState(0);
  const [tree, setTree] = useState<TreePage>({ items: [], total: 0 });
  const [feed, setFeed] = useState<Ornament[]>([]);
  const [feedLimit, setFeedLimit] = useState(feedStep);
  const [draft, setDraft] = useState(emptyDraft);
  const [opened, setOpened] = useState<Ornament>();
  const [mine, setMine] = useState<number>();
  const [mineItem, setMineItem] = useState<Ornament>();
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState("");
  const [hung, setHung] = useState(false);
  const [editable, setEditable] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [names, setNames] = useState(false);
  const [solo, setSolo] = useState(false);
  const [people, setPeople] = useState(false);
  const [snap, setSnap] = useState(false);
  const loaded = useRef(false);
  const treeView = useRef<TreeHandle>(null);
  const preview = step === "choose" || step === "write";
  const festive = tree.total >= celebrationAt;

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const result = await listOrnaments(page);
        const recent = people ? await listFeed(feedLimit) : null;
        if (!active) return;
        setTree(result);
        if (recent) setFeed(recent.items);
        if (!loaded.current) {
          loaded.current = true;
          setSnap(result.total >= celebrationAt);
        }
        setOffline(false);
      } catch {
        if (active) setOffline(true);
      }
    }
    refresh();
    const stop = watchOrnaments(() => { void refresh(); });
    return () => {
      active = false;
      stop();
    };
  }, [page, mine, feedLimit, people]);

  useEffect(() => {
    loadMine(visitorId()).then(state => {
      setHung(state.hung);
      setEditable(state.editable);
      setRemoved(state.deleted);
      setMine(state.ornament?.id);
      setMineItem(state.ornament ?? undefined);
    }).catch(() => {});
  }, [mine]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!people) return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) setPeople(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
      window.removeEventListener("keydown", onKey);
    };
  }, [people]);

  const { shape, color } = draft;
  const view = useMemo(() => {
    if (!preview) return { items: tree.items, preview, festive, names, snap, focusId: step === "success" ? mine : undefined };
    const sample = { ...emptyDraft, id: editing && mine ? mine : tree.total + 1, createdAt: 0, shape, color };
    const rest = editing ? tree.items.filter(item => item.id !== mine) : tree.items.slice(0, capacity - 1);
    return { items: [sample, ...rest], preview, festive, names: false, snap, focusId: sample.id };
  }, [tree, shape, color, preview, step, mine, festive, names, snap, editing]);

  function go(next: Step) {
    setStep(next);
    window.scrollTo(0, 0);
  }
  function begin() {
    setOpened(undefined);
    setEditing(false);
    setDraft(emptyDraft);
    setPage(0);
    go("choose");
  }
  function beginEdit(item?: Ornament) {
    const current = item ?? mineItem ?? tree.items.find(entry => entry.id === mine) ?? feed.find(entry => entry.id === mine);
    if (!current || !editable) return;
    setOpened(undefined);
    setEditing(true);
    setDraft({ shape: current.shape, color: current.color, nickname: current.nickname, memo: current.memo });
    setPage(0);
    go("choose");
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const data = parseDraft(draft);
    if (!data || saving || (!editing && hung)) return;
    setSaving(true);
    try {
      const item = editing ? await updateOrnament(data) : await addOrnament(data, visitorId());
      setHung(true);
      setEditable(true);
      setRemoved(false);
      setTree(prev => ({
        total: editing ? prev.total : prev.total + 1,
        items: [item, ...prev.items.filter(i => i.id !== item.id)].slice(0, capacity),
      }));
      setFeed(prev => [item, ...prev.filter(i => i.id !== item.id)]);
      setMine(item.id);
      setMineItem(item);
      setDraft(emptyDraft);
      if (editing) {
        setEditing(false);
        setNotice("장식을 수정했어요.");
        go("home");
      } else {
        go("success");
      }
    } catch (error) {
      setNotice(error instanceof Error && error.message !== "supabase"
        ? error.message
        : editing ? "장식을 수정하지 못했어요. 잠시 후 다시 시도해 주세요." : "장식을 달지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }
  async function share() {
    const url = location.origin;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice("트리 링크를 복사했어요!");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) window.prompt("트리 링크를 복사해 주세요.", url);
    }
  }
  async function saveImage() {
    const source = treeView.current?.capture();
    if (!source) {
      setNotice("트리 이미지를 저장하지 못했어요.");
      return;
    }
    const output = document.createElement("canvas");
    output.width = source.width;
    output.height = source.height;
    const context = output.getContext("2d");
    if (!context) {
      setNotice("트리 이미지를 저장하지 못했어요.");
      return;
    }
    const gradient = context.createLinearGradient(0, 0, 0, output.height);
    if (festive) {
      gradient.addColorStop(0, "#1b2744");
      gradient.addColorStop(0.42, "#2a3558");
      gradient.addColorStop(1, "#4a3428");
    } else {
      gradient.addColorStop(0, "#fbf7f2");
      gradient.addColorStop(1, "#f6e5d2");
    }
    context.fillStyle = gradient;
    context.fillRect(0, 0, output.width, output.height);
    context.drawImage(source, 0, 0);
    const scaleX = source.width / Math.max(1, source.clientWidth);
    const scaleY = source.height / Math.max(1, source.clientHeight);
    const canvasBox = source.getBoundingClientRect();
    context.font = `700 ${11 * scaleY}px Pretendard, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const tag of document.querySelectorAll<HTMLElement>(".nicks .nick")) {
      const box = tag.getBoundingClientRect();
      const x = (box.left + box.width / 2 - canvasBox.left) * scaleX;
      const y = (box.top + box.height / 2 - canvasBox.top) * scaleY;
      const width = box.width * scaleX;
      const height = box.height * scaleY;
      context.fillStyle = "#fffdf8e8";
      context.beginPath();
      context.roundRect(x - width / 2, y - height / 2, width, height, height / 2);
      context.fill();
      context.fillStyle = "#5c4636";
      context.fillText(tag.textContent || "", x, y);
    }
    const blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, "image/png"));
    if (!blob) {
      setNotice("트리 이미지를 저장하지 못했어요.");
      return;
    }
    const file = new File([blob], "ukteu-tree.png", { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "우크트" });
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ukteu-tree.png";
    link.click();
    URL.revokeObjectURL(url);
    setNotice("트리 이미지를 저장했어요.");
  }

  return (
    <main className={`page ${step} ${preview ? "editor" : ""} ${festive ? "festive" : ""} ${solo ? "solo" : ""}`}>
      <Winter festive={festive} />
      {festive && <p className="cheer" role="status">장식 50개가 모였어요!</p>}
      <header>
        {preview ?
          <button className="round" aria-label="뒤로 가기" disabled={saving} onClick={() => go(step === "write" ? "choose" : "home")}><ChevronLeft /></button>
          : <button className="brand" onClick={() => { setPage(0); go("intro"); }}>
            <Image src={logo} alt="" width={33} height={36} priority />우크트
          </button>}
        {preview && <div className="steps" aria-hidden><i/><i/></div>}
        <div className="flex gap-2.5">
          <Music />
          {!preview && step === "home" && !solo &&
            <button className="people-btn" type="button" onClick={() => setPeople(true)}>
              <Users /> 남긴 사람들
            </button>}
          {!preview && <button className="round" aria-label="트리 공유하기" onClick={share}><Share2 /></button>}
        </div>
      </header>
      <section className="stage">
        <div className="copy">
          {step === "intro" && <>
            <span className="badge"><Heart size={15} fill="currentColor" />로그인 없이 참여해요</span>
            <h1>모두 함께 꾸미는<br/><em>하나의 크리스마스 트리</em></h1>
            <p className="description">닉네임과 메모를 담은 장식을 달고<br/>서로의 따뜻한 마음을 만나 보세요.</p>
          </>}
          {step === "home" && <>
            <span className="badge"><Heart size={15} fill="currentColor" />{Math.min(tree.total, celebrationAt)} / {celebrationAt}</span>
            <h1>모두가 함께 꾸미는<br/><em>크리스마스 트리예요</em></h1>
            {festive
              ? <p className="description">장식 50개가 모였어요. 트리 불빛이 켜졌어요.</p>
              : <p className="description">장식 50개가 모이면 트리 불빛이 켜져요.<br/>친구에게 공유해서 함께 채워 주세요!</p>}
          </>}
          {step === "success" && <>
            <span className="badge"><CircleCheck size={17}/>등록 완료</span>
            <h1>트리에 내 장식을<br/><em>달았어요!</em></h1>
            <p className="description">친구들에게도 트리를 공유해 볼까요?</p>
          </>}
          {preview && <>
            <p className="eyebrow">{step === "choose" ? "1 / 2. 장식 선택" : "2 / 2. 닉네임과 메모"}</p>
            <h1>{step === "choose"
              ? editing ? "장식 모양과 색을 바꿔 볼까요?" : "어떤 장식을 달아 볼까요?"
              : editing ? "남긴 마음을 고쳐 볼까요?" : "어떤 마음을 남길까요?"}</h1>
          </>}
        </div>

        <div className="visual">
          <Tree ref={treeView} view={view} onOpen={id => setOpened(tree.items.find(item => item.id === id))} />
          {preview ? <span className="preview-label">{editing ? "수정 미리보기" : "내 장식 미리보기"}</span> :
            <p className="hint"><Rotate3D size={19}/>드래그해서 트리를 돌려보세요</p>}
          {step === "home" && tree.total > capacity &&
            <div className="pagination">
              <button className="round" disabled={!page} aria-label="최근 장식" onClick={() => setPage(page - 1)}><ChevronLeft/></button>
              {page + 1} / {Math.ceil(tree.total / capacity)}
              <button className="round" disabled={(page + 1) * capacity >= tree.total} aria-label="이전 장식" onClick={() => setPage(page + 1)}><ChevronRight/></button>
            </div>}
        </div>

        <div className="actions">
          {step === "intro" && <button className="primary" onClick={() => go("home")}>트리 보러 가기 <ArrowRight /></button>}
          {step === "home" && <div className="home-actions">
            {removed
              ? <p className="hung" role="status">삭제된 장식은 수정하거나 다시 등록할 수 없어요. 트리는 계속 둘러볼 수 있어요.</p>
              : hung
                ? <>
                  {editable && <button className="primary" onClick={() => beginEdit()}>내 장식 수정</button>}
                  <p className="hung" role="status">이 브라우저에서는 장식을 하나만 달 수 있어요. 트리는 계속 둘러볼 수 있어요.</p>
                </>
                : <button className="primary" onClick={begin}><Plus /> 내 장식 달기</button>}
            <div className="view-modes">
              <button className="secondary" aria-pressed={names} onClick={() => setNames(!names)}>
                {names ? "닉네임 숨기기" : "닉네임 함께 보기"}
              </button>
              <button className="secondary" onClick={() => setSolo(true)}>트리만 보기</button>
            </div>
          </div>}
          {step === "success" && <div className="flex gap-3">
            <button className="secondary" onClick={() => go("home")}>트리 둘러보기</button>
            <button className="primary" onClick={share}><Share2 /> 공유하기</button>
          </div>}
          {step === "choose" && <>
            <div className="panel">
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(shapes) as Shape[]).map(key => (
                  <button className="option" key={key} aria-pressed={shape === key} onClick={() => setDraft({ ...draft, shape: key })}>
                    {shape === key && <Check className="tick"/>}
                    <OrnamentIcon shape={key} color={color}/>{shapes[key]}
                  </button>
                ))}
              </div>
              <div className="swatches">
                {(Object.keys(colors) as Color[]).map(key => (
                  <button key={key} aria-label={colors[key].name} aria-pressed={color === key}
                    onClick={() => setDraft({ ...draft, color: key })} style={{ background: colors[key].hex }}>
                    {color === key && <Check/>}
                  </button>
                ))}
              </div>
            </div>
            <button className="primary" onClick={() => go("write")}>다음, 메모 쓰기 <ArrowRight/></button>
          </>}
          {step === "write" &&
            <form onSubmit={submit}>
              <div className="panel">
                <div className="chosen">
                  <OrnamentIcon {...draft} />
                  {colors[color].name} {shapes[shape]}
                  <button type="button" disabled={saving} onClick={() => go("choose")}>바꾸기</button>
                </div>
                <label htmlFor="nickname">닉네임 <span>{draft.nickname.length} / {limits.nickname}</span></label>
                <input id="nickname" value={draft.nickname} required maxLength={limits.nickname} placeholder="닉네임을 적어 주세요"
                  onChange={e => setDraft({ ...draft, nickname: e.target.value })} />
                <label htmlFor="memo">메모 <span>{draft.memo.length} / {limits.memo}</span></label>
                <textarea id="memo" value={draft.memo} required maxLength={limits.memo} placeholder="함께 나누고 싶은 마음을 적어 주세요"
                  onChange={e => setDraft({ ...draft, memo: e.target.value })} />
                <p className="privacy">닉네임과 메모는 트리를 보는 모두에게 공개돼요.</p>
              </div>
              <button className="primary" type="submit" disabled={!parseDraft(draft) || saving}>
                {saving ? (editing ? "장식을 고치고 있어요…" : "장식을 달고 있어요…") : editing ? "수정 저장" : "트리에 달기"}
              </button>
            </form>}
        </div>
      </section>
      {people &&
        <div className="drawer-root">
          <button className="drawer-backdrop" type="button" aria-label="남긴 사람들 닫기" onClick={() => setPeople(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="people-title">
            <div className="drawer-head">
              <h2 id="people-title">남긴 사람들</h2>
              <button className="round" type="button" aria-label="남긴 사람들 닫기" onClick={() => setPeople(false)}><X /></button>
            </div>
            <div className="drawer-body">
              {feed.length === 0
                ? <p className="feed-empty">아직 남겨진 장식이 없어요. 첫 장식을 달아 트리를 채워 주세요.</p>
                : <ol className="feed-list">
                  {feed.map(item => (
                    <li key={item.id}>
                      <button type="button" onClick={() => setOpened(item)}>
                        <OrnamentIcon {...item} />
                        <span>
                          <strong>{item.nickname}</strong>
                          <em>{colors[item.color].name} {shapes[item.shape]}</em>
                          <span className="feed-memo">{item.memo}</span>
                          <time dateTime={new Date(item.createdAt).toISOString()}>{formatDate.format(item.createdAt)} (KST)</time>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>}
              {feed.length < tree.total &&
                <button className="secondary" type="button" onClick={() => setFeedLimit(limit => limit + feedStep)}>더 보기</button>}
            </div>
          </aside>
        </div>}
      {solo &&
        <div className="solo-bar">
          <button className="secondary" type="button" aria-pressed={names} onClick={() => setNames(!names)}>
            {names ? "닉네임 숨기기" : "닉네임 함께 보기"}
          </button>
          <button className="secondary" type="button" onClick={share}><Share2 /> 공유하기</button>
          {festive && <button className="secondary" type="button" onClick={() => { void saveImage(); }}><Download /> 이미지로 저장</button>}
          <button className="solo-back" type="button" onClick={() => setSolo(false)}>돌아가기</button>
        </div>}
      {opened && <Note item={opened} hung={hung} mine={editable && opened.id === mine}
        close={() => setOpened(undefined)} start={begin} edit={() => beginEdit(opened)}/>}
      {(notice || offline) && <div className="toast" role="status">{notice || "트리에 다시 연결하고 있어요."}</div>}
    </main>
  );
}
