import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/zen-kaku-gothic-new/400.css";
import "@fontsource/zen-kaku-gothic-new/700.css";
import "@fontsource/chakra-petch/latin-600.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@xyflow/react/dist/style.css";
import "./site.css";
import "miralume/styles.css";
import { Page } from "./Page.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
