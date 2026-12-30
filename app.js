const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog");
let cn = localStorage.lang === "zh",
  page = 0,
  filter = 0,
  query = "",
  state,
  rev = 0,
  shared = false,
  busy = false,
  timer;
const t = (en, zh) => (cn ? zh : en);
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll(">", "&gt;");
const icon = (n) => icons[n] || "";
const btn = (label, action, cls = "", i = "") =>
  `<button type="button" class="${cls}" onclick="${action}">${icon(i)}${label}</button>`;
const names = ["Mochi", "Luna", "Shadow", "Ziggy", "Nala", "Milo"];
const places = () =>
  cn
    ? [
        "图书馆东门",
        "学生活动中心",
        "体育场",
        "樱花广场",
        "学生公寓 3 号楼",
        "学生食堂",
      ]
    : [
        "Library East Gate",
        "Student Center",
        "Sports Field",
        "Cherry Plaza",
        "Dormitory 3",
        "Dining Hall",
      ];
const types = () =>
  cn
    ? ["目击", "喂食", "清洁", "就诊", "疫苗接种", "领养回访"]
    : [
        "Sighting",
        "Feeding",
        "Cleaning",
        "Vet visit",
        "Vaccination",
        "Monthly update",
      ];
const stages = () =>
  cn
    ? ["资料审核", "家访", "签署协议", "已领养"]
    : ["Profile review", "Home visit", "Adoption agreement", "Adopted"];
const statuses = () =>
  cn
    ? ["在校", "可领养", "待寻找", "已领养"]
    : ["On campus", "Adoptable", "Unseen", "Adopted"];
const hour = 3600000;
function seed() {
  const events = [];
  const cats = names.map((name, id) => {
    const at = Date.now() - [0.2, 2, 99, 5, 7, 29][id] * hour;
    events.push(
      {
        id,
        at,
        type: [0, 1, 0, 2, 1, 0][id],
        place: id,
        by: ["Lin", "Alex", "Chen"][id % 3],
      },
      { id, at: at - 160 * hour, type: id === 5 ? 3 : 4, place: id, by: "Lin" },
    );
    return {
      name,
      img: [0, 1, 2, 5, 3, 4][id],
      age: [2, 1.5, 3, 2, 2.5, 1][id],
      sex: [1, 2, 1, 2, 2, 1][id],
      fixed: id !== 5,
      available: [1, 4].includes(id),
    };
  });
  return {
    cats,
    events: events.sort((a, b) => b.at - a.at),
    apps: [{ id: 4, by: "Jia", home: "BUPT", stage: 0 }],
    person: { name: "Alex", verified: true, campus: 0, home: 0, exp: 1 },
  };
}
const events = (id) => state.events.filter((e) => e.id === id);
const status = (id) =>
  state.apps.some((a) => a.id === id && a.stage === 3)
    ? 3
    : Date.now() - events(id)[0].at >= 72 * hour
      ? 2
      : state.cats[id].available
        ? 1
        : 0;
const tag = (id) =>
  `<span class="tag ${["", "adopt", "alert", ""][status(id)]}">${statuses()[status(id)]}</span>`;
const place = (e) =>
  esc(typeof e.place === "number" ? places()[e.place] : e.place);
const img = (c) =>
  typeof c.img === "number" ? "assets/" + c.img + ".webp" : safePhoto(c.img);
const safePhoto = (s) =>
  /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s) ? s : "";
