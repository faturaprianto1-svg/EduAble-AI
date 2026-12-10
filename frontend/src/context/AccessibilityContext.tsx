import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { api, type Data, type User } from "../services/api";
import { Busy, Notice } from "../components/ui";
const base: Data = {
  font_scale: 1,
  speech_rate: 1,
  visual_settings: {
    screen_reader: false,
    high_contrast: false,
    auto_alt_text: true,
    braille_support: false,
    enlarge_text: false,
  },
  hearing_settings: {
    auto_caption: false,
    written_summary: true,
    simplified_text: false,
    visual_alerts: true,
    caption_size: 1,
  },
};
type Ctx = {
  p: Data;
  set: (v: Data) => void;
  save: (v: Data) => Promise<void>;
};
const Context = createContext<Ctx>({
  p: base,
  set: () => {},
  save: async () => {},
});
export const usePrefs = () => useContext(Context);
export function AccessibilityContext({
  user,
  children,
}: {
  user: User;
  children: ReactNode;
}) {
  const [p, set] = useState<Data>(base),
    [err, error] = useState(""),
    [ready, setReady] = useState(user.role !== "student");
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    setReady(user.role !== "student");
    if (user.role === "student")
      api("/profiles/" + user.id)
        .then((v) => {
          if (active) set(v);
        })
        .catch((e) => {
          if (active) error(e.message);
        })
        .finally(() => {
          if (active) setReady(true);
        });
    return () => {
      active = false;
    };
  }, [user]);
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize =
      Math.max(p.font_scale, p.visual_settings.enlarge_text ? 1.15 : 1) * 100 +
      "%";
    root.classList.toggle("high", p.visual_settings.high_contrast);
    return () => {
      root.style.fontSize = "";
      root.classList.remove("high");
    };
  }, [p]);
  async function save(v: Data) {
    set(v);
    if (user.role === "student") {
      const job = queue.current.then(() =>
        api("/profiles/" + user.id, "PUT", v),
      );
      queue.current = job.catch(() => {});
      await job;
    }
  }
  return (
    <Context.Provider value={{ p, set, save }}>
      <Notice error>{err}</Notice>
      {ready ? children : <Busy />}
    </Context.Provider>
  );
}
