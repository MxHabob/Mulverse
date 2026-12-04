import { render, screen } from "@testing-library/svelte";
import { expect, it } from "vitest";
import Button from "../src/lib/components/ui/button/button.svelte";

it("disables the button and announces its busy state while loading", () => {
  render(Button, { props: { loading: true, loadingLabel: "Saving" } });

  const button = screen.getByRole("button", { name: "Saving" });

  expect(button).toBeDisabled();
  expect(button).toHaveAttribute("aria-busy", "true");
});