const saved = () => JSON.parse(localStorage.favorites || "[]");
function ago(at) {
  let m = Math.floor((Date.now() - at) / 60000);
  return m < 1
    ? t("Just now", "刚刚")
    : m < 60
      ? t(m + " min ago", m + " 分钟前")
      : m < 1440
        ? t(Math.floor(m / 60) + " hr ago", Math.floor(m / 60) + " 小时前")
        : t(Math.floor(m / 1440) + " days ago", Math.floor(m / 1440) + " 天前");
}
function toast(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3000);
}
function go(n, f = 0) {
  page = n;
  filter = f;
  query = "";
  modal.close();
  render();
  scrollTo(0, 0);
}
function language() {
  cn = !cn;
  localStorage.lang = cn ? "zh" : "en";
  render();
}
async function phoneLinks() {
  const title = t("Open on phone", "手机扫码打开");
  try {
    const links = await (await fetch("/phone-links")).json();
    if (!links.length) throw Error();
    show(
      title,
      "<p>" +
        t(
          "Connect both devices to the same Wi-Fi, then scan with your phone camera. Close this window to resume updates.",
          "手机和电脑连接同一 Wi-Fi，用手机相机扫码。关闭此窗口后继续同步。",
        ) +
        "</p>" +
        links
          .map(
            ({ url, image }) =>
              `<div style="text-align:center;margin:14px auto"><img style="width:264px;max-width:100%;display:block;margin:auto" src="${esc(image)}" alt="QR"><code>${esc(url)}</code></div>`,
          )
          .join(""),
    );
  } catch {
    show(
      title,
      t(
        "Check your computer’s Wi-Fi connection and try again.",
        "请检查电脑的 Wi-Fi 连接后重试。",
      ),
    );
  }
}
function render() {
  document.documentElement.lang = cn ? "zh-CN" : "en";
  const nav = cn
    ? ["首页", "猫咪档案", "照护动态", "领养"]
    : ["Home", "Cat profiles", "Activity", "Adoption"];
  $("header").innerHTML =
    `<div class="bar">${btn("PawPal", "go(0)", "brand", "paw-print")}<nav>${nav.map((n, i) => btn(n, "go(" + i + ")", page === i ? "active" : "", ["house", "cat", "history", "heart"][i])).join("")}</nav><div class="line">${shared && ["localhost", "127.0.0.1"].includes(location.hostname) ? btn(t("Phone QR", "手机扫码"), "phoneLinks()", "phone-link") : ""}${btn(t("中文", "EN"), "language()")}<span title="${t("Alerts", "提醒")}">${btn("", "alerts()", state.cats.some((_, i) => status(i) === 2) ? "round dot" : "round", "bell")}</span>${btn(esc(state.person.name.slice(0, 2).toUpperCase()), "profile()", "avatar")}</div></div>`;
  const reportBtn = btn(
    t("Report a sighting", "上报目击"),
    "report()",
    "primary",
    "camera",
  );
  if (page < 2) {
    main.innerHTML =
      (page === 0
        ? `<section class="hero"><div class="eyebrow">${icon("map-pin")}${t("BUPT · Campus cat care", "北京邮电大学 · 校园猫咪关爱计划")}</div><h1>${t("Meet the campus cats", "认识校园里的猫咪")}</h1><p>${t("Spotted a cat? Share a photo and help us keep track.", "遇到猫咪了？分享照片，让大家知道它在哪里。")}</p>${reportBtn}</section>`
        : `<div class="row page" style="max-width:none"><h2>${nav[1]}</h2>${btn(t("Register a cat", "登记新猫"), "report(-1)", "primary", "plus")}</div>`) +
      `<div class="row heading"><h2>${t("Campus cats", "校园猫咪")} <span class="count">${state.cats.length}</span></h2><div class="search">${icon("search")}<input type="search" value="${esc(query)}" placeholder="${t("Search cats or places", "搜索猫咪或地点")}" oninput="query=this.value;cards()"></div></div><div class="filters"></div><div class="grid"></div>`;
    cards();
  } else if (page === 2)
    main.innerHTML = `<section class="page"><div class="row"><h2>${t("Recent activity", "照护动态")}</h2>${btn(t("Add record", "添加记录"), "report(0,1)", "primary", "plus")}</div>${state.events.map(entry).join("")}</section>`;
  else
    main.innerHTML = `<section class="page"><h2>${t("Adoption applications", "领养申请")}</h2>${state.apps.map((a, i) => `<div class="panel"><div class="line"><img src="${img(state.cats[a.id])}"><div class="grow"><h3>${esc(state.cats[a.id].name)}</h3>${esc(a.by)} · ${esc(a.home)}</div><span class="tag">${stages()[a.stage]}</span></div><hr><div class="actions">${btn(t("View profile", "查看档案"), "detail(" + a.id + ")", "secondary")}${a.stage === 3 ? btn(t("Monthly update", "月度回访"), "report(" + a.id + ",5)", "primary") : btn([t("Approve profile", "通过审核"), t("Confirm home visit", "确认家访完成"), t("Confirm agreement", "确认已签约")][a.stage], "advance(" + i + ")", "primary")}</div></div>`).join("")}<h2>${t("Looking for a home", "等待领养")}</h2>${state.cats.map((c, i) => (status(i) === 1 && !state.apps.some((a) => a.id === i) ? summary(i) : "")).join("") || empty()}</section>`;
}
const empty = () =>
  '<p class="empty">' + t("Nothing here yet.", "暂无记录。") + "</p>";
