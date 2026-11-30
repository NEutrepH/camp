// React est chargé par la page depuis cdnjs (build UMD, variable globale) :
// ce module le réexporte pour que le code puisse écrire `import React from "react"`.
import type * as ReactNS from "react";

const R = (globalThis as unknown as { React: typeof ReactNS }).React;
export default R;
export const {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useReducer,
  useLayoutEffect,
  useContext,
  createContext,
  Fragment,
  memo,
  useSyncExternalStore,
} = R;
