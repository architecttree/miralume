import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sight } from "./index.ts";

test("a menu can be on the left, beside one on the right", async () => {
  const onAct = vi.fn();
  const onConnect = vi.fn();
  const menu = (label: string, key: string, onPick: () => void) => ({
    kind: "menu" as const,
    label,
    title: label,
    icon: "M5 12h14",
    items: [{ key, label: key }],
    onPick,
  });
  render(
    <Sight
      id="p"
      rect={{ x: 400, y: 300, w: 100, h: 60 }}
      view={{ w: 1000, h: 800 }}
      left={menu("Actions", "call", onAct)}
      right={menu("Connect", "push", onConnect)}
      narrow={false}
      labels={{ sight: "Selected" }}
    >
      {(g) => <circle data-testid="more" cx={g.cx} cy={g.cy} r={g.r + 30} />}
    </Sight>,
  );
  expect(screen.getByTestId("more")).toHaveAttribute("cx", "450");
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Actions" }));
  expect(screen.queryByRole("menuitem", { name: "push" })).toBeNull();
  await user.click(screen.getByRole("menuitem", { name: "call" }));
  expect(onAct).toHaveBeenCalledWith("call");
  expect(onConnect).not.toHaveBeenCalled();
  expect(screen.queryByRole("menu")).toBeNull();
});
