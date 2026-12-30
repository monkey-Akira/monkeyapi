window.mountMonkeyLottery = function (api, uid, isRoot, updateQuota, money) {
  if (!money) return () => {}; // A cached console needs a reload before using the new units.
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;inset:0 auto auto 0;width:0;height:0;z-index:9999";
  document.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    '<style>.game{position:relative;width:min(720px,74vw);margin:0 auto;aspect-ratio:720/430;container-type:inline-size}.shell{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.reels{position:absolute;inset:18.6% 10% 38.2%;display:flex;gap:1.1%;background:#4c210e;border-radius:2.3cqw;box-shadow:0 0 0 .8cqw #54230d,0 0 0 1.2cqw #ffcd57;overflow:hidden}.reel{width:33.33%;position:relative;overflow:hidden;background:#fff6d9;border-radius:1.5cqw}.reel:after{content:\'\';position:absolute;inset:0;background:linear-gradient(#9a461678,transparent 21%,#fff6 47%,transparent 50%,transparent 79%,#ac591c88);box-shadow:inset 0 0 1cqw #6d320c89;pointer-events:none}.strip,.symbol{height:100%}.symbol{display:grid;place-items:center}.symbol svg{width:78%;filter:drop-shadow(0 .65cqw 0 #99431445)}.lever{position:absolute;right:-5%;top:19%;width:12%;height:46%;padding:0;transform-origin:50% 85%}.lever svg{width:100%;height:100%}.lever.pull{animation:pull .55s}@keyframes pull{50%{transform:translateY(25%) scaleY(.45)}}.spin{position:absolute;top:68.2%;left:24%;width:52%;height:17%;background:linear-gradient(#ff8751 0,#ff4528 40%,#ec2514 85%);border:.65cqw solid #ffde65;box-shadow:inset 0 .55cqw #ffb17d,0 .9cqw #a92c0a,0 1.45cqw #63230e,0 2cqw 1.7cqw #451700aa;border-radius:7cqw;font-weight:1000;font-size:4.9cqw;text-shadow:0 .4cqw #992207;letter-spacing:.35cqw}.spin:active{transform:translateY(.7cqw)}.spin:before,.spin:after{content:\'✦\';font-size:3cqw;color:#ffe676;margin:0 2cqw}.count{position:absolute;top:89.1%;width:100%;font-size:max(13px,2.3cqw);font-weight:bold;text-shadow:0 2px #54260c}.count b{color:#ffdf57}.mascot{width:38%;position:absolute;left:-25.5%;top:19%;transform-origin:90% 70%;animation:bob 4.2s ease-in-out infinite;pointer-events:none}@keyframes bob{50%{transform:rotate(-3deg)}}.light{animation:glow .85s alternate infinite}.light:nth-child(even){animation-delay:-.85s}@keyframes glow{to{fill:#ffae25}}\n.rolling .light{animation-duration:.14s}\n.rolling .reels{box-shadow:0 0 0 .8cqw #54230d,0 0 0 1.2cqw #ffcd57,0 0 3cqw 1cqw #ffb607}\n.rain{position:absolute;pointer-events:none;inset:0;overflow:hidden;border-radius:20px}\n.rain svg{position:absolute;top:-44px;animation:payout 1.3s ease-in both;width:29px}\n@keyframes payout{0%{transform:translateY(0) rotate(0)}50%{transform:translateY(140px) rotate(165deg) scaleX(.42)}100%{transform:translateY(470px) rotate(420deg)}}\n@media(prefers-reduced-motion:reduce){.rain{display:none}}\n\ndialog.celebrate{overflow:visible}\n.party{position:fixed;inset:0;overflow:hidden;pointer-events:none;display:grid;place-items:center}\n.partyEdge{position:absolute;width:min(410px,92vw);height:0;top:50%;left:50%;transform:translateX(-50%)}\n.popper{position:absolute;top:-36px;left:0;font:clamp(42px,6vw,72px)/1 "Segoe UI Emoji","Apple Color Emoji",sans-serif;transform:translateX(-90%);animation:popIn .55s both;filter:drop-shadow(0 4px 4px #44200055)}\n.popper.right{left:100%;transform:translateX(-10%) scaleX(-1)}\n@keyframes popIn{0%{scale:0}65%{scale:1.22}100%{scale:1}}\n.ribbon{position:absolute;top:-24px;left:0;width:9px;height:16px;border-radius:2px;background:var(--color);animation:scatter 1.6s var(--lag) both linear}\n@keyframes scatter{\n0%{transform:translate(0,0) rotate(0);opacity:0}\n5%{opacity:1}\n35%{transform:translate(calc(var(--x)*.68),var(--y)) rotate(260deg);opacity:1}\n55%{transform:translate(calc(var(--x)*.84),calc(var(--y) + 32px)) rotate(470deg);opacity:1}\n100%{transform:translate(var(--x),38vh) rotate(810deg);opacity:0}}\n@media(max-width:620px){.partyEdge{width:76vw;top:calc(50% - 148px)}.popper{transform:translateX(-50%)}.popper.right{transform:translateX(-50%) scaleX(-1)}}\n@media(prefers-reduced-motion:reduce){.ribbon{display:none}}\n#entry{position:fixed;right:22px;bottom:26px;font-size:12px;font-weight:700;color:#155441;background:#fff9ea;border-radius:20px;padding:8px;box-shadow:0 5px 24px #10252224;border:1px solid #dbc98c}#entry svg{width:58px;display:block;margin:-22px auto 2px}#bubble{position:absolute;right:-4px;top:-10px;color:white;background:#c84022;border:2px solid white;border-radius:20px;padding:3px 7px}\n:host{all:initial;font:14px system-ui,"Microsoft YaHei",sans-serif;color-scheme:light}\n*{box-sizing:border-box}svg{overflow:visible;vertical-align:middle}button{cursor:pointer;font:inherit;background:none;border:0;color:inherit;padding:0}button:hover{filter:brightness(1.1)}button:focus-visible{outline:2px solid #329fff;outline-offset:3px}button:disabled{cursor:wait}\n#event{background:transparent;border:0;box-shadow:none;overflow:visible;margin:auto;padding:0;max-width:none;max-height:none;width:min(740px,97vw,160dvh);color:#fff7dc;text-align:center}\n#event::backdrop{background:transparent;backdrop-filter:none}\n#event .game{width:76%;margin:0 5% 0 auto;filter:drop-shadow(0 10px 12px #30211130)}\n.reel{width:0;flex:1;min-width:0}.symbol svg{width:91%}.mascot{width:32%;left:-24%;top:24%}\n.count,.link{font-size:clamp(11px,2.65cqw,15px);font-weight:600;line-height:1;top:86%;height:11.5%;display:flex;justify-content:center;align-items:center;color:#fff3ca;text-shadow:0 1px 2px #421b09}.count{gap:.5em;pointer-events:none}.link{position:absolute;width:23%;border-radius:2cqw}.link:hover{color:white;text-decoration:underline}#rule{left:5%}#historyBtn{right:5%}\n.round{position:absolute;top:-12%;right:0;width:clamp(30px,6cqw,36px);aspect-ratio:1;background:#263139e6;border-radius:50%;display:grid;place-items:center;box-shadow:0 1px 4px #14251a26;color:white}#sound{right:calc(clamp(30px,6cqw,36px) + 8px)}.round svg{width:57%}#sound[aria-pressed=true] .off,#sound[aria-pressed=false] .on{display:none}\n#entry{z-index:9999;background:none;border:0;box-shadow:none;padding:0;bottom:24px;right:26px}#entry svg{margin:0;filter:drop-shadow(0 3px 4px #0002)}\n#result{box-sizing:border-box;width:min(410px,94vw);border:none;background:#fffefa;border-radius:20px;box-shadow:0 12px 48px #15243230;color:#313933;text-align:center;padding:24px}#result::backdrop{background:#15203326}#result h2{margin:0 0 16px;font-size:19px}#result button{padding:10px 34px;border-radius:11px;background:#166249;color:white}#details{max-height:56dvh;overflow:auto;margin-bottom:16px;font-size:14px;line-height:1.65}.line{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid #eeece6}.line b,.amount{color:#98621a}.rules{text-align:left;font-size:13px}.combo{display:flex;justify-content:center}.combo svg{width:18%}.amount{font-size:26px;font-weight:bold}\n@media(max-width:600px){#event{width:min(100vw,142dvh)}#event .game{width:89%;margin:0 auto}.mascot{top:-31%;left:4%;width:24%;z-index:-1}.round{top:-20%}.count,.link{font-size:clamp(10px,3.2cqw,13px)}.link{width:26%}#rule{left:3%}#historyBtn{right:3%}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style><svg style="position:absolute;width:0;height:0" xmlns="http://www.w3.org/2000/svg"><defs>\n<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff69b"/><stop offset=".38" stop-color="#ffdc33"/><stop offset="1" stop-color="#ff8c07"/></linearGradient>\n<linearGradient id="wood" x2="0" y2="1"><stop stop-color="#f9a247"/><stop offset=".45" stop-color="#b55721"/><stop offset="1" stop-color="#853711"/></linearGradient>\n<linearGradient id="leaf" x2=".7" y2="1"><stop stop-color="#aada39"/><stop offset=".5" stop-color="#29a649"/><stop offset="1" stop-color="#006049"/></linearGradient>\n<radialGradient id="red" cx=".32" cy=".23" r=".76"><stop stop-color="#ffb07a"/><stop offset=".4" stop-color="#ff4733"/><stop offset="1" stop-color="#aa1309"/></radialGradient>\n<g id="king"><use href="#monkey" transform="translate(6 17) scale(.9)"/><path d="M33 32L26 7 47 19 60 2 73 19 94 7 87 32Z" fill="url(#gold)" stroke="#80370b" stroke-width="4" stroke-linejoin="round"/><circle cx="60" cy="22" r="6" fill="#ed3428"/></g>\n<g id="nut" stroke="#582a14" stroke-width="4" stroke-linejoin="round"><path d="M12 58C7 126 105 132 108 58" fill="url(#wood)"/><path d="M26 79Q31 95 46 99M94 78L85 91" stroke="#ffae50" fill="none"/><ellipse cx="60" cy="58" rx="48" ry="24" fill="#fffae5"/><ellipse cx="60" cy="59" rx="36" ry="14" fill="#ffca7b" stroke="#de8535"/><path d="M68 60L83 15 106 9" stroke="#a63119" fill="none" stroke-width="10"/><path d="M68 60L83 15 106 9" stroke="#ff734e" fill="none" stroke-width="5"/><path d="M49 46Q13 47 10 14Q46 13 49 46Z" fill="#75cd37" stroke="#206231"/></g>\n<g id="pine" stroke-width="4" stroke-linejoin="round"><path d="M47 50L19 20Q40 20 49 30L58 3 72 30Q83 18 101 18L75 52Z" stroke="#185825" fill="#7bc82d"/><rect x="25" y="35" width="70" height="80" rx="31" fill="url(#gold)" stroke="#7c360f"/><path d="M36 53L86 99M30 75L67 110M55 40L91 74M84 53L34 99M90 75L53 110M65 40L29 74" stroke="#cb660d" opacity=".76"/><path d="M39 60Q42 48 55 46" stroke="#fff6b3" fill="none" stroke-linecap="round"/></g>\n<g id="bag"><path d="M43 36L28 11 48 16 61 6 75 16 93 10 77 37C122 76 116 113 61 113S-3 78 43 36Z" fill="url(#gold)" stroke="#80340c" stroke-width="5" stroke-linejoin="round"/><rect x="37" y="30" width="47" height="11" rx="5" fill="#ff4528" stroke="#7b2412" stroke-width="4"/><use href="#coin" transform="translate(31 46) scale(.49)"/></g><g id="monkey" stroke="#56260f" stroke-width="3.6" stroke-linejoin="round">\n<g fill="#b65a22"><circle cx="17" cy="58" r="15"/><circle cx="103" cy="58" r="15"/></g><g fill="#ffae70" stroke="none"><circle cx="17" cy="58" r="9"/><circle cx="103" cy="58" r="9"/></g>\n<path fill="url(#wood)" d="M16 56Q13 26 46 16L41 7Q54 6 60 13Q65 5 77 5L73 15Q107 23 104 58Q108 106 60 108Q10 106 16 56Z"/>\n<path fill="#ffdb97" stroke-width="2.4" d="M60 40C37 15 14 46 29 65C10 81 35 102 60 101C89 102 108 80 91 65C105 42 80 17 60 40Z"/>\n<g fill="#301b17" stroke="none"><ellipse cx="42" cy="56" rx="6" ry="9"/><ellipse cx="78" cy="56" rx="6" ry="9"/><ellipse cx="60" cy="67" rx="6" ry="3.8"/></g><g fill="white" stroke="none"><circle cx="40" cy="53" r="2.5"/><circle cx="76" cy="53" r="2.5"/></g><path fill="#5a2016" d="M43 75Q60 83 77 75Q73 93 60 93Q48 93 43 75Z"/><path fill="#ff7967" stroke="none" d="M49 85Q61 80 71 85Q60 98 49 85"/><path d="M32 69h6M82 69h6" stroke="#ff9771" stroke-linecap="round" stroke-width="6"/></g>\n<g id="banana" stroke="#713410" stroke-width="3.5" stroke-linejoin="round">\n<path fill="url(#gold)" d="M69 28L66 11L78 7L85 27C111 88 41 109 9 67L13 60Q62 73 69 28Z"/>\n<path fill="url(#gold)" d="M81 30C125 70 74 126 21 91L22 84Q80 84 81 30Z"/><path fill="none" stroke="#fff691" stroke-width="5" stroke-linecap="round" d="M24 71Q58 81 75 47M40 92Q77 96 88 60"/><path fill="#765627" d="M66 11L78 7L80 14L69 18ZM8 67L12 60L17 63L13 71ZM20 91L22 84H28L26 94Z"/></g>\n<g id="coin" stroke="#98430e" stroke-width="4"><circle cx="60" cy="61" r="49" fill="#ea7d12"/><circle cx="60" cy="56" r="48" fill="url(#gold)"/><circle cx="60" cy="56" r="36" fill="#ffac13" stroke="#fff077"/><path d="M60 25L69 45L92 48L75 64L79 86L60 75L40 86L45 64L28 48L51 45Z" fill="#fff688" stroke="#ce6200" stroke-linejoin="round"/></g>\n<g id="gem" stroke="#174064" stroke-width="4" stroke-linejoin="round"><path fill="#26cafa" d="M7 45L29 18H91L113 45L60 104Z"/><path fill="#a6ffff" stroke-width="2" d="M7 45H113L91 18L81 45L60 18L38 45L29 18Z"/><path fill="#1783ed" stroke-width="2" d="M7 45H38L60 104L81 45H113L60 104Z"/></g>\n<g id="frond"><path fill="currentColor" d="M0 0Q37 -86 158 -54L120 -47L145 -44L103 -32L119 -29L76 -20L89 -17Q48 -16 0 0"/><path d="M0 0Q55 -43 143 -53" fill="none" stroke="#d2ff8e" stroke-opacity=".26" stroke-width="2"/></g>\n<g id="plant"><path fill="url(#leaf)" stroke="#03583c" stroke-width="1" d="M0 0Q-30 -22 -36 -54L-14 -40L-39 -68Q-46 -97 -8 -159Q21 -144 32 -113L12 -91L36 -101Q43 -83 37 -64L12 -48L34 -53Q28 -15 0 0"/><path d="M0 0Q8 -60 -8 -151" stroke="#dbff68" stroke-opacity=".5" stroke-width="3" fill="none"/></g>\n<g id="flower"><ellipse rx="14" ry="23" cy="-16" fill="url(#red)" transform="rotate(0)"/><ellipse rx="14" ry="23" cy="-16" fill="url(#red)" transform="rotate(72)"/><ellipse rx="14" ry="23" cy="-16" fill="url(#red)" transform="rotate(144)"/><ellipse rx="14" ry="23" cy="-16" fill="url(#red)" transform="rotate(216)"/><ellipse rx="14" ry="23" cy="-16" fill="url(#red)" transform="rotate(288)"/><circle r="10" fill="#ffd342"/></g>\n</defs></svg><button id="entry" hidden aria-label="继续抽奖"><svg viewBox="0 0 120 120"><use href="#king"/></svg><b id="bubble"></b></button><dialog id="result"><h2 id="heading"></h2><div id="details"></div><form method="dialog"><button>知道了</button></form></dialog><dialog id="event" aria-label="猴山 API 雨林幸运机"><div class="game">\n<svg class="shell" viewBox="0 0 720 430">\n<ellipse cx="360" cy="404" rx="362" ry="29" fill="#002e23" opacity=".45"/>\n<use href="#plant" transform="translate(618 151) rotate(50) scale(1.15)"/><use href="#plant" transform="translate(639 150) rotate(19) scale(.92)"/><use href="#banana" transform="translate(606 -16) rotate(21) scale(.92)"/>\n<g stroke="#512208" stroke-width="7"><rect x="650" y="201" width="65" height="84" rx="18" fill="url(#gold)"/><rect x="12" y="358" width="696" height="59" rx="24" fill="url(#wood)"/><rect x="25" y="32" width="670" height="349" rx="44" fill="url(#wood)"/><rect x="25" y="22" width="670" height="347" rx="44" fill="url(#wood)"/></g>\n<rect x="44" y="41" width="632" height="261" rx="30" fill="#882b13" stroke="url(#gold)" stroke-width="10"/>\n<path d="M37 304H683M51 337H669M49 395H218M490 395H667" stroke="#692707" stroke-width="4"/>\n<g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="83" cy="58" r="9"/><circle cx="83" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="120" cy="58" r="9"/><circle cx="120" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="157" cy="58" r="9"/><circle cx="157" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="194" cy="58" r="9"/><circle cx="194" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="231" cy="58" r="9"/><circle cx="231" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="268" cy="58" r="9"/><circle cx="268" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="305" cy="58" r="9"/><circle cx="305" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="342" cy="58" r="9"/><circle cx="342" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="379" cy="58" r="9"/><circle cx="379" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="416" cy="58" r="9"/><circle cx="416" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="453" cy="58" r="9"/><circle cx="453" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="490" cy="58" r="9"/><circle cx="490" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="527" cy="58" r="9"/><circle cx="527" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="564" cy="58" r="9"/><circle cx="564" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="601" cy="58" r="9"/><circle cx="601" cy="286" r="9"/></g><g class="light" fill="#fff8a2" stroke="#bc5a0a" stroke-width="3"><circle cx="638" cy="58" r="9"/><circle cx="638" cy="286" r="9"/></g>\n<path d="M40 149L65 173L40 197ZM680 149L655 173L680 197Z" fill="#ffec59" stroke="#7b2e0d" stroke-width="4"/>\n<use href="#plant" transform="translate(664 393) rotate(42) scale(.82)"/><use href="#plant" transform="translate(646 397) rotate(-1) scale(.64)"/><use href="#flower" transform="translate(642 358) scale(.83)"/><use href="#banana" transform="translate(34 261) scale(1.1)"/>\n</svg>\n<div class="reels" aria-label="五个抽奖转轮"><div class="reel"><div class="strip"></div></div><div class="reel"><div class="strip"></div></div><div class="reel"><div class="strip"></div></div><div class="reel"><div class="strip"></div></div><div class="reel"><div class="strip"></div></div></div>\n<svg class="mascot" viewBox="0 0 200 258"><g stroke="#55230d" stroke-width="5" fill="#a34f1e"><path d="M107 192C21 265 -21 154 33 155Q62 157 45 180" stroke-width="18" fill="none"/><ellipse cx="115" cy="171" rx="53" ry="64"/><ellipse cx="121" cy="179" rx="33" ry="43" fill="#ffd18a"/><path d="M90 148Q109 201 170 168L165 150Q132 158 119 136Z"/><ellipse cx="95" cy="226" rx="31" ry="19" fill="#ffc17e"/></g><path d="M70 126L116 163L155 124L68 115L26 141L58 141L53 157Z" fill="#fa4324" stroke="#752415" stroke-width="4"/><use href="#monkey" transform="translate(5 -8) rotate(-12 90 90) scale(1.45)"/><g fill="#ffcb88" stroke="#672812" stroke-width="3"><rect x="153" y="145" width="32" height="13" rx="7"/><rect x="153" y="155" width="30" height="13" rx="7"/><rect x="153" y="165" width="28" height="13" rx="7"/></g></svg>\n<button class="lever" aria-label="拉动拉杆"><svg viewBox="0 0 85 196"><rect x="31" y="40" width="23" height="145" rx="11" fill="#fdc34d" stroke="#652510" stroke-width="5"/><path d="M38 55V167" stroke="#ffefb2" stroke-width="6"/><circle cx="42" cy="42" r="37" fill="url(#red)" stroke="#71230b" stroke-width="5"/><ellipse cx="29" cy="25" rx="12" ry="7" fill="#fff4cc" transform="rotate(-38 29 25)"/></svg></button>\n<button class="spin">开始抽奖</button><div class="count">剩余 <b id="left">5</b> 次</div><button class="link" id="rule">抽奖规则</button><button class="link" id="historyBtn">我的记录</button><button id="sound" class="round" aria-label="音效"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path class="on" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path class="off" d="M16 9l6 6m0-6-6 6"/></svg></button><button class="round" id="dismiss" aria-label="关闭抽奖" autofocus><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5L19 19M19 5L5 19"/></svg></button></div></dialog>';

  const names = ["参与奖", "四等奖", "三等奖", "二等奖", "一等奖", "特等奖"],
    patterns = [
      "五个图案各不相同",
      "一对或两对",
      "三个相同，可带一对",
      "四个相同",
      "五个相同的普通图案",
      "五个猴王",
    ];
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function combo(k) {
    const pool = shuffle([0, 1, 2, 3, 4, 5]);
    if (k >= 4) return Array(5).fill(k === 5 ? 5 : pool.find((i) => i !== 5));
    return shuffle([...Array(k + 1).fill(pool[0]), ...pool.slice(1, 5 - k)]);
  }
  const $ = (s) => root.querySelector(s),
    icons = ["banana", "nut", "pine", "bag", "gem", "king"],
    labels = ["香蕉", "椰子", "菠萝", "金币袋", "钻石", "猴王"],
    strips = [...root.querySelectorAll(".strip")],
    btn = $(".spin"),
    lever = $(".lever"),
    fmt = (n) => safe(money.format(n));
  let busy = false,
    current = [0, 1, 5, 2, 4];
  function icon(i) {
    return (
      '<svg viewBox="0 0 120 120" role="img" aria-label="' +
      labels[i] +
      '"><use href="#' +
      icons[i] +
      '"/></svg>'
    );
  }
  function tile(i) {
    return '<div class="symbol">' + icon(i) + "</div>";
  }
  function paint() {
    strips.forEach((s, i) => (s.innerHTML = tile(current[i])));
  }
  function show(title, content) {
    const d = $("dialog");
    d.querySelector(".rain")?.remove();
    d.classList.remove("flash", "jackpot");
    $("#heading").textContent = title;
    $("#details").innerHTML = content;
    $("#details").scrollTop = 0;
    d.showModal();
  }
  const eventBox = $("#event"),
    resultBox = $("dialog"),
    entry = $("#entry");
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
  function render() {
    const left = snapshot?.left || 0;
    $("#left").textContent = left;
    $("#bubble").textContent = left;
    entry.hidden = !left || eventBox.open;
    btn.textContent = left
      ? snapshot.wins.length
        ? "再抽一次"
        : "开始抽奖"
      : "本期已抽完";
    btn.disabled = lever.disabled = busy || !left;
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
    eventBox.showModal();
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
      if (data?.event !== snapshot?.event || !data?.left) eventBox.close();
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
  $("#dismiss").onclick = () => {
    if (!busy) eventBox.close();
  };
  eventBox.addEventListener("click", (e) => {
    if (e.target === eventBox && !busy) eventBox.close();
  });
  eventBox.addEventListener("cancel", (e) => {
    if (busy) e.preventDefault();
  });
  eventBox.addEventListener("close", render);
  resultBox.addEventListener("close", () => {
    if (!snapshot?.left) eventBox.close();
  });
  $("#rule").onclick = () => {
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
        '<div class="rules"><p>奖励直接计入站内余额。图案无需相邻，按相同图案的最大个数判奖。</p><p>首次抽奖时按余额加历史消耗，减去累计签到和抽奖赠额确定本期档位。低于第二档起点仅获参与奖。</p><div style="overflow:auto"><table><thead><tr><th>起点</th><th>次数</th>' +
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
  $("#historyBtn").onclick = () =>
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
  paint();
  const soundBtn = $("#sound");
  let ctx,
    master,
    enabled = true;
  try {
    enabled = localStorage.getItem("rainforest.sound") !== "off";
  } catch {}
  function displaySound() {
    soundBtn.setAttribute("aria-pressed", String(enabled));
    soundBtn.title = enabled ? "关闭音效" : "开启音效";
    soundBtn.setAttribute("aria-label", soundBtn.title);
  }
  function unlock() {
    if (!enabled) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.78;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -13;
        limiter.knee.value = 8;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.16;
        master.connect(limiter);
        limiter.connect(ctx.destination);
        noiseClip = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
        const data = noiseClip.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        resetMix();
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch {}
  }
  function hit(freq, end, duration, volume, delay = 0, type = "sine") {
    if (!enabled || !master) return;
    try {
      const start = ctx.currentTime + delay,
        osc = ctx.createOscillator(),
        amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(end, start + duration);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(volume, start + 0.004);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(bus);
      osc.start(start);
      osc.stop(start + duration + 0.01);
    } catch {}
  }
  displaySound();
  soundBtn.onclick = () => {
    enabled = !enabled;
    displaySound();
    try {
      localStorage.setItem("rainforest.sound", enabled ? "on" : "off");
    } catch {}
    unlock();
    if (master)
      master.gain.setTargetAtTime(enabled ? 0.78 : 0, ctx.currentTime, 0.006);
    if (enabled) hit(790, 890, 0.15, 0.18);
  };
  let noiseClip, bus;
  function resetMix() {
    if (!master) return;
    const prev = bus;
    if (prev) {
      prev.gain.setTargetAtTime(0, ctx.currentTime, 0.014);
      setTimeout(() => prev.disconnect(), 130);
    }
    bus = ctx.createGain();
    bus.connect(master);
  }
  function burst(t, len, hz, vol, q = 1, attack = 0.003, to = hz) {
    if (!enabled || !bus) return;
    const at = ctx.currentTime + t;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      env = ctx.createGain();
    src.buffer = noiseClip;
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + len);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(vol, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + len);
    src.connect(filter);
    filter.connect(env);
    env.connect(bus);
    src.start(at, (t * 3.71) % 1);
    src.stop(at + len + 0.01);
  }
  function bell(f, t, v, d = 0.45) {
    hit(f, f, d, v, t);
    hit(f * 2.015, f * 2.01, d * 0.6, v * 0.36, t);
    hit(f * 3.57, f * 3.55, d * 0.23, v * 0.14, t);
  }
  function drum(t, v) {
    hit(168, 48, 0.21, v, t);
    burst(t, 0.048, 1820, v * 0.48);
  }
  function clap(t) {
    for (let j = 0; j < 3; j++)
      burst(t + 0.012 * j, 0.063, 1220 + j * 220, 0.29, 0.75);
    burst(t + 0.032, 0.19, 2300, 0.19);
  }
  function spinSound(short) {
    unlock();
    if (!enabled || !master) return;
    resetMix();
    drum(0, 0.65);
    burst(0.01, 0.12, 730, 0.65);
    if (short) return;
    hit(170, 1150, 0.26, 0.27, 0.03, "triangle");
    burst(0.02, 0.44, 420, 0.42, 2, 0.095, 4400);
    for (let i = 0; i < 10; i++) {
      const t = i * 0.21;
      if (i % 2) clap(t);
      else drum(t, 0.5);
      const bass = [
        130.81, 196, 164.81, 220, 146.83, 196, 174.61, 220, 196, 246.94,
      ][i];
      hit(bass, bass * 0.97, 0.24, 0.36, t, "triangle");
      burst(t + 0.105, 0.08, 6600, 0.13);
      const f = [523, 784, 659, 880, 587, 784, 698, 988, 880, 1175][i];
      bell(f, t + 0.055, 0.105, 0.19);
      if (i > 4) bell(f * 1.5, t + 0.16, 0.092, 0.14);
    }
    for (let i = 0; i < 81; i++) {
      const t = 0.09 + i * 0.041;
      burst(t, 0.038, i % 2 ? 2450 : 1470, 0.21, 1.8);
      hit(560 + (i % 4) * 62, 174, 0.05, 0.16, t, "triangle");
    }
    for (let j = 0; j < 12; j++) {
      const t = 2.81 + j * 0.052;
      burst(t, 0.074, 980 + j * 95, 0.12 + j * 0.018);
      hit(240 + j * 12, 130, 0.08, 0.13 + j * 0.009, t, "triangle");
    }
  }
  function stopSound(i) {
    drum(0, 0.65);
    burst(0, 0.145, 850, 0.58);
    bell([659, 784, 880, 988, 1175][i], 0.025, 0.29, 0.52);
    hit(290, 87, 0.16, 0.45, 0.015, "triangle");
  }
  function firework(t) {
    hit(540, 1880, 0.45, 0.125, t, "sine");
    burst(t, 0.43, 850, 0.21, 5, 0.15, 3600);
    const boom = t + 0.32;
    hit(128, 39, 0.55, 0.56, boom);
    burst(boom, 0.86, 200, 0.86, 0.65, 0.006, 82);
    burst(boom, 0.38, 2100, 0.44, 0.52);
    for (let i = 0; i < 18; i++) {
      const at = boom + 0.035 + i * 0.031 + 0.014 * Math.sin(i * 27);
      burst(at, 0.085, 2700 + ((i * 617) % 3900), 0.22 - i * 0.009, 1.2);
    }
  }
  function celebrate() {
    const dialog = $("dialog");
    dialog.classList.add("celebrate");
    const layer = document.createElement("div");
    layer.className = "party";
    layer.setAttribute("aria-hidden", "true");
    const colors = [
      "#ff4164",
      "#ffdf21",
      "#26eccb",
      "#ff8b28",
      "#b784ff",
      "#52ccff",
    ];
    let paper = "";
    for (let i = 0; i < 84; i++) {
      const side = i % 2;
      const x = (side ? -1 : 1) * (((i * 31) % 68) - 33);
      const y = -12 - ((i * 17) % 29);
      const delay = 0.32 + (i % 7) * 0.021 + (i >= 42 ? 0.6 : 0);
      paper +=
        '<i class="ribbon" style="left:' +
        side * 100 +
        "%;--color:" +
        colors[(i + Math.floor(i / 6)) % 6] +
        ";--x:" +
        x +
        "vw;--y:" +
        y +
        "vh;--lag:" +
        delay +
        's"></i>';
    }
    layer.innerHTML =
      '<div class="partyEdge">' +
      paper +
      '<span class="popper">🎉</span><span class="popper right">🎉</span></div>';
    dialog.append(layer);
    dialog.addEventListener(
      "close",
      () => {
        layer.remove();
        dialog.classList.remove("celebrate");
      },
      { once: true },
    );
  }
  function finishSound(win) {
    if (!enabled || !bus) return;
    if (win < 3) {
      for (let j = 0; j < win + 2; j++)
        bell(660 + j * 170, 0.08 + j * 0.11, 0.32, 0.4);
      return;
    }
    const big = win >= 4;
    const notes = big
      ? [523, 784, 1047, 988, 1319, 1175, 1568, 1319, 1568, 2093]
      : [523, 659, 988, 880, 1047, 1319];
    notes.forEach((f, i) => {
      const t = 0.09 + i * 0.106;
      bell(f, t, 0.21, 0.59);
      hit(f / 2, f / 2, 0.32, 0.22, t, "triangle");
      if (i % 2 === 0) drum(t, 0.44);
    });
    const last = notes.length * 0.106 + 0.09;
    for (const f of [262, 392, 523, 659, 784])
      hit(f, f, 1.08, 0.13, last, "triangle");
    for (let i = 0; i < (big ? 6 : 3); i++) clap(0.23 + 0.21 * i);
    firework(0.02);
    firework(0.62);
    if (big) firework(1.2);
    if (win === 5) {
      firework(1.8);
      firework(2.4);
    }
    for (let j = 0; j < (big ? 38 : 19); j++) {
      const t = 0.32 + j * 0.048 + 0.019 * Math.sin(j * 73),
        f = 1050 + ((j * 379) % 1200);
      burst(t, 0.054, 3900, 0.14);
      bell(f, t, 0.095, 0.28);
      hit(f * 0.53, f * 0.51, 0.12, 0.078, t + 0.027);
    }
  }
  function safeFX(fn, ...args) {
    try {
      fn(...args);
    } catch {}
  }
  async function play() {
    if (busy || !snapshot?.left || closed) return;
    busy = true;
    revision++;
    const short = matchMedia("(prefers-reduced-motion: reduce)").matches;
    btn.disabled =
      lever.disabled =
      $("#dismiss").disabled =
      $("#historyBtn").disabled =
      $("#rule").disabled =
        true;
    btn.textContent = "抽奖中";
    safeFX(unlock);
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
        $("#dismiss").disabled =
          $("#historyBtn").disabled =
          $("#rule").disabled =
            false;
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
    const k = win.prize,
      out = combo(k);
    safeFX(spinSound, short);
    $(".game").classList.add("rolling");
    lever.classList.add("pull");
    await Promise.all(
      strips.map(async (s, i) => {
        const n = 12 + i * 5;
        s.innerHTML =
          tile(current[i]) +
          Array.from({ length: n - 1 }, () =>
            tile(Math.floor(Math.random() * 6)),
          ).join("") +
          tile(out[i]);
        try {
          await s.animate(
            [
              { transform: "translateY(0)" },
              { transform: "translateY(-" + n * 100 + "%)" },
            ],
            {
              duration: short ? 80 : [1200, 1700, 2200, 2700, 3500][i],
              easing: "cubic-bezier(.25,.44,.2,1)",
            },
          ).finished;
        } catch {}
        if (!closed && (!short || i === 4)) safeFX(stopSound, i);
        s.innerHTML = tile(out[i]);
      }),
    );
    if (closed) return;
    $(".game").classList.remove("rolling");
    current = out;
    lever.classList.remove("pull");
    busy =
      $("#dismiss").disabled =
      $("#historyBtn").disabled =
      $("#rule").disabled =
        false;
    render();
    safeFX(finishSound, k);
    show(
      "恭喜获得" + names[k],
      '<div class="combo">' +
        out.map(icon).join("") +
        "</div><p>" +
        patterns[k] +
        '</p><div class="amount">+' +
        fmt(win.award) +
        "</div><p>已计入余额 · " +
        (snapshot.left ? "还可抽 " + snapshot.left + " 次" : "本期机会已用完") +
        "</p>",
    );
    if (k > 0) $("dialog").classList.add("flash");
    if (k === 5) $("dialog").classList.add("jackpot");
    if (k >= 3) celebrate();
    if (k >= 2) {
      const rain = document.createElement("div");
      rain.className = "rain";
      rain.innerHTML = Array.from(
        { length: [0, 0, 8, 18, 32, 54][k] },
        (_, i) =>
          '<svg viewBox="0 0 120 120" style="left:' +
          ((i * 37) % 95) +
          "%;animation-delay:" +
          i * 0.045 +
          's"><use href="#coin"/></svg>',
      ).join("");
      $("dialog").append(rain);
    }
  }
  btn.onclick = lever.onclick = () => play();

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
      name: "",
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
    ctx?.close();
    host.remove();
  };
};
