import type * as ReactDOMClient from "react-dom/client";

const RD = (globalThis as unknown as { ReactDOM: typeof ReactDOMClient }).ReactDOM;
export const createRoot = RD.createRoot;
export default RD;
