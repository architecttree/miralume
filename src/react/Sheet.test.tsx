import { render } from "@testing-library/react";
import { createRef } from "react";
import { Sheet } from "./index.ts";

// The sheet of the test before may still be leaving.
const backdrop = () => {
  render(
    <Sheet sheet={createRef<HTMLDivElement>()} onClose={() => {}}>
      menu
    </Sheet>,
  );
  return document.querySelector(".sight-sheet-backdrop:not(.leaving)");
};

afterEach(() => document.documentElement.removeAttribute("style"));

test("a sheet has its own colors on a page without them", () => {
  expect(backdrop()).not.toHaveClass("sight-sheet-backdrop-themed");
});

test("a sheet takes the colors of a page that sets them", () => {
  document.documentElement.style.setProperty("--neon", "#ff8800");
  expect(backdrop()).toHaveClass("sight-sheet-backdrop-themed");
});
