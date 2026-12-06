function hashPhaseMs(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 3600;
  }
  return 1000 + hash;
}

/**
 * Generates scoped internal SVG CSS animations tailored to each product's
 * geometry (drawing strokes, rippling waves, popping triangles, rotating
 * blossoms, blinking eyes, chromatic layers, etc.).
 *
 * Each SVG renders inside its own isolated `data:image/svg+xml` document,
 * so class names and keyframes never collide across instances.
 */
export function getInternalLogoCss(slug: string): string {
  const phase = hashPhaseMs(slug);
  const delay = `${-phase}ms`;
  const d = (offsetMs: number) => `${-phase + offsetMs}ms`;
  const base = `
    svg *:not([transform]){transform-box:fill-box;transform-origin:center}
    @media(prefers-reduced-motion:reduce){*{animation:none!important;clip-path:none!important;stroke-dashoffset:0!important}}
  `;

  switch (slug) {
    case "netflix":
      return `${base}
        .nf-left{animation:nf-l 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .nf-diag{animation:nf-d 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .nf-right{animation:nf-r 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes nf-l{0%,62%,100%{clip-path:inset(0 0 0 0)}66%{clip-path:inset(100% 0 0 0)}77%{clip-path:inset(0 0 0 0)}}
        @keyframes nf-d{0%,62%,100%{clip-path:inset(0 0 0 0)}66%,74%{clip-path:inset(0 0 100% 0)}85%{clip-path:inset(0 0 0 0)}}
        @keyframes nf-r{0%,62%,100%{clip-path:inset(0 0 0 0)}66%,82%{clip-path:inset(100% 0 0 0)}93%{clip-path:inset(0 0 0 0)}}
      `;

    case "notion":
      return `${base}
        .nt-letter{animation:nt-draw 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes nt-draw{0%,64%,100%{clip-path:inset(0 0 0 0);opacity:1}69%{clip-path:inset(0 100% 0 0);opacity:.25}88%{clip-path:inset(0 0 0 0);opacity:1}}
      `;

    case "spotify":
      return `${base}
        .sp-arc-1,.sp-arc-2,.sp-arc-3{stroke-dasharray:100;stroke-dashoffset:0}
        .sp-arc-1{animation:sp-w 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .sp-arc-2{animation:sp-w 4.8s cubic-bezier(.22,1,.36,1) ${d(160)} infinite}
        .sp-arc-3{animation:sp-w 4.8s cubic-bezier(.22,1,.36,1) ${d(320)} infinite}
        @keyframes sp-w{0%,60%,100%{stroke-dashoffset:0;transform:translateY(0)}68%{stroke-dashoffset:100;transform:translateY(4px)}84%{stroke-dashoffset:0;transform:translateY(-3px)}92%{transform:translateY(0)}}
      `;

    case "youtube":
      return `${base}
        path:nth-of-type(2){animation:yt-play 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes yt-play{0%,66%,100%{transform:scale(1) translateX(0)}75%{transform:scale(1.18) translateX(4px)}83%{transform:scale(.9) translateX(-1px)}90%{transform:scale(1.04) translateX(1px)}}
      `;

    case "cursor":
    case "cursor-api":
      return `${base}
        .cur-f1{animation:cur-glint 5s ease-in-out ${delay} infinite}
        .cur-f2{animation:cur-glint 5s ease-in-out ${d(260)} infinite}
        .cur-f3{animation:cur-glint 5s ease-in-out ${d(520)} infinite}
        .cur-arrow{animation:cur-click 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes cur-glint{0%,62%,100%{opacity:1}76%{opacity:.52}90%{opacity:1}}
        @keyframes cur-click{0%,68%,100%{transform:scale(1)}78%{transform:scale(.88) translate(.4px,.4px)}87%{transform:scale(1.04)}}
      `;

    case "canva":
      return `${base}
        g{animation:cnv-brush 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes cnv-brush{0%,66%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(-8deg) scale(1.05)}88%{transform:rotate(5deg) scale(.98)}}
      `;

    case "chatgpt":
    case "chatgpt-plus":
    case "api-gpt":
    case "codex-astra-api":
    case "qwen-api":
      return `${base}
        path{animation:hex-spin 5.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes hex-spin{0%,64%{transform:rotate(0deg) scale(1)}84%{transform:rotate(64deg) scale(1.05)}94%,100%{transform:rotate(60deg) scale(1)}}
      `;

    case "claude":
      return `${base}
        path{animation:cld-bloom 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes cld-bloom{0%,64%{transform:rotate(0deg) scale(1)}82%{transform:rotate(33deg) scale(1.07)}94%,100%{transform:rotate(30deg) scale(1)}}
      `;

    case "perplexity":
      return `${base}
        path{animation:ppx-turn 5.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ppx-turn{0%,66%,100%{transform:rotate(0deg) scale(1)}80%{transform:rotate(18deg) scale(1.06)}90%{transform:rotate(-4deg) scale(.98)}}
      `;

    case "gemini":
    case "gemini-api":
      return `${base}
        path{animation:gem-star 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(2){animation-name:gem-shimmer;animation-delay:${d(120)}}
        path:nth-of-type(3){animation-name:gem-shimmer;animation-delay:${d(260)}}
        path:nth-of-type(4){animation-name:gem-shimmer;animation-delay:${d(400)}}
        @keyframes gem-star{0%,66%,100%{transform:rotate(0deg) scale(1)}80%{transform:rotate(16deg) scale(1.08)}91%{transform:rotate(-4deg) scale(.97)}}
        @keyframes gem-shimmer{0%,66%,100%{transform:rotate(0deg) scale(1);opacity:1}80%{transform:rotate(16deg) scale(1.08);opacity:.45}91%{transform:rotate(-4deg) scale(.97);opacity:1}}
      `;

    case "grok":
    case "grok-api":
      return `${base}
        .gk-1{animation:gk-a 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .gk-2{animation:gk-b 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes gk-a{0%,66%,100%{transform:translate(0,0)}78%{transform:translate(1.2px,-1.2px)}88%{transform:translate(-.3px,.3px)}}
        @keyframes gk-b{0%,66%,100%{transform:translate(0,0)}78%{transform:translate(-.9px,.9px)}88%{transform:translate(.2px,-.2px)}}
      `;

    case "elevenlabs":
      return `${base}
        .el-b1{animation:el-v 4.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .el-b2{animation:el-v 4.4s cubic-bezier(.22,1,.36,1) ${d(280)} infinite}
        @keyframes el-v{0%,56%,100%{transform:scaleY(1)}68%{transform:scaleY(.52)}78%{transform:scaleY(1.06)}88%{transform:scaleY(.76)}}
      `;

    case "wispr-flow":
      return `${base}
        .wf-1{animation:wf-b 4.2s ease-in-out ${delay} infinite}
        .wf-2{animation:wf-b 4.2s ease-in-out ${d(110)} infinite}
        .wf-3{animation:wf-b 4.2s ease-in-out ${d(220)} infinite}
        .wf-4{animation:wf-b 4.2s ease-in-out ${d(330)} infinite}
        .wf-5{animation:wf-b 4.2s ease-in-out ${d(440)} infinite}
        @keyframes wf-b{0%,54%,100%{transform:scaleY(1)}66%{transform:scaleY(.42)}76%{transform:scaleY(1.22)}86%{transform:scaleY(.72)}}
      `;

    case "minimax":
      return `${base}
        .mm-w1{animation:mm-b 4.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .mm-w2{animation:mm-b 4.6s cubic-bezier(.22,1,.36,1) ${d(240)} infinite}
        @keyframes mm-b{0%,58%,100%{transform:scaleY(1)}70%{transform:scaleY(.74)}80%{transform:scaleY(1.1)}90%{transform:scaleY(.92)}}
      `;

    case "figma":
      return `${base}
        path:nth-of-type(1){animation:fg-p 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(2){animation:fg-p 5.4s cubic-bezier(.22,1,.36,1) ${d(90)} infinite}
        path:nth-of-type(3){animation:fg-p 5.4s cubic-bezier(.22,1,.36,1) ${d(180)} infinite}
        path:nth-of-type(4){animation:fg-p 5.4s cubic-bezier(.22,1,.36,1) ${d(270)} infinite}
        path:nth-of-type(5){animation:fg-p 5.4s cubic-bezier(.22,1,.36,1) ${d(360)} infinite}
        @keyframes fg-p{0%,62%,100%{transform:scale(1)}73%{transform:scale(.76)}83%{transform:scale(1.08)}}
      `;

    case "windows":
      return `${base}
        .win-1{animation:wn-p 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .win-2{animation:wn-p 5.2s cubic-bezier(.22,1,.36,1) ${d(110)} infinite}
        .win-3{animation:wn-p 5.2s cubic-bezier(.22,1,.36,1) ${d(220)} infinite}
        .win-4{animation:wn-p 5.2s cubic-bezier(.22,1,.36,1) ${d(330)} infinite}
        @keyframes wn-p{0%,60%,100%{transform:scale(1);opacity:1}72%{transform:scale(.82);opacity:.72}84%{transform:scale(1.03);opacity:1}}
      `;

    case "replit":
      return `${base}
        .rep-1{animation:rp-l 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .rep-2{animation:rp-r 5.2s cubic-bezier(.22,1,.36,1) ${d(120)} infinite}
        .rep-3{animation:rp-l 5.2s cubic-bezier(.22,1,.36,1) ${d(240)} infinite}
        @keyframes rp-l{0%,62%,100%{transform:translateX(0)}74%{transform:translateX(-1.4px)}85%{transform:translateX(.4px)}}
        @keyframes rp-r{0%,62%,100%{transform:translateX(0)}74%{transform:translateX(1.4px)}85%{transform:translateX(-.4px)}}
      `;

    case "telegram":
      return `${base}
        path:nth-of-type(2){animation:tg-fly 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes tg-fly{0%,64%,100%{transform:translate(0,0) scale(1)}76%{transform:translate(11px,-10px) scale(.94)}85%{transform:translate(-4px,3px) scale(1.02)}}
      `;

    case "zoom":
      return `${base}
        .zm-lens{animation:zm-l 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        .zm-body{animation:zm-b 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes zm-l{0%,64%,100%{transform:translateX(0) scale(1)}76%{transform:translateX(7px) scale(1.08)}87%{transform:translateX(-2px) scale(.98)}}
        @keyframes zm-b{0%,64%,100%{transform:scale(1)}76%{transform:scale(.95,1.04)}87%{transform:scale(1.02,.98)}}
      `;

    case "facebook":
      return `${base}
        path:nth-of-type(2){animation:fb-rise 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes fb-rise{0%,66%,100%{transform:translateY(0)}77%{transform:translateY(-10px)}87%{transform:translateY(2px)}}
      `;

    case "gmail":
      return `${base}
        path:nth-of-type(3){transform-box:view-box;transform-origin:0 0;animation:gm-flap 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes gm-flap{0%,66%,100%{transform:translate(-11.636px,-37.818px) scale(1.45454)}78%{transform:translate(-11.636px,-44px) scale(1.45454)}88%{transform:translate(-11.636px,-36.5px) scale(1.45454)}}
      `;

    case "outlook":
      return `${base}
        path:nth-of-type(1),path:nth-of-type(2){animation:ol-mail 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ol-mail{0%,66%,100%{transform:translateX(0)}78%{transform:translateX(1.8px)}88%{transform:translateX(-.3px)}}
      `;

    case "tiktok":
      return `${base}
        path:nth-of-type(1){animation:tt-m 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(3){animation:tt-c 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes tt-m{0%,64%,100%{transform:translate(0,0)}73%{transform:translate(8px,5px)}80%{transform:translate(-4px,-2px)}88%{transform:translate(3px,2px)}}
        @keyframes tt-c{0%,64%,100%{transform:translate(0,0)}73%{transform:translate(-8px,-5px)}80%{transform:translate(4px,2px)}88%{transform:translate(-3px,-2px)}}
      `;

    case "linkedin":
      return `${base}
        circle{animation:li-dot 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes li-dot{0%,66%,100%{transform:translateY(0) scale(1)}76%{transform:translateY(-2.4px) scale(1.14)}86%{transform:translateY(.4px) scale(.94)}}
      `;

    case "duolingo":
      return `${base}
        .duo-eyes{animation:duo-blink 5s ease-in-out ${delay} infinite}
        .duo-beak{animation:duo-chirp 5s ease-in-out ${delay} infinite}
        @keyframes duo-blink{0%,64%,74%,82%,100%{transform:scaleY(1)}69%,78%{transform:scaleY(.12)}}
        @keyframes duo-chirp{0%,66%,100%{transform:scale(1)}75%{transform:scale(1.12,.88)}84%{transform:scale(1)}}
      `;

    case "quizlet":
      return `${base}
        path{animation:qz-flip 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes qz-flip{0%,64%,100%{transform:scaleX(1)}76%{transform:scaleX(.08)}88%{transform:scaleX(1.04)}}
      `;

    case "crunchyroll":
      return `${base}
        .cr-eye{animation:cr-glance 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes cr-glance{0%,64%,100%{transform:translate(0,0) rotate(0deg)}76%{transform:translate(-1.2px,-.8px) rotate(-14deg)}88%{transform:translate(.5px,.4px) rotate(6deg)}}
      `;

    case "railway":
      return `${base}
        .rw-train,.rw-rail{animation:rw-go 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes rw-go{0%,62%,100%{transform:translateX(0)}74%{transform:translateX(1.8px)}84%{transform:translateX(-1.2px)}92%{transform:translateX(0)}}
      `;

    case "openart":
    case "higgsfield":
    case "meitu":
      return `${base}
        .draw-stroke{stroke-dasharray:100;stroke-dashoffset:0;animation:pen-draw 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes pen-draw{0%,62%,100%{stroke-dashoffset:0}69%{stroke-dashoffset:100}92%{stroke-dashoffset:0}}
      `;

    case "wink":
      return `${base}
        circle{animation:wk-eye 4.8s ease-in-out ${delay} infinite}
        path{animation:wk-smile 4.8s ease-in-out ${delay} infinite}
        @keyframes wk-eye{0%,62%,78%,100%{transform:scaleY(1)}70%{transform:scaleY(.14)}}
        @keyframes wk-smile{0%,62%,100%{transform:translateY(0)}70%{transform:translateY(.5px)}}
      `;

    case "kimi":
    case "kimi-api":
      return `${base}
        path:nth-of-type(1){animation:km-dot 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes km-dot{0%,64%,100%{transform:translate(0,0) scale(1)}76%{transform:translate(1.2px,-1.6px) scale(1.18)}88%{transform:translate(-.3px,.4px) scale(.94)}}
      `;

    case "genspark":
      return `${base}
        path{animation:gs-star 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        circle:nth-of-type(1){animation:gs-dot 5.2s ease-in-out ${delay} infinite}
        circle:nth-of-type(2){animation:gs-dot 5.2s ease-in-out ${d(220)} infinite}
        @keyframes gs-star{0%,64%,100%{transform:rotate(0deg) scale(1)}80%{transform:rotate(45deg) scale(1.06)}}
        @keyframes gs-dot{0%,64%,100%{transform:scale(1);opacity:1}76%{transform:scale(1.45);opacity:.45}88%{transform:scale(.85);opacity:1}}
      `;

    case "veo3":
      return `${base}
        circle{animation:v3-orb 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes v3-orb{0%,62%,100%{transform:translateY(0) scale(1)}75%{transform:translateY(-2.4px) scale(1.24)}88%{transform:translateY(.4px) scale(.94)}}
      `;

    case "heygen":
      return `${base}
        path:nth-of-type(3){animation:hg-in 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(2){animation:hg-mid 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes hg-in{0%,64%{transform:rotate(0deg) scale(1)}84%{transform:rotate(-64deg) scale(1.12)}94%,100%{transform:rotate(-60deg) scale(1)}}
        @keyframes hg-mid{0%,64%,100%{transform:scale(1)}78%{transform:scale(1.06)}}
      `;

    case "kling":
      return `${base}
        path:nth-of-type(1),path:nth-of-type(2){animation:kl-spin 5.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(3),path:nth-of-type(4){animation:kl-pulse 5.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes kl-spin{0%,64%,100%{transform:rotate(0deg)}80%{transform:rotate(14deg)}92%{transform:rotate(-3deg)}}
        @keyframes kl-pulse{0%,64%,100%{opacity:1}78%{opacity:.72}}
      `;

    case "microsoft-365":
      return `${base}
        path:nth-of-type(1),path:nth-of-type(2){animation:ms-u 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(3),path:nth-of-type(4){animation:ms-l 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ms-u{0%,64%,100%{transform:translate(0,0)}78%{transform:translate(-.9px,-.9px)}}
        @keyframes ms-l{0%,64%,100%{transform:translate(0,0)}78%{transform:translate(.9px,.9px)}}
      `;

    case "manus":
      return `${base}
        path:nth-of-type(2){transform-origin:60% 80%;animation:mn-wave 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(1),path:nth-of-type(3){animation:mn-spark 5.2s ease-in-out ${delay} infinite}
        @keyframes mn-wave{0%,64%,100%{transform:rotate(0deg)}74%{transform:rotate(-9deg)}82%{transform:rotate(7deg)}90%{transform:rotate(-3deg)}}
        @keyframes mn-spark{0%,64%,100%{opacity:1;transform:scale(1)}76%{opacity:.35;transform:scale(1.12)}88%{opacity:1;transform:scale(1)}}
      `;

    case "gamma":
      return `${base}
        circle{animation:gm-core 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path{animation:gm-arc 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes gm-core{0%,64%,100%{transform:scale(1)}78%{transform:scale(1.32)}88%{transform:scale(.92)}}
        @keyframes gm-arc{0%,64%,100%{transform:rotate(0deg)}78%{transform:rotate(12deg)}}
      `;

    case "hma-vpn":
    case "gpm-login":
      return `${base}
        circle{animation:sec-eye 5.2s ease-in-out ${delay} infinite}
        path:nth-of-type(1){animation:sec-sh 5.2s ease-in-out ${delay} infinite}
        @keyframes sec-eye{0%,62%,74%,100%{transform:scaleY(1)}68%{transform:scaleY(.18)}}
        @keyframes sec-sh{0%,62%,100%{transform:scale(1)}76%{transform:scale(1.04)}}
      `;

    case "capcut":
      return `${base}
        path{animation:cc-snip 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes cc-snip{0%,64%,100%{transform:scale(1,1)}74%{transform:scale(.91,1.08)}82%{transform:scale(1.06,.94)}90%{transform:scale(.98,1.02)}}
      `;

    case "n8n":
      return `${base}
        path{animation:n8-flow 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes n8-flow{0%,60%,100%{clip-path:inset(0 0 0 0)}66%{clip-path:inset(0 100% 0 0)}88%{clip-path:inset(0 0 0 0)}}
      `;

    case "autodesk":
    case "scribd":
      return `${base}
        path{animation:rib-draw 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes rib-draw{0%,62%,100%{clip-path:inset(0 0 0 0)}68%{clip-path:inset(100% 0 0 0)}89%{clip-path:inset(0 0 0 0)}}
      `;

    case "nordvpn":
    case "expressvpn":
    case "surfshark":
    case "proton":
    case "kaspersky":
      return `${base}
        path{animation:vpn-scan 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes vpn-scan{0%,64%,100%{transform:scale(1);opacity:1}76%{transform:scale(1.06);opacity:.82}88%{transform:scale(.98);opacity:1}}
      `;

    case "lovable":
      return `${base}
        path{animation:lv-beat 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes lv-beat{0%,62%,100%{transform:scale(1)}70%{transform:scale(1.1)}77%{transform:scale(.96)}84%{transform:scale(1.07)}}
      `;

    case "suno":
      return `${base}
        path{animation:sn-wave 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes sn-wave{0%,64%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(18deg) scale(1.06)}90%{transform:rotate(-5deg) scale(.98)}}
      `;

    case "deepseek-api":
      return `${base}
        path{animation:ds-swim 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ds-swim{0%,64%,100%{transform:translateY(0) rotate(0deg)}75%{transform:translateY(-1.5px) rotate(-6deg)}85%{transform:translateY(.6px) rotate(4deg)}}
      `;

    case "discord":
    case "freepik":
      return `${base}
        path{animation:pl-bob 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes pl-bob{0%,64%,100%{transform:rotate(0deg) translateY(0)}74%{transform:rotate(-8deg) translateY(-1.2px)}83%{transform:rotate(7deg) translateY(-.6px)}91%{transform:rotate(-2deg)}}
      `;

    case "icloud":
      return `${base}
        path{animation:ic-float 5.6s ease-in-out ${delay} infinite}
        @keyframes ic-float{0%,60%,100%{transform:translateY(0)}78%{transform:translateY(-2px)}}
      `;

    case "xingtu":
      return `${base}
        circle{animation:xt-orb 5.2s ease-in-out ${delay} infinite}
        @keyframes xt-orb{0%,62%,100%{transform:scale(1)}76%{transform:scale(1.08)}88%{transform:scale(.95)}}
      `;

    case "dreamina":
      return `
        @media(prefers-reduced-motion:reduce){*{animation:none!important}}
        svg{transform-origin:50% 50%;animation:dr-twk 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes dr-twk{0%,64%,100%{transform:scale(1) rotate(0deg);opacity:1}78%{transform:scale(1.06) rotate(5deg);opacity:.94}90%{transform:scale(.97) rotate(-2deg);opacity:1}}
      `;

    case "anthropic-api":
      return `${base}
        path{animation:ant-rise 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ant-rise{0%,64%,100%{transform:translateY(0) scale(1)}78%{transform:translateY(-1.2px) scale(1.05)}89%{transform:translateY(.2px) scale(.98)}}
      `;

    case "muse-api":
      return `${base}
        path{animation:ms-api 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ms-api{0%,62%,100%{transform:scale(1);opacity:1}76%{transform:scale(1.06);opacity:.82}89%{transform:scale(.98);opacity:1}}
      `;

    case "openrouter":
      return `${base}
        path{animation:or-route 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes or-route{0%,62%,100%{clip-path:inset(0 0 0 0)}68%{clip-path:inset(0 100% 0 0)}89%{clip-path:inset(0 0 0 0)}}
      `;

    case "resend":
      return `${base}
        path{animation:rs-send 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes rs-send{0%,64%,100%{transform:translateX(0);opacity:1}76%{transform:translateX(1.6px);opacity:.78}88%{transform:translateX(-.3px);opacity:1}}
      `;

    case "elevenreader":
      return `${base}
        path{animation:er-bloom 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes er-bloom{0%,64%,100%{transform:scale(1) translateY(0)}78%{transform:scale(1.07) translateY(-1.5px)}90%{transform:scale(.98) translateY(.3px)}}
      `;

    case "microsoft-copilot":
      return `${base}
        path{animation:cp-flow 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(even){animation-delay:${d(180)}}
        @keyframes cp-flow{0%,64%,100%{transform:scale(1) translateY(0)}78%{transform:scale(1.05) translateY(-.8px)}90%{transform:scale(.98) translateY(.2px)}}
      `;

    case "granola":
      return `${base}
        path{animation:gr-nod 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes gr-nod{0%,64%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(-5deg) scale(1.04)}90%{transform:rotate(2deg) scale(.99)}}
      `;

    case "xbox":
      return `${base}
        path{animation:xb-pulse 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes xb-pulse{0%,64%,100%{transform:scale(1) rotate(0deg)}76%{transform:scale(1.07) rotate(-6deg)}88%{transform:scale(.98) rotate(2deg)}}
      `;

    case "apple-music":
      return `${base}
        path{animation:am-beat 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes am-beat{0%,62%,100%{transform:scale(1) rotate(0deg)}72%{transform:scale(1.05) rotate(-3deg)}84%{transform:scale(.98) rotate(1.5deg)}}
      `;

    case "coursera":
      return `${base}
        path{animation:co-turn 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes co-turn{0%,64%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(-10deg) scale(1.05)}90%{transform:rotate(3deg) scale(.99)}}
      `;

    case "udemy":
      return `${base}
        path:nth-of-type(1){animation:ud-up 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ud-up{0%,64%,100%{transform:translateY(0)}76%{transform:translateY(-16px)}88%{transform:translateY(3px)}}
      `;

    case "edx":
    case "skillshare":
      return `${base}
        path{animation:ed-sweep 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ed-sweep{0%,62%,100%{clip-path:inset(0 0 0 0)}68%{clip-path:inset(0 100% 0 0)}90%{clip-path:inset(0 0 0 0)}}
      `;

    case "kahoot":
      return `${base}
        path{animation:kh-pop 4.8s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes kh-pop{0%,62%,100%{transform:rotate(0deg) scale(1)}72%{transform:rotate(-7deg) scale(1.08)}84%{transform:rotate(4deg) scale(.97)}}
      `;

    case "framer":
      return `${base}
        path{animation:fr-step 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes fr-step{0%,62%,100%{transform:translateY(0) scale(1)}75%{transform:translateY(-1.4px) scale(1.05)}88%{transform:translateY(.4px) scale(.98)}}
      `;

    case "picsart":
      return `${base}
        path{animation:pa-spin 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes pa-spin{0%,64%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(12deg) scale(1.06)}90%{transform:rotate(-3deg) scale(.98)}}
      `;

    case "mobbin":
      return `${base}
        path{animation:mb-slide 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes mb-slide{0%,64%,100%{transform:translateX(0) scale(1)}76%{transform:translateX(1.6px) scale(1.04)}88%{transform:translateX(-.6px) scale(.99)}}
      `;

    case "miro":
      return `${base}
        path:nth-of-type(2){animation:mr-skew 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes mr-skew{0%,64%,100%{transform:scale(1)}76%{transform:scale(1.08,.96)}88%{transform:scale(.97,1.02)}}
      `;

    case "ilovepdf":
      return `${base}
        path{animation:ip-beat 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ip-beat{0%,62%,100%{transform:scale(1)}70%{transform:scale(1.09)}78%{transform:scale(.96)}86%{transform:scale(1.05)}}
      `;

    case "grammarly":
      return `${base}
        path:nth-of-type(2){animation:gr-check 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes gr-check{0%,64%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(14deg) scale(1.06)}90%{transform:rotate(-3deg) scale(.98)}}
      `;

    case "jetbrains":
      return `${base}
        path{animation:jb-beam 5.6s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(odd){animation-delay:${d(140)}}
        @keyframes jb-beam{0%,64%,100%{opacity:1;transform:scale(1)}78%{opacity:.86;transform:scale(1.04)}90%{opacity:1;transform:scale(.99)}}
      `;

    case "linear":
      return `${base}
        path{animation:ln-turn 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ln-turn{0%,64%,100%{transform:rotate(0deg) scale(1)}78%{transform:rotate(18deg) scale(1.05)}90%{transform:rotate(-4deg) scale(.98)}}
      `;

    case "readwise":
      return `${base}
        path{animation:rw-flip 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes rw-flip{0%,64%,100%{transform:scaleX(1)}76%{transform:scaleX(.86) translateY(-.8px)}88%{transform:scaleX(1.03)}}
      `;

    case "airtable":
      return `${base}
        path:nth-of-type(1){animation:at-top 5.2s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(2){animation:at-side 5.2s cubic-bezier(.22,1,.36,1) ${d(120)} infinite}
        path:nth-of-type(3){animation:at-side 5.2s cubic-bezier(.22,1,.36,1) ${d(240)} infinite}
        @keyframes at-top{0%,64%,100%{transform:translateY(0)}76%{transform:translateY(-6px)}88%{transform:translateY(1px)}}
        @keyframes at-side{0%,64%,100%{transform:scale(1)}76%{transform:scale(1.04)}88%{transform:scale(.98)}}
      `;

    case "warp-build":
      return `${base}
        path{animation:wp-dash 5s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes wp-dash{0%,64%,100%{transform:translateX(0) scale(1)}76%{transform:translateX(1.5px) scale(1.06)}88%{transform:translateX(-.4px) scale(.98)}}
      `;

    case "github-education":
      return `${base}
        path{animation:gh-bob 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes gh-bob{0%,64%,100%{transform:translateY(0) rotate(0deg)}76%{transform:translateY(-1.2px) rotate(-5deg)}88%{transform:translateY(.2px) rotate(2deg)}}
      `;

    case "google-one":
      return `${base}
        path{animation:g1-lift 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        path:nth-of-type(2){animation-delay:${d(90)}}
        path:nth-of-type(3){animation-delay:${d(180)}}
        path:nth-of-type(4){animation-delay:${d(270)}}
        @keyframes g1-lift{0%,64%,100%{transform:translateY(0)}76%{transform:translateY(-4px)}88%{transform:translateY(1px)}}
      `;

    case "prime-video":
    case "shahid-vip":
    case "wordwall":
    case "pdf2go":
    case "vibi-pro":
    case "genvoice-pro":
      return `${base}
        image{animation:img-breathe 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes img-breathe{0%,64%,100%{transform:translateY(0) scale(1)}78%{transform:translateY(-1.6px) scale(1.045)}90%{transform:translateY(.3px) scale(.99)}}
      `;

    case "antigravity":
      return `${base}
        .ag-mark{transform-box:view-box;transform-origin:12px 12px;animation:ag-float 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes ag-float{0%,66%,100%{transform:translateY(0) scale(1)}78%{transform:translateY(-1.2px) scale(1.05)}89%{transform:translateY(.3px) scale(.98)}}
      `;

    default:
      return `${base}
        path:not([transform]),circle:not([transform]),rect:not([transform]),g:not([transform]){animation:std-pop 5.4s cubic-bezier(.22,1,.36,1) ${delay} infinite}
        @keyframes std-pop{0%,66%,100%{transform:translateY(0) scale(1)}78%{transform:translateY(-1.2px) scale(1.05)}89%{transform:translateY(.3px) scale(.98)}}
      `;
  }
}
