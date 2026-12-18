import { useRef, useState, useLayoutEffect } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { lessons, type Topic } from "./lessons";

const sequence: Topic[] = [
  "air",
  "pecahan",
  "kupu",
  "neraca",
  "hitung",
  "puluhan",
  "garis",
  "pola",
  "geser",
];

export function Cover({ topic }: { topic: Topic }) {
  return (
    <svg className="film-cover" viewBox="0 0 240 132" aria-hidden="true">
      <use href={`/sampul.svg#${topic}`} />
    </svg>
  );
}

export function FilmShelf({
  topic,
  select,
}: {
  topic: Topic;
  select: (key: Topic) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useLayoutEffect(() => {
    const strip = row.current!;
    function measure() {
      setEdges({
        start: strip.scrollLeft < 2,
        end: strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2,
      });
    }
    const resize = new ResizeObserver(measure);
    resize.observe(strip);
    strip.addEventListener("scroll", measure);
    return () => {
      resize.disconnect();
      strip.removeEventListener("scroll", measure);
    };
  }, []);
  useLayoutEffect(() => {
    const strip = row.current!;
    const choice = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!choice) return;
    const x = choice.offsetLeft;
    if (
      x < strip.scrollLeft ||
      x + choice.offsetWidth > strip.scrollLeft + strip.clientWidth
    )
      strip.scrollLeft = x;
  }, [topic]);
  function scroll(direction: number) {
    const strip = row.current!;
    const step = (strip.children[1] as HTMLElement).offsetLeft;
    strip.scrollBy({
      left:
        direction *
        Math.max(1, Math.floor((strip.clientWidth + 20) / step)) *
        step,
    });
  }
  return (
    <div className="film-shelf">
      <div
        className="film-strip"
        ref={row}
        role="group"
        aria-label="Pilihan animasi"
      >
        {sequence.map((key) => {
          const item = lessons[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={key === topic}
              className="film-choice"
              onClick={() => select(key)}
            >
              <span className="film-preview">
                <Cover topic={key} />
                <span>
                  <Play size={14} fill="currentColor" />
                </span>
              </span>
              <span className="film-grade">
                Kelas {item.grade} {item.grade <= 6 ? "SD" : "SMP"}
              </span>
              <strong>{item.name}</strong>
            </button>
          );
        })}
      </div>
      <div className="film-arrows">
        <button
          type="button"
          aria-label="Lihat animasi sebelumnya"
          className="icon-btn"
          disabled={edges.start}
          onClick={() => scroll(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          aria-label="Lihat animasi lainnya"
          className="icon-btn"
          disabled={edges.end}
          onClick={() => scroll(1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
