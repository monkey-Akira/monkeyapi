window.mountMonkeyLottery = function (api, uid, isRoot, updateQuota, money) {
  if (!money) return () => {}; // A cached console needs a reload before using the new units.
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;inset:0 auto auto 0;width:0;height:0;z-index:9999";
  document.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
*{box-sizing:border-box}body{margin:0;color:#202d32;font:15px system-ui,"Microsoft YaHei",sans-serif;background:#f7f9fa}button,input,select{font:inherit;color:inherit}button{cursor:pointer;background:none;border:0}button:disabled{cursor:default}button:hover:not(:disabled){filter:brightness(1.1)}button:focus-visible{outline:3px solid #3bcac1}[hidden]{display:none!important}#layer{position:fixed;inset:0;overflow:hidden;background:radial-gradient(ellipse at 50% 52%,#044736bf,#001421ec 82%);backdrop-filter:blur(3px);color:#fff4ce}#sky,#custom{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none}.stage{position:absolute;top:50%;left:50%;width:680px;height:660px;transform:translate(-50%,-50%) scale(var(--scale,1));text-align:center;filter:drop-shadow(0 20px 25px #00161588)}.tools{position:absolute;display:flex;right:20px;top:18px;gap:10px;z-index:3}.tools button,.preview{background:#0b292ecc;border:1px solid #ffffff42;border-radius:24px;padding:9px 15px;color:white;font-size:14px}.tools button:last-child{font-size:21px;line-height:18px}.preview{position:absolute;left:20px;top:18px;color:#f6da9f;pointer-events:none}
.cab{position:absolute;top:197px;left:31px;width:618px;height:406px;border-radius:54px;background:linear-gradient(#157660,#023e37 70%,#002e29);border:4px solid #f8ce67;box-shadow:0 0 0 4px #844416,0 0 0 7px #ffdc80,0 12px #9b521b,0 20px #412412,inset 0 4px 0 #6ec597,inset 0 -10px #001e1a}.panel{position:absolute;inset:38px 24px auto;height:203px;border-radius:29px;padding:9px;background:linear-gradient(#fff5b5,#c9871a 40%,#8c4b12 67%,#ffdb64);box-shadow:0 6px 0 #042620,0 0 0 3px #462512}.reels{height:100%;display:flex;overflow:hidden;border-radius:20px;background:#502709;gap:4px;border:4px solid #48240d;position:relative}.reel{flex:1;overflow:hidden;position:relative;background:linear-gradient(90deg,#efd8a1,#fffae8 15% 85%,#e9ce94)}.strip{position:absolute;width:100%;top:calc(50% - 59px);will-change:transform}.strip svg{display:block;height:118px;width:100%;padding:6px;filter:drop-shadow(0 4px 1px #99511b38)}.reels:after{content:"";position:absolute;inset:0;background:linear-gradient(#4e260ba8,transparent 25% 74%,#4e260ba8);box-shadow:inset 0 2px 8px #381501;pointer-events:none}.panel:before,.panel:after{content:"";position:absolute;top:88px;border:15px solid transparent;border-left:19px solid #ff5537;left:-7px;z-index:2;filter:drop-shadow(0 2px 1px #762311)}.panel:after{left:auto;right:-7px;transform:rotate(180deg)}
#go{position:absolute;top:296px;left:116px;width:378px;height:72px;border-radius:42px;background:linear-gradient(#fffcac,#ffca42 49%,#ffad18 51%,#ffcf48);box-shadow:0 6px 0 #ac5107,0 10px 0 #49210e,0 11px 0 4px #032b22,inset 0 0 0 4px #ffe999,0 0 24px #ffce4244;color:#6d2808;font-size:28px;font-weight:1000;letter-spacing:4px;text-shadow:0 1px #fffac2}#go:active,#go:disabled{transform:translateY(5px);box-shadow:0 4px #924010,inset 0 0 0 4px #fff09a}#hint{position:absolute;top:256px;width:100%;font-size:17px;letter-spacing:2px;font-weight:600;color:#fff2bd}.bulb{position:absolute;width:12px;height:12px;border-radius:50%;background:#a86d29;box-shadow:0 2px 0 #562809;animation:chase 1s linear infinite}.running .bulb{animation-duration:.42s}@keyframes chase{0%,38%{background:#fffde1;box-shadow:0 0 5px 2px #fff177,0 0 14px 5px #ffab25}55%,95%{background:#e29a36;box-shadow:0 0 2px #ffb226}}
.sign{position:absolute;left:82px;top:104px;width:516px;height:128px;filter:drop-shadow(0 6px 1px #00291e99)}#title{position:absolute;top:30px;left:0;width:100%;font-size:49px;line-height:66px;letter-spacing:4px;font-weight:1000;color:#fff7bd;text-shadow:0 3px #d77821,0 6px #74200b,0 7px 4px #631b15;transform:rotate(-2deg)}.mascot{position:absolute;width:219px;height:171px;left:230px;top:-14px;transform-origin:50% 90%;animation:bob 3s ease-in-out infinite}@keyframes bob{50%{transform:rotate(4deg) translateY(-5px)}}.leaf{position:absolute;width:252px;height:225px;top:30px;left:-15px}.mirror{left:auto;right:-15px;transform:scaleX(-1)}.foot{position:absolute;bottom:0;width:100%;display:flex;justify-content:center;gap:25px;align-items:center;font-size:16px}.foot button{color:white}.foot span{color:#ffe58b}.lever{position:absolute;left:632px;top:249px;width:120px;height:320px;overflow:visible;z-index:2;cursor:grab;touch-action:none;user-select:none;pointer-events:none}.lever>g{pointer-events:visiblePainted}.lever.held{cursor:grabbing}.lever,.lever *{-webkit-tap-highlight-color:transparent}.lever:focus,.lever:active{outline:none;box-shadow:none}.lever:focus-visible:not(.held) #grip34{filter:drop-shadow(0 0 4px #ffbf24) drop-shadow(0 0 8px #ffe189)}
dialog{color:#153532;background:#fffcf2;border:0;border-radius:24px;padding:26px;width:min(410px,92vw);box-shadow:0 22px 90px #0006}dialog::backdrop{background:#001c29a6}dialog h2{margin:0 0 15px}dialog p,small{font-size:13px;line-height:1.7;color:#52675f}label{display:block;margin:14px 0;font-weight:600}input,select,#info button{width:100%;padding:10px;border-radius:10px;border:1px solid #cedacf;background:white;margin-top:6px}dialog button.primary{background:#07614e;color:white;font-weight:bold}#info .x{float:right;width:32px;padding:4px;margin:0}#win{position:absolute;inset:41px 27px auto;height:197px;border-radius:25px;background:radial-gradient(ellipse,#fffef3,#ffecb0);border:6px double #af6211;z-index:2;color:#8c4112;font-weight:900;font-size:25px;padding:22px;animation:pop .45s cubic-bezier(.2,1.6,.4,1)}#win b{display:block;color:#c43c19;font-size:58px;line-height:1.18}#win small{color:#844015;font-weight:500}@keyframes pop{from{transform:scale(.5);opacity:0}}.hit{animation:hit .38s ease-out}@keyframes hit{0%{background:#fff39d;box-shadow:inset 0 0 35px #ffae19}}#note{position:absolute;bottom:3%;text-align:center;width:100%;font-size:13px}#sample{color:#176553;font-size:13px}#history{line-height:2}
@media(max-width:650px){.preview{display:none}.tools{right:12px;top:12px}.tools button{font-size:13px;padding:8px 12px}nav{display:none}.stage{top:51%}}

:host{font:15px system-ui,"Microsoft YaHei",sans-serif}
#layer{margin:0;padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;border-radius:0;box-shadow:none}
#layer::backdrop{background:transparent}
#entry{position:fixed;right:18px;bottom:90px;color:#fff6d8;background:#075345;border:2px solid #ffce65;padding:11px 16px;border-radius:30px;box-shadow:0 4px 15px #0003}
#info{width:min(640px,94vw);max-height:85dvh;overflow:auto}
#history .line{display:flex;justify-content:space-between;gap:8px;padding:8px;border-bottom:1px solid #dfdbca}
#title{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#win b{font-size:36px;overflow-wrap:anywhere}
@media(prefers-reduced-motion:reduce){#layer *{animation:none!important}}
</style><button hidden id="entry">🍌 分香蕉 · <span id="bubble"></span></button><svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fffbb9"/><stop offset=".47" stop-color="#ffd83a"/><stop offset="1" stop-color="#ef8506"/></linearGradient>
<linearGradient id="red" x2=".2" y2="1"><stop stop-color="#ff8660"/><stop offset=".48" stop-color="#ff3f28"/><stop offset="1" stop-color="#a3081b"/></linearGradient>
<linearGradient id="jade" x2=".9" y2="1"><stop stop-color="#a8e762"/><stop offset=".45" stop-color="#29ae68"/><stop offset="1" stop-color="#005249"/></linearGradient>
<symbol id="ape" viewBox="0 0 120 110"><g stroke="#4b2111" stroke-width="4" stroke-linejoin="round"><g fill="#ef9965"><circle cx="18" cy="61" r="15"/><circle cx="102" cy="61" r="15"/></g><path fill="#91451c" d="M17 63Q12 22 48 17L39 7Q57 6 65 14L70 4Q80 7 83 20Q113 33 102 74Q98 103 58 104Q14 100 17 63Z"/><path fill="#ffcc89" stroke-width="2.7" d="M60 40C30 14 17 53 29 66C12 92 52 103 71 99Q104 94 92 66C105 43 80 20 60 40Z"/><path d="M34 58Q41 48 48 57" fill="none" stroke-linecap="round"/><ellipse fill="#32140d" cx="78" cy="54" rx="5" ry="8"/><path d="M39 73Q59 82 83 69Q78 93 60 93Q44 93 39 73Z" fill="#521910" stroke-width="2.5"/></g><path d="M48 86Q58 79 71 86Q61 96 48 86" fill="#ff6a64"/><ellipse cx="60" cy="65" rx="6" ry="3.2" fill="#602a16"/><circle cx="79" cy="51" r="2.7" fill="white"/><g fill="#ff8b60"><ellipse cx="37" cy="65" rx="7" ry="4"/><ellipse cx="85" cy="64" rx="7" ry="4"/></g></symbol>
<symbol id="banana" viewBox="0 0 100 100"><g stroke="#864008" stroke-width="4" stroke-linejoin="round" fill="url(#gold)"><path d="M16 48Q53 74 69 22L68 12 79 10 82 24Q96 84 36 84Q16 81 9 59Z"/><path d="M10 55Q63 80 74 25Q76 84 34 83Q13 79 10 55Z"/><path d="M15 49Q49 70 65 31" stroke="#fff3a3" fill="none"/></g><path d="M67 11L78 8" stroke="#553119" stroke-width="7"/></symbol>
<symbol id="cherry" viewBox="0 0 100 100"><path d="M27 68Q58 42 56 14L72 61" stroke="#36561a" stroke-width="6" fill="none"/><path d="M56 17Q25 4 16 34Q46 40 56 17" fill="url(#jade)" stroke="#185635" stroke-width="3"/><g fill="url(#red)" stroke="#850c20" stroke-width="4"><circle cx="28" cy="68" r="22"/><circle cx="71" cy="63" r="22"/></g><path d="M14 66Q16 56 24 56M58 61Q61 52 68 51" fill="none" stroke="#ffded0" stroke-width="6" stroke-linecap="round"/></symbol>
<symbol id="gem" viewBox="0 0 100 100"><path fill="#14c5f0" stroke="#064a87" stroke-width="5" stroke-linejoin="round" d="M7 38L25 15H76L94 38 50 88Z"/><path fill="#a8ffff" d="M9 38L25 18 34 38 50 17 67 38 76 18 91 38Z"/><path fill="#0975da" d="M10 39H33L50 84 67 39H91L50 85Z"/><path fill="#fff" d="M25 14L29 29 42 33 29 36 25 50 21 36 8 33 21 29Z"/></symbol>
<symbol id="coin" viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" fill="url(#gold)" stroke="#a94e08" stroke-width="4"/><circle cx="50" cy="50" r="34" fill="#ffb619" stroke="#ffe981" stroke-width="5"/><path d="M50 20 59 39 80 42 65 57 68 78 50 68 31 78 35 57 20 42 41 39Z" fill="url(#gold)" stroke="#c66a00" stroke-width="3"/></symbol>
<symbol id="seven" viewBox="0 0 100 100"><path d="M13 11H88V30Q61 55 60 91H28Q33 61 59 34H34L31 43H12Z" stroke="#862018" fill="url(#red)" stroke-width="5" stroke-linejoin="round"/><path d="M21 33V19H79" fill="none" stroke="#ffce9d" stroke-width="5"/></symbol>
<symbol id="palm" viewBox="0 0 250 220"><g fill="url(#jade)" stroke="#053f32" stroke-width="3"><path d="M210 219Q123 171 101 136L60 129 87 124 45 102 31 78 70 94 24 57 13 20Q65 23 93 57L102 91 105 64 136 94 139 134 147 111Q175 137 210 219Z"/><path d="M158 216Q135 142 70 142L84 161 47 147Q18 150 3 173L43 169 21 184Q46 209 76 196L90 181 85 201Z"/><path d="M193 190Q156 164 144 91L156 95 137 68 150 15Q180 36 186 71L175 96 192 86Q204 116 193 190Z"/></g><path d="M177 181L29 36M153 203Q96 163 18 170M186 166L153 32" fill="none" stroke="#b9e976" stroke-width="3" opacity=".55"/></symbol>
</defs></svg><dialog id="layer" aria-labelledby="title"><iframe id="custom" tabindex="-1" aria-hidden="true" sandbox="" hidden></iframe><canvas id="sky"></canvas>
<div class="tools"><button id="sound">声音 开</button><button id="close" aria-label="关闭抽奖">×</button></div>
<div class="stage"><svg class="leaf"><use href="#palm"/></svg><svg class="leaf mirror"><use href="#palm"/></svg>
<svg class="lever" id="lever" viewBox="0 0 120 320" role="button" aria-label="拉动摇杆抽奖" tabindex="0">
<defs>
<linearGradient id="brass34"><stop stop-color="#713013"/><stop offset=".18" stop-color="#ef9835"/><stop offset=".36" stop-color="#fff9bd"/><stop offset=".52" stop-color="#ffcf5c"/><stop offset=".83" stop-color="#ac510d"/><stop offset="1" stop-color="#ffbf48"/></linearGradient>
<linearGradient id="hub34" x2="0" y2="1"><stop stop-color="#fff8ad"/><stop offset=".18" stop-color="#ffbf47"/><stop offset=".55" stop-color="#9c4810"/><stop offset=".88" stop-color="#57200b"/><stop offset="1" stop-color="#e48b27"/></linearGradient>
<radialGradient id="ruby34" cx=".34" cy=".23" r=".8"><stop stop-color="#ffac71"/><stop offset=".27" stop-color="#ff5035"/><stop offset=".6" stop-color="#e51520"/><stop offset=".87" stop-color="#8f0319"/><stop offset="1" stop-color="#480819"/></radialGradient>
</defs>
<g transform="translate(40 165)" stroke="#52220c" stroke-width="2">
<rect x="-30" y="-33" width="22" height="66" rx="6" fill="url(#hub34)"/>
<rect x="-22" y="-26" width="38" height="52" rx="8" fill="url(#hub34)"/>
<circle r="24" fill="url(#hub34)"/><circle r="18" fill="#291710" stroke="#f8b94e"/>
<g id="arm34"><rect id="shaft34" x="-7" y="-132" width="14" height="132" fill="url(#brass34)" rx="5"/>
<g id="neck34" transform="translate(0 -132)" fill="url(#brass34)"><path d="M-14 15H14L9 37H-9Z"/><rect x="-12" y="32" width="24" height="6" rx="3"/></g></g>
<circle r="13" fill="url(#hub34)"/><path id="bolt34" d="M-6 0H6" stroke-width="4" stroke-linecap="round"/>
<g id="grip34" transform="translate(0 -132)" stroke="none"><circle r="27" cy="3" fill="#321120" opacity=".36"/><circle r="26" fill="url(#ruby34)" stroke="#65101a" stroke-width="2"/><path d="M-21 -9Q-10 -31 12 -19" fill="none" stroke="#ffdbc1" stroke-width="1.6"/><ellipse cx="-9" cy="-13" rx="9" ry="4.6" transform="rotate(-29 -9 -13)" fill="#fff5dc"/><circle cx="3" cy="-17" r="2.5" fill="#fff"/><path d="M-15 16Q2 30 18 11" fill="none" stroke="#ff6040" stroke-width="2" opacity=".7"/><circle r="35" fill="transparent" pointer-events="all"/></g></g></svg>
<div class="cab" id="cab"><div class="panel"><div class="reels" id="reels"></div></div><div id="hint" aria-live="polite">五格凑齐，猴子掏底！</div><button id="go">猴子，分香蕉！</button><div id="win" role="status" hidden></div></div>
<svg class="mascot" viewBox="0 0 200 160"><use href="#ape" x="14" y="5" width="172" height="149"/><path d="M61 36L45 6 69 15 78 0 93 16 113 5 104 35Z" fill="url(#gold)" stroke="#74320c" stroke-width="3" transform="rotate(-14 79 20)"/><path fill="#fd5040" d="M75 22L80 14 86 22 80 29Z"/></svg>
<div class="sign"><svg width="100%" height="100%" viewBox="0 0 516 128"><path id="plate" d="M6 31Q250 -20 510 25L488 69 505 110Q253 90 14 118L30 76Z" fill="url(#red)" stroke="#803406" stroke-width="12" stroke-linejoin="round"/><use href="#plate" style="stroke:none"/><path d="M6 31Q250 -20 510 25L488 69 505 110Q253 90 14 118L30 76Z" fill="none" stroke="url(#gold)" stroke-width="7" stroke-linejoin="round"/><g fill="#fff7a9"><path id="spark" d="M60 42L65 62 81 67 65 72 60 91 55 72 39 67 55 62Z"/><use href="#spark" x="394"/></g></svg><div id="title">猴山分香蕉大会</div></div>
<div class="foot"><button id="rules">奖项说明</button><span id="left"></span><button id="records">我的记录</button></div></div>
</dialog><dialog id="info"><button class="x" aria-label="关闭">×</button><h2 id="heading"></h2><div id="history"></div></dialog>`;

  const names=["参与奖","四等奖","三等奖","二等奖","一等奖","特等奖"];
  const patterns=["各不相同","一对","两对","三个相同","四个相同","五个相同"];
  const $=s=>root.querySelector(s),fmt=n=>safe(money.format(n));
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy=false;
  const btn=$("#go"),lever=$("#lever");
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function show(title,content){
    $("#heading").textContent=title;
    $("#history").innerHTML=content;
    resultBox.showModal();resultBox.scrollTop=0;
  }
  const eventBox=$("#layer"),resultBox=$("#info"),entry=$("#entry");
  $("#info .x").onclick=()=>resultBox.close();
  let revision = 0,
    snapshot = null,
    closed = false,
    refreshing = false,
    shown = 0,
    timer;
  const request = async (path, body) => {
    const { data } = body ? await api.post(path, body) : await api.get(path);
    if (!data.success) throw Error(data.message);
    return data.data;
  };
  const safe = (x) =>
    String(x).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );

  const machine=setupMachine();
  function render(){
    const left=snapshot?.left||0;
    $("#left").textContent="剩余 "+left+" 次";
    $("#bubble").textContent=left;
    entry.hidden=!left||eventBox.open;
    btn.textContent=busy?"抽奖中":!left?"本期已抽完":snapshot.wins.length?"再薅一把":"猴子，分香蕉！";
    btn.disabled=busy||!left;
    lever.setAttribute("aria-disabled",String(btn.disabled));
    lever.setAttribute("tabindex",btn.disabled?"-1":"0");
    for(const id of ["#close","#records","#rules"])$(id).disabled=busy;
  }
  function openEvent() {
    if (
      !snapshot?.left ||
      eventBox.open ||
      closed ||
      resultBox.open ||
      admin.open
    )
      return;
    eventBox.showModal();machine.present();
    render();
  }
  async function refresh() {
    if (
      busy ||
      refreshing ||
      closed ||
      admin.open ||
      resultBox.open ||
      document.hidden
    )
      return;
    refreshing = true;
    const version = revision;
    try {
      const data = await request("/api/user/lottery");
      if (
        version !== revision ||
        closed ||
        busy ||
        resultBox.open ||
        admin.open
      )
        return;
      if (data?.event !== snapshot?.event || (!data?.left && snapshot?.left)) eventBox.close();
      snapshot = data;
      render();
      if (!data?.left) return;
      const mode = data.rules.popup,
        key = "lottery." + uid + "." + data.event;
      const day = new Date().toLocaleDateString("sv-SE");
      let last = "";
      try {
        last = localStorage.getItem(key);
      } catch {}
      if (
        (shown !== data.event || (mode === "daily" && last !== day)) &&
        mode !== "off" &&
        (mode === "visit" || !last || (mode === "daily" && last !== day))
      ) {
        openEvent();
        if (eventBox.open) {
          shown = data.event;
          try {
            localStorage.setItem(key, day);
          } catch {}
        }
      }
    } catch {
      /* leave other site features usable if status is temporarily unavailable */
    } finally {
      refreshing = false;
    }
  }
  entry.onclick = openEvent;
  $("#close").onclick = () => {
    if (!busy) eventBox.close();
  };
  eventBox.addEventListener("click", (e) => {
    if (e.target === eventBox && !busy) eventBox.close();
  });
  eventBox.addEventListener("cancel", (e) => {
    if (busy) e.preventDefault();
  });
  eventBox.addEventListener("close",()=>{if(!eventBox.open)machine.stop();render()});

  $("#rules").onclick = () => {
    const r = snapshot.rules;
    const amounts = names
      .map(
        (name, i) =>
          '<div class="line"><strong>' +
          name +
          "</strong><span>" +
          patterns[i] +
          "</span><b>+" +
          fmt(r.prizes[i] * r.unit) +
          "</b></div>",
      )
      .reverse()
      .join("");
    const odds = r.tiers
      .map(
        (t) =>
          "<tr><td>" +
          fmt(t.min * r.unit) +
          "</td><td>" +
          t.chances +
          "</td>" +
          t.weights.map((w) => "<td>" + w / 100 + "%</td>").join("") +
          "</tr>",
      )
      .join("");
    show(
      snapshot.rules.name,
      amounts +
        '<div class="rules"><p>奖励直接计入站内余额。图案无需相邻，一对和两对分开奖励。</p><p>首次抽奖时按余额加历史消耗，减去累计签到和抽奖赠额确定本期档位。低于第二档起点仅获参与奖。</p><div style="overflow:auto"><table><thead><tr><th>起点</th><th>次数</th>' +
        names.map((n) => "<th>" + n + "</th>").join("") +
        "</tr></thead><tbody>" +
        odds +
        "</tbody></table></div>" +
        (r.leader_bonus
          ? "<p>发布时累计消耗最高的有效账户达到第二档后，特等奖概率 " +
            r.jackpot / 100 +
            "%，其余为一等奖。并列时取用户编号最小者。</p>"
          : "") +
        "<p>活动截止 " +
        new Date(r.ends * 1000).toLocaleString() +
        "</p></div>",
    );
  };
  $("#records").onclick = () =>
    show(
      "本期记录",
      snapshot.wins
        .map(
          (w) =>
            '<div class="line"><span>第 ' +
            w.turn +
            " 次</span><b>" +
            names[w.prize] +
            "　+" +
            fmt(w.award) +
            "</b></div>",
        )
        .join("") || "<p>本期暂无记录</p>",
    );

  function setupMachine(){
    const $=id=>root.getElementById(id),ids=['banana','cherry','ape','gem','coin','seven'];
    let enabled=true,ctx,frame,launch=0,parts=[],W,H,finishTimer;
    try{enabled=localStorage.getItem('rainforest.sound')!=='off'}catch{}
    const active=()=>({name:snapshot.rules.name,shape:snapshot.rules.shape||'flower',speed:snapshot.rules.speed||11,html:snapshot.rules.fireworks||''});
    function isolate(raw){
      const policy="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'\"><style>body{margin:0;overflow:hidden}</style>";
      return policy+raw.replace(/<meta\b[^>]*>/gi,'');
    }
    const icon=i=>'<svg viewBox="0 0 100 100"><use width="100" height="100" href="#'+ids[i]+'"/></svg>';
const roll=()=>Math.floor(Math.random()*6);
function settle(i,k){let s=strips[i];s.innerHTML=icon(roll())+icon(k)+icon(roll());s.style.transform='translateY(-118px)'}
const strips=[0,1,2,3,4].map(()=>{let d=document.createElement('div');d.className='reel';d.innerHTML='<div class="strip"></div>';$('reels').append(d);return d.firstChild});
[0,1,2,1,0].forEach((k,i)=>settle(i,k));
let bulbs=0;
function bulb(x,y){let b=document.createElement('i');b.className='bulb';b.style.cssText='left:'+x+'px;top:'+y+'px;animation-delay:-'+(bulbs++%5)/5+'s';$('cab').append(b)}
for(let i=0;i<22;i++)bulb(36+i*25,14);
for(let i=0;i<12;i++)bulb(591,40+i*28);
for(let i=0;i<22;i++)bulb(561-i*25,378);
for(let i=0;i<12;i++)bulb(7,348-i*28);
const canvas=$('sky'),g=canvas.getContext('2d');
function size(){if(!eventBox.open)return;W=innerWidth;H=innerHeight;let d=Math.min(devicePixelRatio,2);canvas.width=W*d;canvas.height=H*d;g.setTransform(d,0,0,d,0,0);root.host.style.setProperty('--scale',Math.min((W-16)/840,(H-100)/665,1.12))}
window.addEventListener('resize',size);
function unlock(){if(!enabled)return;try{ctx??=new AudioContext();ctx.resume()}catch{}}
function fx(...args){try{tone(...args)}catch{}}
function tone(freq,len,vol=.06,end=freq,noise=false){if(!enabled||!ctx||ctx.state!=='running')return;let t=ctx.currentTime,o=noise?ctx.createBufferSource():ctx.createOscillator(),a=ctx.createGain(),f=ctx.createBiquadFilter();if(noise){let b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),v=b.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;o.buffer=b}else{o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len)}f.frequency.value=noise?freq:6500;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(f).connect(a).connect(ctx.destination);o.start();o.stop(t+len)}
function boom(){fx(125,.55,.18,30);fx(1500,.8,.22,0,true);for(let j=0;j<11;j++)setTimeout(()=>{if(!$('layer').hidden)fx(6000,.09,.036,0,true)},80+Math.random()*490)}
function burst(x,y,big=false){let shape=active().shape;if(shape==='file')return;
let r=Math.min(W*.23,H*.25)*(big?1.14:.6+Math.random()*.56),hue=shape==='heart'?340:shape==='flower'?33:Math.random()*360;
for(let j=0;j<138;j++){let t=j/138*Math.PI*2,u=Math.cos(t),v=Math.sin(t),z=.98+Math.random()*.06;
if(shape==='heart'){u=Math.sin(t)**3;v=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16}
if(shape==='flower')z*=j%3===0?.54:1+.16*Math.sin(12*t);
if(shape==='ring')z*=j%2?.62:1;
if(shape==='star'){let m=j*10/138,k=Math.floor(m),a=k*Math.PI/5-Math.PI/2,b=a+Math.PI/5,p=(1-m+k)*(k%2?.45:1),q=(m-k)*(k%2?1:.45);u=Math.cos(a)*p+Math.cos(b)*q;v=Math.sin(a)*p+Math.sin(b)*q}
parts.push({x,y,u:u*r*z,v:v*r*z,b:performance.now(),life:1400+Math.random()*900,c:'hsl('+(hue+(shape==='ring'?j*2.6:Math.random()*22))+',100%,'+(62+Math.random()*27)+'%)'})}}
function paint(now){if(closed||!eventBox.open)return;g.clearRect(0,0,W,H);if(now>launch){burst((Math.random()<.5?.13:.87)*W,(.15+Math.random()*.69)*H);launch=now+(busy?670:1550)}
g.globalCompositeOperation='lighter';parts=parts.filter(p=>{let t=(now-p.b)/p.life;if(t>=1)return false;t=Math.max(0,t);let q=1-(1-t)**4,x=p.x+p.u*q,y=p.y+p.v*q+84*t*t;g.globalAlpha=(1-t)*(.7+.3*Math.random());g.strokeStyle=p.c;g.lineWidth=2.3;g.beginPath();g.moveTo(x,y);g.lineTo(x-p.u*(.14*(1-t)**5+.009),y-p.v*(.14*(1-t)**5+.009)-5*t);g.stroke();g.fillStyle=p.c;g.fillRect(x-1,y-1,2.8,2.8);return true});g.globalAlpha=1;frame=requestAnimationFrame(paint)}
function party(sound=true){parts=[];for(let [x,y] of [[.16,.24],[.83,.29],[.09,.71],[.92,.77]])burst(W*x,H*y,true);launch=performance.now()+1000;if(sound)boom()}
function present(){let a=active();size();$('win').hidden=true;$('hint').textContent='五格凑齐，猴子掏底！';$('title').textContent=a.name;$('title').style.fontSize=Math.max(20,Math.min(49,335/Array.from(a.name).length-3))+'px';$('custom').hidden=reduced()||a.shape!=='file';$('custom').srcdoc=!reduced()&&a.shape==='file'?isolate(a.html):'';if(!reduced()){party();cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}}

    function soundLabel(){$('sound').textContent=enabled?'声音 开':'静音';$('sound').setAttribute('aria-pressed',String(enabled))}
    soundLabel();
    $('sound').onclick=()=>{enabled=!enabled;soundLabel();try{localStorage.setItem('rainforest.sound',enabled?'on':'off')}catch{}
      if(enabled){unlock();fx(870,.2)}else ctx?.suspend()};
    const handleLever=$('lever');
let pullLever=0,dragLever=null,rafLever=0;
function poseLever(p){
 pullLever=p;
 const t=.13+2.62*p,x=47*Math.sin(t),y=-132*Math.cos(t),angle=Math.atan2(x,-y)*180/Math.PI,len=Math.hypot(x,y);
 $('arm34').setAttribute('transform','rotate('+angle+')');
 $('bolt34').setAttribute('transform','rotate('+(angle-25)+')');
 $('shaft34').setAttribute('y',-len);
 $('shaft34').setAttribute('height',len);
 $('neck34').setAttribute('transform','translate(0 '+(-len)+')');
 $('grip34').setAttribute('transform','translate('+x+' '+y+') scale('+(1+.12*Math.sin(t))+')');
}
poseLever(0);
function moveLever(fire,hit){
 cancelAnimationFrame(rafLever);
 const from=pullLever,ms=fire?Math.max(75,470*(1-from)):0,start=performance.now();
 let struck=false;
 function tick(now){
 const elapsed=Math.max(0,now-start);
 if(elapsed<ms){const q=elapsed/ms;poseLever(from+(1-from)*q*q*(3-2*q))}
 else {
 if(fire&&!struck){struck=true;poseLever(1);fx(190,.22,.21,52);fx(2400,.085,.16,0,true);hit()}
 const u=Math.max(0,elapsed-ms-(fire?105:0))/1000;
 if(u>=.85){poseLever(0);return}
 poseLever((fire?1:from)*Math.exp(-8*u)*(Math.cos(10*u)+.8*Math.sin(10*u)));
 }
 rafLever=requestAnimationFrame(tick)}
 rafLever=requestAnimationFrame(tick)
}
handleLever.onpointerdown=e=>{
 if(!snapshot?.left||busy||dragLever||e.button!==0)return;
 e.preventDefault();unlock();cancelAnimationFrame(rafLever);handleLever.setPointerCapture(e.pointerId);
 dragLever={id:e.pointerId,y:e.clientY,p:pullLever,moved:false};handleLever.classList.add('held')
};
handleLever.onpointermove=e=>{
 const d=dragLever;if(!d||d.id!==e.pointerId)return;
 const delta=e.clientY-d.y;
 if(Math.abs(delta)>5)d.moved=true;
 if(d.moved)poseLever(Math.max(0,Math.min(1,d.p+delta/(handleLever.getBoundingClientRect().height*.79))))
};
function releaseLever(e){
 const d=dragLever;if(!d||d.id!==e.pointerId)return;
 dragLever=null;handleLever.classList.remove('held');
 if(e.type==='pointerup'&&(!d.moved||pullLever>=.65)){play()}else moveLever(false)
}
handleLever.onpointerup=handleLever.onpointercancel=handleLever.onlostpointercapture=releaseLever;
handleLever.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)play()}};
handleLever.onclick=e=>{if(e.detail===0&&!e.pointerType)play()};
function playPrizeSound(k){
 const cues=[
 [[0,1200,1750,.12],[85,1960,1960,.32]],
 [[0,420,770,.18],[130,580,1040,.18],[280,850,1450,.35]],
 [[0,1047],[85,1568],[170,1319],[290,2093]],
 [[0,440],[105,554],[210,659],[315,880],[510,1319],[510,880]],
 [[0,330],[0,494],[150,660],[245,830],[340,988],[515,1320],[515,660],[770,1661],[770,988]],
 [[0,262],[0,523],[90,659],[180,784],[270,1047],[360,1319],[450,1568],[640,784],[640,1047],[640,1319],[960,1047],[960,1568],[960,2093]]
 ][k];
 const later=(ms,fn)=>setTimeout(()=>{if(eventBox.open&&!busy)fn()},ms);
 for(const [ms,f,end=f,len=.36+k*.09] of cues)later(ms,()=>{fx(f,len,.13,end);fx(f*2,len*.5,.028,end*2)});
 if(k===2)later(90,()=>fx(5200,.18,.055,0,true));
 if(k>=3)later(0,()=>fx(170,.45,.17,48));
 if(k>=4)later(400,boom);
 if(k===5){later(850,boom);later(1250,boom)}
}

    function start(){
      unlock();$('win').hidden=true;$('cab').classList.add('running');
      $('hint').textContent='猴子正在清点香蕉…';
      return new Promise(resolve=>{if(reduced()){poseLever(0);resolve()}else moveLever(true,resolve)});
    }
    function reveal(win){
      const k=win.prize,a=roll(),other=[1,2,3,4,5].map(n=>(a+n)%6);
      const out=shuffle([[a,...other.slice(0,4)],[a,a,...other.slice(0,3)],[a,a,other[0],other[0],other[1]],[a,a,a,other[0],other[1]],[a,a,a,a,other[0]],[a,a,a,a,a]][k]);
      function finish(){
        if(closed)return;
        $('hint').textContent=names[k]+' · +'+money.format(win.award);
        finishTimer=setTimeout(()=>{
          if(closed)return;
          busy=false;render();$('cab').classList.remove('running');
          $('win').innerHTML=names[k]+' · '+['香蕉虽少，猴心可不小','这把香蕉，猴子亲自挑的','这把没白爬树','猴子偷偷塞了一把','猴子开始数库存了','快跑，猴子反悔了！'][k]+'<b>+'+fmt(win.award)+'</b><small>已计入余额 · '+(snapshot.left?'还可抽 '+snapshot.left+' 次':'本期机会已用完')+'</small>';
          $('win').hidden=false;
          if(!reduced())party(false);
          playPrizeSound(k);
        },reduced()?0:1400);
      }
      if(reduced()){out.forEach((v,i)=>settle(i,v));return finish()}
      let start=performance.now(),total=active().speed*1000,last=0,done=0;
$('go').textContent='猴子在摇树';$('hint').textContent='树下的让一让，要掉香蕉了！';fx(130,.45,.17,940);
const tracks=strips.map((s,i)=>{let dur=total*[.51,.59,.68,.79,1][i],brake=i===4?total*.37:total*.24,count=Math.round((dur-brake*.66)/83),first=s.children[1].outerHTML;s.innerHTML=icon(roll())+first+Array.from({length:count-1},()=>icon(roll())).join('')+icon(out[i])+icon(roll());return {s,dur,brake,count,stop:false}});
function spin(now){if(closed)return;let t=now-start;
for(let [i,o] of tracks.entries()){if(o.stop)continue;let {dur,brake,count,s}=o,b=dur-brake,v=count/(b+brake/2.6),u=Math.max(0,(dur-t)/brake),pos=t<b?t*v:count-v*brake/2.6*u**2.6;
s.style.transform='translate3d(0,'+(-118*(1+pos))+'px,0)';
if(t>=dur){o.stop=true;done++;settle(i,out[i]);s.parentNode.animate?.([{transform:'translateY(-6px)'},{transform:'translateY(5px)'},{transform:'translateY(0)'}],{duration:230});fx(390+i*126,.35,.16);fx(550,.12,.22,0,true);$('hint').textContent=done===4?'最后这格，还在跟猴子讨价还价…':['','第一格落地，接稳了！','两格了，猴子还在使劲！','三格了，别眨眼！'][done];if(done===4)$('go').textContent='再摇两下'}}
if(t-last>55+Math.max(0,t/total-.64)**2*1800){fx(1350+Math.random()*300,.052,.043,470);fx(3800,.04,.06,0,true);last=t}
if(done<5)return requestAnimationFrame(spin);

      party(false);finish()}
      requestAnimationFrame(spin)
    }
    function stop(){
      cancelAnimationFrame(frame);cancelAnimationFrame(rafLever);clearTimeout(finishTimer);
      dragLever=null;handleLever.classList.remove('held');poseLever(0);$('cab').classList.remove('running');
      $('custom').removeAttribute('srcdoc');parts=[];canvas.width=canvas.height=0;
      ctx?.close();ctx=undefined;
    }
    return {present,start,reveal,stop,isDragging:()=>!!dragLever,destroy(){stop();window.removeEventListener('resize',size)}};
  }

  async function play(){
    if(busy||machine.isDragging()||!snapshot?.left||closed||!eventBox.open)return;
    busy=true;revision++;render();
    const pulled=machine.start();
    let win;
    try {
      const turn = snapshot.wins.length + 1;
      let next;
      try {
        next = await request("/api/user/lottery", {
          event: snapshot.event,
          turn,
        });
      } catch {
        // Recover a committed draw after a lost response without submitting another one.
        next = await request("/api/user/lottery");
        if (next?.event !== snapshot.event) throw Error();
      }
      if (closed) return;
      win = next.wins.find((w) => w.turn === turn);
      if (!win) throw Error();
      snapshot = next;
      try {
        updateQuota(next.balance);
      } catch {
        /* the award is already committed */
      }
    } catch {
      if (!closed) {
        busy = false;
        render();
        eventBox.close();
        entry.hidden = true;
        show(
          "结果待核对",
          "<p>请先核对余额和系统日志中的抽奖记录。已入账的奖励不会因页面中断而丢失。</p>",
        );
        resultBox.addEventListener("close", refresh, { once: true });
      }
      return;
    }

    await pulled;
    if(!closed)machine.reveal(win);
  }
  btn.onclick=play;
  const admin = document.createElement("dialog");
  admin.id = "manager";
  root.append(admin);
  const style = document.createElement("style");
  style.textContent = `
[hidden]{display:none!important}#manager{box-sizing:border-box;width:min(970px,96vw);max-width:96vw;max-height:91dvh;background:white;color:#243630;border:1px solid #d7dfdc;border-radius:18px;padding:22px;font-size:14px}
#manager::backdrop{background:#10251f55}
#manager h2,#manager h3{margin:12px 0}#manager p{line-height:1.6;color:#566861}#manager label{display:grid;gap:6px}
#manager button{padding:8px 12px;border:1px solid #d6e1dd;border-radius:8px;margin:3px;color:#24534a}
#manager button:hover{background:#eff8f4}#manager button:disabled{opacity:.55;cursor:default}
#manager .primary{background:#156955;color:white}#manager .grid{display:flex;gap:10px;flex-wrap:wrap}
#manager input,#manager select{font:inherit;color:inherit;background:white;border:1px solid #d6e1dd;padding:7px;border-radius:7px;max-width:100%}
#manager input[type=number]{width:105px}#manager td input[type=number]{width:81px}#manager td:first-child input[type=number]{width:120px}
#manager .scroll{overflow:auto}table{border-collapse:collapse;width:100%;white-space:nowrap;text-align:left;font-size:13px}td,th{padding:6px;border-bottom:1px solid #dce6e1}th{background:#eff5f2}
#manager .top{display:flex;align-items:center;justify-content:space-between}#manager #err{color:#aa2812}
#result .rules table{font-size:12px}#result .rules th{color:#35433e}
`;
  root.append(style);
  let list = [];
  const base = "/api/lottery/admin";
  const local = (seconds) => {
    const d = new Date(seconds * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };
  function draft() {
    const now = Math.floor(Date.now() / 1000);
    return {
      name: "猴山分香蕉大会",
      starts: now,
      ends: now + 86400 * 3,
      popup: "once",
      prizes: [10, 30, 50, 100, 500, 1000],
      leader_bonus: false,
      jackpot: 6000,
      tiers: [
        [10000, 0, 0, 0, 0, 0],
        [7000, 2000, 700, 200, 90, 10],
        [4500, 2500, 1500, 1000, 400, 100],
        [1500, 2000, 2500, 2000, 1500, 500],
        [0, 500, 1500, 3000, 3500, 1500],
        [0, 0, 0, 0, 7000, 3000],
      ].map((weights, i) => ({
        weights,
        min: [0, 3000, 10000, 50000, 200000, 1000000][i],
        chances: [1, 2, 3, 5, 8, 10][i],
      })),
    };
  }
  const num = (id, value, attr = "") =>
    '<input aria-label="' +
    id +
    '" type="number" required ' +
    (attr.includes("min=") ? "" : 'min="0"') +
    ' id="' +
    id +
    '" value="' +
    value +
    '" ' +
    attr +
    ">";
  function edit(source) {
    const r = draft();
    const currency = JSON.stringify(money.config());
    const step = money.config().meta.kind === "tokens" ? 'step="1"' : 'step="any"';
    if (source) {
      const legacy = source.version !== 2;
      if (legacy && !confirm("旧版活动使用手动倍数。是否把原填写的数字直接作为本站余额金额？例如填写 10 将发放 " + money.format(money.parse(10)) + "。请核对全部奖励和门槛后再发布。")) return;
      const amount = (n) => legacy ? n : money.display(n);
      r.name = source.name;
      r.popup = source.popup;
      r.leader_bonus = source.leader_bonus;
      r.jackpot = source.jackpot;
      r.prizes = source.prizes.map(amount);
      r.tiers = source.tiers.map((t) => ({ ...t, min: amount(t.min) }));
    }
    $("#editor").innerHTML = `<form id="publish"><h3>发布新一期</h3>

 <div class="grid">
 <label>全屏烟花<select id="shape"><option value="flower">金色花火</option><option value="heart">爱心花火</option><option value="star">五角星</option><option value="ring">彩虹双环</option><option value="file">自制 HTML 烟花</option></select></label>
 <label>转动时间<select id="speed"><option value="8">8 秒</option><option value="11">11 秒</option><option value="15">15 秒</option></select></label>
 <label id="upload" hidden>离线 HTML 动效（仅 CSS 和 SVG，最多 9 KB）<input type="file" id="file" accept=".html,.htm"><span id="fileinfo"></span></label></div>
 <div class="grid"><label>活动名称<input required id="name" maxlength="60" value="${safe(r.name)}"></label>
 <label>开始时间<input type="datetime-local" id="start" required value="${local(r.starts)}"></label>
 <label>结束时间<input type="datetime-local" id="end" required value="${local(r.ends)}"></label>
 <label>自动弹窗<select id="popup"><option value="daily">每天首次进入</option><option value="once">每期仅一次</option><option value="visit">每次进入</option><option value="off">仅悬浮入口</option></select></label></div>
 <p>时间按当前浏览器时区填写。发布后锁定本期规则。第一档仅参与奖，次数设为 0 可取消该档参与资格。</p>
 <div class="grid">${names.map((n, i) => "<label>" + n + num("v" + i, r.prizes[i], step) + "</label>").join("")}</div>
 <p>奖励和档位起点按本站余额单位（${safe(money.label())}）填写。发布时锁定实际发放额度，切换显示单位不会改变已发布的奖励。</p>
 <div class="scroll"><table><thead><tr><th>起点（含）</th><th>次数</th>${names.map((n) => "<th>" + n + " %</th>").join("")}<th>合计</th></tr></thead><tbody>
 ${r.tiers.map((t, i) => "<tr><td>" + num("m" + i, t.min, step + (i ? "" : " readonly")) + "</td><td>" + num("c" + i, t.chances, 'max="1000"') + "</td>" + t.weights.map((w, j) => "<td>" + num("w" + i + j, w / 100, 'step="0.01" max="100" ' + (i ? "" : "readonly")) + "</td>").join("") + '<td id="sum' + i + '"></td></tr>').join("")}
 </tbody></table></div>
 <p><input type="checkbox" id="leader" ${r.leader_bonus ? "checked" : ""}> 发布时消费第一名达到第二档后保底一等奖，特等奖概率 ${num("jackpot", r.jackpot / 100, 'max="100" step="0.01"')} %</p>
 <p id="cost"></p><button type="submit" class="primary">确认发布</button><button type="button" id="cancel">取消</button></form>`;

    $("#popup").value = r.popup;
    $("#speed").value=source?.speed||11;
    $("#shape").value=source?.shape||"flower";
    let fireworks=source?.fireworks||"";
    $("#fileinfo").textContent=fireworks?"已沿用原活动烟花":"";
    $("#shape").onchange=()=>$("#upload").hidden=$("#shape").value!=="file";
    $("#shape").onchange();
    $("#file").onchange=async e=>{
      const file=e.target.files[0],label=$("#fileinfo");
      fireworks="";
      if(!file||file.size>9216){label.textContent="请选择不超过 9 KB 的文件";return}
      try{const data=await file.text();if(file!==e.target.files[0])return;fireworks=data;label.textContent="已读取 "+file.name}
      catch{label.textContent="读取失败，请重新选择"}
    };
    $("#cancel").onclick = () => $("#editor").replaceChildren();
    const val = (id) => Number($("#" + id).value);
    function collect() {
      const tiers = r.tiers.map((t, i) => {
        const weights = t.weights.map((_, j) =>
          Math.round(val("w" + i + j) * 100),
        );
        const sum = weights.reduce((a, b) => a + b, 0);
        $("#sum" + i).textContent = sum / 100 + "%";
        $("#sum" + i).style.color = sum === 10000 ? "green" : "red";
        return { min: money.parse(val("m" + i)), chances: val("c" + i), weights };
      });
      const prizes = names.map((_, i) => money.parse(val("v" + i)));
      $("#cost").textContent = names.map((n, i) => n + " " + money.format(prizes[i])).join("，") +
        "。各档起点为 " + tiers.map((t) => money.format(t.min)).join("、") + "。";
      return {
        name: $("#name").value.trim(),
        starts: Date.parse($("#start").value) / 1000,
        ends: Date.parse($("#end").value) / 1000,
        popup: $("#popup").value,
        shape: $("#shape").value,
        speed: +$("#speed").value,
        fireworks: $("#shape").value==="file"?fireworks:"",
        version: 2,
        prizes,
        tiers,
        leader_bonus: $("#leader").checked,
        jackpot: Math.round(val("jackpot") * 100),
      };
    }
    $("#publish").oninput = collect;
    collect();
    $("#publish").onsubmit = (e) => {
      e.preventDefault();
      if (currency !== JSON.stringify(money.config()))
        return alert("站点显示单位已变化，请重新打开抽奖管理后再发布");
      const rules = collect();
      if(rules.shape==="file"&&!rules.fireworks.trim())return alert("请上传烟花 HTML 文件");
      if (
        !rules.name ||
        rules.starts >= rules.ends ||
        rules.ends <= Date.now() / 1000
      )
        return alert("请核对名称和活动时间");
      if (
        rules.tiers.some(
          (t, i) =>
            t.weights.reduce((a, b) => a + b, 0) !== 10000 ||
            !Number.isSafeInteger(t.min) || (i && t.min <= rules.tiers[i - 1].min),
        )
      )
        return alert("请填写严格递增的档位起点，每档概率合计 100%");
      if (
        rules.prizes.some(
          (p, i) =>
            !Number.isSafeInteger(p) || p <= 0 || (i && p < rules.prizes[i - 1]),
        )
      )
        return alert("请按从小到大的顺序填写奖励，金额换算后须大于零且在支持范围内");
      if (
        confirm(
          "发布后用户可在活动期间抽奖，奖励直接增加真实余额。" +
            $("#cost").textContent,
        )
      )
        manage({ action: "publish", rules });
    };
    $("#editor").scrollIntoView({ block: "nearest" });
  }
  async function details(id, page = 1) {
    const rows = await request(base + "?event=" + id + "&page=" + page);
    $("#editor").innerHTML =
      "<h3>第 " +
      id +
      " 期明细 · 第 " +
      page +
      ' 页</h3><div class="scroll"><table><tr><th>用户 ID</th><th>第几次</th><th>奖项</th><th>到账金额</th><th>时间</th></tr>' +
      rows
        .map(
          (w) =>
            "<tr><td>" +
            w.user +
            "</td><td>" +
            w.turn +
            "</td><td>" +
            names[w.prize] +
            "</td><td>" +
            fmt(w.award) +
            "</td><td>" +
            new Date(w.time * 1000).toLocaleString() +
            "</td></tr>",
        )
        .join("") +
      '</table></div><button id="prev">上一页</button><button id="next">下一页</button>';
    $("#prev").disabled = page === 1;
    $("#next").disabled = rows.length < 50;
    $("#prev").onclick = () => details(id, page - 1).catch(report);
    $("#next").onclick = () => details(id, page + 1).catch(report);
  }
  function report(e) {
    if ($("#err")) $("#err").textContent = e.message || "操作失败";
  }
  let saving = false;
  async function manage(body) {
    if (saving) return;
    saving = true;
    try {
      await request(base, body);
      await manager();
    } catch (e) {
      report(e);
    } finally {
      saving = false;
    }
  }
  async function manager() {
    if (closed || !isRoot || busy) return;
    if (!admin.open) {
      eventBox.close();
      admin.showModal();
    }
    admin.innerHTML =
      '<div class="top"><h2>抽奖管理</h2><button id="exit">关闭</button></div><div id="err" role="alert"></div><div id="listing">正在读取活动…</div><div id="editor"></div>';
    $("#exit").onclick = () => admin.close();
    try {
      const data = await request(base);
      list = data.events;
      const live = list.some((e) => e.current);
      $("#listing").innerHTML =
        '<p>默认关闭。每期次数独立，暂停保留次数，结束后可复制再发布。旧版活动沿用原金额，如需按本站余额单位发奖，请结束旧活动后复制并核对金额再发布。</p><button class="primary" id="new">新建活动</button><div class="scroll"><table><tr><th>活动</th><th>状态</th><th>结束时间</th><th>人数 / 次数</th><th>发放总额</th><th>操作</th></tr>' +
        list
          .map((e) => {
            const act = (a, text) =>
              '<button data-action="' +
              a +
              '" data-id="' +
              e.id +
              '">' +
              text +
              "</button>";
            return (
              "<tr><td>" +
              safe(e.rules.name) + (e.rules.version === 2 ? "" : "（旧版，沿用原金额）") +
              "</td><td>" +
              (!e.current
                ? "已结束"
                : !e.enabled
                  ? "已暂停"
                  : e.rules.starts > Date.now() / 1000
                    ? "待开始"
                    : "进行中") +
              "</td><td>" +
              new Date(e.rules.ends * 1000).toLocaleString() +
              "</td><td>" +
              e.users +
              " / " +
              e.turns +
              "</td><td>" +
              fmt(e.total) +
              "</td><td>" +
              act("records", "明细") +
              (live ? "" : act("copy", "复制")) +
              (e.current
                ? (e.enabled ? act("pause", "暂停") : act("resume", "恢复")) +
                  act("end", "结束")
                : "") +
              "</td></tr>"
            );
          })
          .join("") +
        "</table></div>";
      $("#new").disabled = live;
      $("#new").onclick = () => edit();
      $("#listing").onclick = (e) => {
        const { action, id } = e.target.dataset;
        if (!action) return;
        if (action === "records") return details(+id).catch(report);
        if (action === "copy")
          return edit(list.find((x) => x.id === +id).rules);
        if (action !== "end" || confirm("确认结束本期？结束后无法恢复。"))
          manage({ action, id: +id });
      };
    } catch (e) {
      report(e);
    }
  }
  admin.addEventListener("close", refresh);
  if (isRoot) window.addEventListener("lottery:manage", manager);
  document.addEventListener("visibilitychange", refresh);
  timer = setInterval(refresh, 60000);
  refresh();
  return () => {
    closed = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("lottery:manage", manager);
    machine.destroy();
    host.remove();
  };
};
