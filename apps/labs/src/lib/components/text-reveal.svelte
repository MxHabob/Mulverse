<script lang="ts">
type Props = {
  text: string;
  revealed?: boolean;
  variant?: "headline" | "body" | "eyebrow";
  delay?: number;
  class?: string;
};

let {
  text,
  revealed = true,
  variant = "body",
  delay = 0,
  class: className = "",
}: Props = $props();
</script>

<span class={`inline-block align-top ${className}`}>
  <span
    class={`block will-change-[transform,opacity,filter,clip-path] transition-[transform,opacity,filter,clip-path] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transform-none motion-reduce:opacity-100 motion-reduce:blur-none motion-reduce:[clip-path:none] motion-reduce:transition-none ${
      variant === "headline"
        ? "duration-[900ms]"
        : variant === "eyebrow"
          ? "duration-[700ms]"
          : "duration-[800ms]"
    } ${
      revealed
        ? "translate-x-0 translate-y-0 opacity-100 blur-0 [clip-path:inset(-0.3em_0_-0.4em_0)]"
        : variant === "headline"
          ? "translate-y-[18%] opacity-0 blur-[4px] [clip-path:inset(-0.3em_0_100%_0)]"
          : variant === "eyebrow"
            ? "-translate-x-3 rtl:translate-x-3 opacity-0 blur-[2px] [clip-path:inset(-0.3em_0_-0.4em_0)]"
            : "translate-y-4 opacity-0 blur-[3px] [clip-path:inset(-0.3em_0_100%_0)]"
    }`}
    style={delay > 0 ? `transition-delay: ${delay}ms;` : undefined}
  >
    {text}
  </span>
</span>
