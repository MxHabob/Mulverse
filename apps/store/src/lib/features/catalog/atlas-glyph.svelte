<script lang="ts">
type Props = {
  categoryId: string;
  size?: number;
  active?: boolean;
  class?: string;
};

let {
  categoryId,
  size = 18,
  active = false,
  class: className = "",
}: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class={`atlas-glyph ${className}`}
  data-realm={categoryId || "all"}
  data-active={active ? "true" : "false"}
  aria-hidden="true"
>
  {#if categoryId === "" || categoryId === "all"}
    <!-- All Realms: Architectural Atlas Meridian & Orbit -->
    <circle cx="12" cy="12" r="7.5" fill="currentColor" opacity="0.12" />
    <circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-width="1.65" />
    <ellipse
      class="glyph-orbit"
      cx="12"
      cy="12"
      rx="10.4"
      ry="3.6"
      transform="rotate(-24 12 12)"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
    />
    <circle class="glyph-core" cx="12" cy="12" r="1.65" fill="currentColor" />
  {:else if categoryId === "ai"}
    <!-- AI: Precision Neural Star & Satellite Nodes -->
    <path
      class="glyph-star-fill"
      d="M12 3.2L14.2 9.8L20.8 12L14.2 14.2L12 20.8L9.8 14.2L3.2 12L9.8 9.8L12 3.2Z"
      fill="currentColor"
      opacity="0.16"
    />
    <path
      class="glyph-star"
      d="M12 3.2L14.2 9.8L20.8 12L14.2 14.2L12 20.8L9.8 14.2L3.2 12L9.8 9.8L12 3.2Z"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linejoin="round"
    />
    <circle class="glyph-node-a" cx="18.6" cy="5.4" r="1.4" fill="currentColor" />
    <circle class="glyph-node-b" cx="5.4" cy="18.6" r="1.1" fill="currentColor" opacity="0.7" />
  {:else if categoryId === "api"}
    <!-- API Keys & Credits: Hexagonal Key & Precision Wards -->
    <g class="glyph-key">
      <polygon
        points="8.5,5.5 13,8.1 13,13.3 8.5,15.9 4,13.3 4,8.1"
        fill="currentColor"
        opacity="0.16"
      />
      <polygon
        points="8.5,5.5 13,8.1 13,13.3 8.5,15.9 4,13.3 4,8.1"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linejoin="round"
      />
      <circle cx="8.5" cy="10.7" r="1.35" fill="currentColor" />
      <path
        d="M13 10.7H20.5"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linecap="round"
      />
      <path
        class="glyph-ward"
        d="M17.2 10.7V14.2M20.2 10.7V13.4"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linecap="round"
      />
    </g>
  {:else if categoryId === "gaming"}
    <!-- Gaming: Precision Geometric Controller -->
    <rect
      x="3"
      y="7"
      width="18"
      height="10.5"
      rx="4.2"
      fill="currentColor"
      opacity="0.14"
    />
    <rect
      x="3"
      y="7"
      width="18"
      height="10.5"
      rx="4.2"
      stroke="currentColor"
      stroke-width="1.65"
    />
    <path
      d="M7.5 10.5V14M5.75 12.25H9.25"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
    />
    <circle cx="15.3" cy="11.2" r="1.05" fill="currentColor" />
    <circle cx="17.6" cy="13.2" r="1.05" fill="currentColor" />
  {:else if categoryId === "entertainment"}
    <!-- Entertainment: Cinema Frame & Play Prism -->
    <rect
      x="3"
      y="5"
      width="18"
      height="14"
      rx="2.75"
      fill="currentColor"
      opacity="0.13"
    />
    <rect
      x="3"
      y="5"
      width="18"
      height="14"
      rx="2.75"
      stroke="currentColor"
      stroke-width="1.65"
    />
    <path
      class="glyph-play"
      d="M10.2 9.2L15.4 12L10.2 14.8V9.2Z"
      fill="currentColor"
      stroke="currentColor"
      stroke-width="1.2"
      stroke-linejoin="round"
    />
    <path
      class="glyph-sprocket"
      d="M6.4 8.5V9.5M6.4 14.5V15.5M17.6 8.5V9.5M17.6 14.5V15.5"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
    />
  {:else if categoryId === "music"}
    <!-- Music: Architectural Harmonic Equalizer -->
    <rect
      x="3.5"
      y="4"
      width="17"
      height="16"
      rx="4"
      fill="currentColor"
      opacity="0.11"
    />
    <path
      class="glyph-bar-1"
      d="M6.2 10.5V15.5"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
    />
    <path
      class="glyph-bar-2"
      d="M10.1 6.5V17.5"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
    />
    <path
      class="glyph-bar-3"
      d="M13.9 8.8V16.8"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
    />
    <path
      class="glyph-bar-4"
      d="M17.8 11.2V14.8"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
    />
  {:else if categoryId === "design"}
    <!-- Design & Creativity: Precision Vector Pen & Bezier Node -->
    <g class="glyph-nib">
      <path
        d="M13.6 4.2L19.8 10.4L17 13.2L10.8 7L13.6 4.2Z"
        fill="currentColor"
        opacity="0.18"
        stroke="currentColor"
        stroke-width="1.55"
        stroke-linejoin="round"
      />
      <path
        d="M10.8 7L5.2 18.8L17 13.2"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M5.2 18.8L10.4 13.6"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      />
      <circle cx="11.5" cy="12.5" r="1.45" fill="currentColor" />
    </g>
  {:else if categoryId === "productivity"}
    <!-- Productivity: Isometric Stacked Architectural Planes -->
    <path
      class="glyph-plane-top"
      d="M12 4.2L20 8.6L12 13L4 8.6L12 4.2Z"
      fill="currentColor"
      opacity="0.18"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linejoin="round"
    />
    <path
      class="glyph-plane-mid"
      d="M4.5 12.6L12 16.7L19.5 12.6"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      class="glyph-plane-bot"
      d="M4.5 16.4L12 20.4L19.5 16.4"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else if categoryId === "learning"}
    <!-- Learning: Architectural Codex & Floating Focus Diamond -->
    <path
      class="glyph-cap"
      d="M12 4.8L21 9.4L12 14L3 9.4L12 4.8Z"
      fill="currentColor"
      opacity="0.16"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linejoin="round"
    />
    <path
      d="M6.4 11.4V16.2C6.4 17.7 8.9 19.2 12 19.2C15.1 19.2 17.6 17.7 17.6 16.2V11.4"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      class="glyph-tassel"
      d="M20.2 10.2V15.4"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
    />
  {:else if categoryId === "security"}
    <!-- Security & Privacy: Faceted Shield & Verified Precision Mark -->
    <path
      class="glyph-shield"
      d="M12 3.4L19.2 6.2V11.6C19.2 16.1 16.1 19.6 12 21C7.9 19.6 4.8 16.1 4.8 11.6V6.2L12 3.4Z"
      fill="currentColor"
      opacity="0.15"
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linejoin="round"
    />
    <path
      class="glyph-check"
      d="M8.8 12.1L11.1 14.3L15.4 9.9"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {:else}
    <!-- Fallback: Quad Grid -->
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.6" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.6" />
  {/if}
