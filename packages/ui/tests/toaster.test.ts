import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { expect, it } from "vitest";
import Toaster from "../src/lib/components/ui/toast/toaster.svelte";
import { toast } from "../src/lib/components/ui/toast/toast.svelte.js";

it("shows and dismisses a notification", async () => {
  render(Toaster);

  toast.success("Saved", { duration: 0 });

  expect(await screen.findByText("Saved")).toBeInTheDocument();
  await fireEvent.click(
    screen.getByRole("button", { name: "Dismiss notification" }),
  );
  await waitFor(() =>
    expect(screen.queryByText("Saved")).not.toBeInTheDocument(),
  );
});