function cards() {
  $(".filters").innerHTML = [
    t("All cats", "全部"),
    ...statuses().slice(0, 3),
    t("Saved", "我的收藏"),
  ]
    .map((s, i) =>
      btn(
        s,
        "filter=" + i + ";cards()",
        filter === i ? "active" : "",
        i === 4 ? "heart" : "",
      ),
    )
    .join("");
  $(".grid").innerHTML =
    state.cats
      .map((c, i) => {
        const e = events(i)[0],
          fav = saved().includes(i);
        if (
          (filter && !(filter === 4 ? fav : status(i) === filter - 1)) ||
          !(c.name + " " + place(e))
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        )
          return "";
        return `<article class="card"><div class="portrait" style="background:${["#fcf1e4", "#f2edf7", "#eaf3ef", "#fcf0dd", "#faf2e9", "#f2f2ef"][i % 6]}"><img class="${typeof c.img === "number" ? "" : "photo"}" src="${img(c)}">${btn("", "favorite(" + i + ")", "save " + (fav ? "saved" : ""), "heart")}</div><div class="info"><div class="row">${btn(esc(c.name), "detail(" + i + ")")}${tag(i)}</div><div class="meta">${icon("map-pin")}${place(e)}</div><div class="meta">${icon("clock")}${ago(e.at)}</div></div></article>`;
      })
      .join("") || empty();
  document
    .querySelectorAll(".save")
    .forEach((b) => (b.ariaLabel = t("Toggle favorite", "切换收藏")));
}
function favorite(i) {
  let f = saved();
  localStorage.favorites = JSON.stringify(
    f.includes(i) ? f.filter((n) => n !== i) : [...f, i],
  );
  cards();
}
function summary(i) {
  return `<div class="panel line"><img src="${img(state.cats[i])}"><div class="grow"><b>${esc(state.cats[i].name)}</b><p>${place(events(i)[0])} · ${ago(events(i)[0].at)}</p></div>${btn(t("View", "查看"), "detail(" + i + ")", "secondary")}</div>`;
}
function entry(e) {
  const c = state.cats[e.id];
  return `<article class="panel"><div class="line"><img src="${img(c)}"><div class="grow"><b>${esc(c.name)} · ${types()[e.type]}</b><p>${place(e)}</p><small>${esc(e.by)} · ${ago(e.at)}</small><div>${esc(e.note)}</div></div>${!modal.open ? btn("", "detail(" + e.id + ")", "", "arrow-right") : ""}</div>${e.photo ? '<img class="evidence" style="width:100%;height:auto;object-fit:contain;margin-top:12px" src="' + safePhoto(e.photo) + '">' : ""}</article>`;
}
function show(title, body) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2>${btn("", "modal.close()", "round", "x")}</div>${body}<p class="error"></p>`;
  modal.showModal();
  modal.scrollTop = 0;
}
function alerts() {
  show(
    t("Unseen for 72+ hours", "超过 72 小时未出现"),
    state.cats.map((c, i) => (status(i) === 2 ? summary(i) : "")).join("") ||
      empty(),
  );
}
function detail(i) {
  const c = state.cats[i],
    list = events(i);
  show(
    esc(c.name),
    `<div class="line"><img class="thumb" src="${img(c)}">${tag(i)}<div>${[t("Unknown", "未知"), t("Male", "公"), t("Female", "母")][c.sex]} · ${c.age ? c.age + t(" years", " 岁") : t("Age unknown", "年龄未知")}<p>${esc(c.breed || t("Domestic shorthair", "中华田园猫"))}</p></div></div><p>${c.fixed ? t("Neutered", "已绝育") : t("Neutering unconfirmed", "绝育待确认")} · ${list.some((e) => e.type === 4) ? t("Vaccinated", "已接种疫苗") : t("No vaccine record", "暂无疫苗记录")}</p>${btn(t("Add a record", "添加记录"), "report(" + i + ")", "primary", "plus")}${status(i) === 1 && !state.apps.some((a) => a.id === i) ? btn(t("Apply to adopt", "申请领养"), "applyFor(" + i + ")", "primary", "heart") : ""}<hr><h3>${t("Care timeline", "照护时间线")}</h3>${list.map(entry).join("")}`,
  );
}
const field = (label, n, v = "", required = true) =>
  `<label>${label}<input name="${n}" maxlength="80" value="${esc(v)}" ${required ? 'required pattern=".*\\S.*"' : ""}></label>`;
const select = (label, n, values, v = 0) =>
  `<label>${label}<select name="${n}">${values.map((s, i) => `<option value="${i}" ${v === i ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>`;
const check = (label, n, required = false) =>
  `<label><input type="checkbox" name="${n}" ${required ? "required" : ""}>${label}</label>`;
const form = (body, label) =>
  `<form>${body}<button class="primary">${label}</button></form>`;
function submit(fn) {
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const data = Object.fromEntries(new FormData(f));
    try {
      await fn(data);
    } catch (err) {
      $(".error").textContent = err.message;
    }
  };
}
function report(i = 0, type = 0) {
  const p = state.person;
  if (!p.verified)
    return show(
      t("Verification needed", "需要认证"),
      btn(
        t("Review caregiver profile", "审核照护者资料"),
        "profile()",
        "primary",
      ),
    );
  const newCat = t("New cat", "新猫咪");
  show(
    t("Add a record", "添加记录"),
    form(
      `
<label class="upload"><input type="file" accept="image/*" id="file"><span id="preview">${icon("camera")} ${t("Take or upload a photo", "拍照或上传图片")}</span></label>
${select(t("Cat", "猫咪"), "cat", [newCat, ...state.cats.map((c) => c.name)], i + 1)}
<fieldset style="border:none;padding:0;margin:0">${field(t("Name or nickname", "名字或临时昵称"), "name")}${field(t("Breed (optional)", "品种（选填）"), "breed", "", false)}<label>${t("Age in years", "年龄（岁）")}<input type="number" name="age" min="0" max="40" step=".1"></label>${select(t("Sex", "性别"), "sex", cn ? ["未知", "公", "母"] : ["Unknown", "Male", "Female"])}${check(t("Neutered", "已绝育"), "fixed")}${check(t("Available for adoption", "可领养"), "available")}</fieldset>
${select(t("Record type", "记录类型"), "type", type === 5 ? types() : types().slice(0, 5), type)}
${field(t("Location", "地点"), "place")}<label>${t("Notes (optional)", "备注（选填）")}<textarea maxlength="500" name="note" rows="2"></textarea></label>`,
      t("Submit record", "提交记录"),
    ),
  );
  const f = $("form"),
    cat = f.elements.cat,
    fs = $("fieldset");
  cat.onchange = () => {
    fs.disabled = fs.hidden = cat.value !== "0";
    $("#file").required = !fs.hidden;
  };
  cat.onchange();
  if (type === 5) {
    cat.disabled = true;
    f.elements.type.disabled = true;
  }
  let photo = "";
  $("#file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const b = f.querySelector("button");
    b.disabled = true;
    try {
      const im = new Image();
      im.src = URL.createObjectURL(file);
      try {
        await im.decode();
      } finally {
        URL.revokeObjectURL(im.src);
      }
      const scale = Math.min(1, 960 / Math.max(im.width, im.height)),
        canvas = document.createElement("canvas");
      canvas.width = im.width * scale;
      canvas.height = im.height * scale;
      canvas.getContext("2d").drawImage(im, 0, 0, canvas.width, canvas.height);
      photo = canvas.toDataURL("image/jpeg", 0.78);
      f.querySelector("#preview").innerHTML = '<img src="' + photo + '">';
    } catch {
      photo = "";
      e.target.value = "";
      f.querySelector("#preview").textContent = t(
        "Try a JPEG or PNG",
        "请尝试 JPEG 或 PNG 图片",
      );
    } finally {
      b.disabled = false;
    }
  };
  submit((d) => {
    let id = type === 5 ? i : Number(d.cat) - 1;
    if (id < 0 && !photo) throw Error(t("Please add a photo", "请添加照片"));
    return save((s) => {
      if (id < 0) {
        id = s.cats.length;
        s.cats.push({
          name: d.name.trim(),
          img: photo,
          age: d.age,
          breed: d.breed,
          sex: +d.sex,
          fixed: !!d.fixed,
          available: !!d.available,
        });
      }
      s.events.unshift({
        id,
        place: d.place.trim(),
        note: d.note,
        at: Date.now(),
        by: p.name,
        type: type === 5 ? 5 : +d.type,
        photo,
      });
    }, 2);
  });
}
function applyFor(i) {
  show(
    t("Adopt ", "申请领养 ") + esc(state.cats[i].name),
    form(
      field(t("Applicant", "申请人"), "by", state.person.name) +
        field(
          t("Housing and cat care experience", "居住条件与养猫经验"),
          "home",
        ) +
        [
          t("I have stable housing.", "我有稳定的住所。"),
          t("Everyone at home agrees.", "家人或室友均同意。"),
          t(
            "I agree to monthly updates and long-term care.",
            "我愿意每月回访并长期照护。",
          ),
        ]
          .map((x, i) => check(x, "c" + i, true))
          .join(""),
      t("Send application", "提交申请"),
    ),
  );
  submit((d) =>
    save((s) => s.apps.unshift({ id: i, stage: 0, by: d.by, home: d.home }), 3),
  );
}
function advance(i) {
  show(
    stages()[state.apps[i].stage],
    btn(
      t("Confirm and continue", "确认并继续"),
      "save(s=>s.apps[" + i + "].stage++,3)",
      "primary",
    ),
  );
}
function profile() {
  const p = state.person;
  show(
    t("Caregiver profile", "照护者资料"),
    `<p>${p.verified ? t("Verified", "已认证") : t("Pending review", "待审核")} · ${t("Trust score", "信用分")} ${Math.min(100, 80 + state.events.filter((e) => e.by === p.name).length)}</p>` +
      form(
        field(t("Name", "姓名"), "name", p.name) +
          select(
            t("Campus", "校区"),
            "campus",
            cn ? ["西土城", "沙河"] : ["Xitucheng", "Shahe"],
            p.campus,
          ) +
          select(
            t("Housing", "居住条件"),
            "home",
            cn ? ["宿舍", "校外住所"] : ["Dormitory", "Off campus"],
            p.home,
          ) +
          select(
            t("Cat care experience", "照护经验"),
            "exp",
            cn ? ["新手", "有经验"] : ["Beginner", "Experienced"],
            p.exp,
          ),
        t("Submit for review", "提交审核"),
      ) +
      (!p.verified
        ? btn(
            t("Demo admin · Verify", "模拟管理员 · 通过认证"),
            "save(s=>s.person.verified=true)",
            "primary",
          )
        : "") +
      "<hr><p>" +
      (shared ? t("Shared demo", "共享演示") : t("Local demo", "单机演示")) +
      "</p>" +
      btn(t("Reset demo data", "重置演示数据"), "resetDemo()", "secondary"),
  );
  submit((d) =>
    save(
      (s) =>
        (s.person = {
          name: d.name.trim(),
          verified: false,
          campus: +d.campus,
          home: +d.home,
          exp: +d.exp,
        }),
    ),
  );
}
function resetDemo() {
  show(
    t("Reset all demo records?", "重置所有演示记录？"),
    btn(t("Confirm reset", "确认重置"), "save(()=>{},0,true)", "primary"),
  );
}
async function save(change, next = page, reset = false) {
  if (busy) return;
  busy = true;
  try {
    const copy = reset ? seed() : JSON.parse(JSON.stringify(state));
    change(copy);
    if (shared) {
      const r = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rev, state: copy }),
      });
      if (r.status === 409) {
        modal.close();
        await sync();
        toast(t("Data changed. Please try again.", "数据已更新，请重试。"));
        return;
      }
      if (!r.ok) throw Error();
      rev = (await r.json()).rev;
    } else localStorage.pawpal = JSON.stringify(copy);
    state = copy;
    if (reset) localStorage.removeItem("favorites");
    go(next);
    toast(t("Saved successfully", "保存成功"));
  } catch {
    $(".error").textContent = t(
      "Could not save. Check connection or storage.",
      "保存失败，请检查连接或存储空间。",
    );
  } finally {
    busy = false;
  }
}
async function sync() {
  const r = await fetch("/api", {
    headers: { "X-Revision": String(state ? rev : -1) },
  });
  if (r.status === 204) return;
  if (!r.ok) throw Error();
  const data = await r.json();
  if (modal.open || (data.rev <= rev && state)) return;
  shared = true;
  rev = data.rev;
  state = data.state || seed();
  if (!data.state) {
    const init = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rev, state }),
    });
    if (init.status === 409) return sync();
    if (init.ok) rev = (await init.json()).rev;
  }
  render();
}
async function start() {
  if (location.protocol !== "file:") {
    try {
      await sync();
      setInterval(() => {
        if (!busy && !modal.open && !document.hidden && !$("input:focus"))
          sync().catch(() => {});
      }, 2500);
      return;
    } catch {}
  }
  state = JSON.parse(localStorage.pawpal || "null") || seed();
  if (!localStorage.pawpal) localStorage.pawpal = JSON.stringify(state);
  render();
}
start();
