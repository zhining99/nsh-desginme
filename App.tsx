import { mount } from "nsh";
import { Gallery } from "./src/gallery/gallery";
import { ENTRIES } from "./src/gallery/registry";
import { modeSignal, styleSignal } from "./src/theme";

function App() {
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