</svg>

<style>
  .atlas-glyph {
    display: inline-block;
    flex-shrink: 0;
    overflow: visible;
  }

  .atlas-glyph * {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
  }

  /* All: orbital tilt */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="all"] .glyph-orbit,
  .atlas-glyph[data-realm="all"][data-active="true"] .glyph-orbit {
    animation: atlas-orbit-tilt 540ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* AI: neural pulse & satellite drift */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="ai"] .glyph-star,
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="ai"] .glyph-star-fill,
  .atlas-glyph[data-realm="ai"][data-active="true"] .glyph-star,
  .atlas-glyph[data-realm="ai"][data-active="true"] .glyph-star-fill {
    animation: atlas-star-bloom 520ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="ai"] .glyph-node-a,
  .atlas-glyph[data-realm="ai"][data-active="true"] .glyph-node-a {
    transform: translate(1px, -1px) scale(1.2);
  }

  /* API: precision key turn */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="api"] .glyph-key,
  .atlas-glyph[data-realm="api"][data-active="true"] .glyph-key {
    animation: atlas-key-turn 480ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Entertainment: play prism nudge */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="entertainment"] .glyph-play,
  .atlas-glyph[data-realm="entertainment"][data-active="true"] .glyph-play {
    transform: translateX(0.9px) scale(1.1);
  }

  /* Music: harmonic bars wave */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="music"] .glyph-bar-1,
  .atlas-glyph[data-realm="music"][data-active="true"] .glyph-bar-1 {
    animation: atlas-bar-wave 480ms cubic-bezier(0.22, 1, 0.36, 1) 0ms;
  }
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="music"] .glyph-bar-2,
  .atlas-glyph[data-realm="music"][data-active="true"] .glyph-bar-2 {
    animation: atlas-bar-wave 480ms cubic-bezier(0.22, 1, 0.36, 1) 70ms;
  }
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="music"] .glyph-bar-3,
  .atlas-glyph[data-realm="music"][data-active="true"] .glyph-bar-3 {
    animation: atlas-bar-wave 480ms cubic-bezier(0.22, 1, 0.36, 1) 140ms;
  }
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="music"] .glyph-bar-4,
  .atlas-glyph[data-realm="music"][data-active="true"] .glyph-bar-4 {
    animation: atlas-bar-wave 480ms cubic-bezier(0.22, 1, 0.36, 1) 200ms;
  }

  /* Design: vector nib glide */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="design"] .glyph-nib,
  .atlas-glyph[data-realm="design"][data-active="true"] .glyph-nib {
    animation: atlas-nib-glide 500ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Productivity: architectural layers fan */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="productivity"] .glyph-plane-top,
  .atlas-glyph[data-realm="productivity"][data-active="true"] .glyph-plane-top {
    transform: translateY(-1.2px);
  }
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="productivity"] .glyph-plane-bot,
  .atlas-glyph[data-realm="productivity"][data-active="true"] .glyph-plane-bot {
    transform: translateY(1px);
  }

  /* Learning: codex cap lift */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="learning"] .glyph-cap,
  .atlas-glyph[data-realm="learning"][data-active="true"] .glyph-cap {
    animation: atlas-cap-lift 480ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Security: shield check lock */
  :global(.atlas-realm-btn:hover) .atlas-glyph[data-realm="security"] .glyph-check,
  .atlas-glyph[data-realm="security"][data-active="true"] .glyph-check {
    animation: atlas-check-lock 440ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes atlas-orbit-tilt {
    0% { transform: rotate(-24deg) scale(1); }
    45% { transform: rotate(-38deg) scale(1.06); }
    100% { transform: rotate(-24deg) scale(1); }
  }

  @keyframes atlas-star-bloom {
    0% { transform: scale(1) rotate(0deg); }
    45% { transform: scale(1.16) rotate(14deg); }
    100% { transform: scale(1) rotate(0deg); }
  }

  @keyframes atlas-key-turn {
    0% { transform: rotate(0deg); }
    40% { transform: rotate(-18deg) translateX(0.6px); }
    72% { transform: rotate(6deg); }
    100% { transform: rotate(0deg); }
  }

  @keyframes atlas-bar-wave {
    0%, 100% { transform: scaleY(1); }
    45% { transform: scaleY(1.32); }
    75% { transform: scaleY(0.84); }
  }

  @keyframes atlas-nib-glide {
    0% { transform: translate(0, 0) rotate(0deg); }
    40% { transform: translate(-1.3px, 1.3px) rotate(-8deg); }
    75% { transform: translate(0.7px, -0.7px) rotate(4deg); }
    100% { transform: translate(0, 0) rotate(0deg); }
  }

  @keyframes atlas-cap-lift {
    0% { transform: translateY(0) rotate(0deg); }
    45% { transform: translateY(-1.8px) rotate(-5deg); }
    100% { transform: translateY(0) rotate(0deg); }
  }

  @keyframes atlas-check-lock {
    0% { transform: scale(1); }
    35% { transform: scale(0.82); }
    70% { transform: scale(1.18); }
    100% { transform: scale(1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .atlas-glyph * {
      animation: none !important;
      transition: none !important;
      transform: none !important;
    }
  }
</style>
