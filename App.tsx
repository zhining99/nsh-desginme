import { mount } from "nsh";
import { currentWindow, isAvailable } from "nsh/desktop";
import { Gallery } from "./src/gallery/gallery";
import { ENTRIES } from "./src/gallery/registry";
import { modeSignal, styleSignal } from "./src/theme";

function App() {
  // The app draws its own title bar with native window controls; hide the
  // system one on the desktop hosts, where the window API is available.
  if (isAvailable) {
    currentWindow().set({ titleBar: { style: "hidden", height: 64 } });
  }
  // A theme change remounts the gallery: the whole surface, every demo and every
  // text takes the new palette at once, and the gallery keeps its place in module state.
  const themeKey = () => `${styleSignal()}:${modeSignal()}`;
  return (
    <Each of={[themeKey()]} key={(key) => key}>
      {() => <Gallery entries={ENTRIES} />}
    </Each>
  );
}

mount(App);
