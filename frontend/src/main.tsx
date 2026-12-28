import React from "react";
import ReactDOM from "react-dom/client";
import "../../tokens.css";
import "../../components/bundle.css";
import "./app.css";
import "./vibe.css";
import "./art"; // before the design system draws its menus

// The design system bundle expects React on window, so it is loaded after this assignment.
Object.assign(window, { React, ReactDOM });
await import("../../components/bundle.js");
const { App } = await import("./App");
ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
