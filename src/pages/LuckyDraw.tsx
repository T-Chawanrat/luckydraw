import { useEffect, useRef, useState } from "react";

type Employee = {
  no: number;
  code: string;
  name: string;
  dept: string;
  used: boolean;
};
const SHEET_ID = import.meta.env.VITE_GOOGLE_SHEET_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;

export default function LuckyDraw() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [current, setCurrent] = useState<Employee | null>(null);
  const [spinning, setSpinning] = useState(false);

  const intervalRef = useRef<number | null>(null);

  /* load state */
  useEffect(() => {
    const saved = localStorage.getItem("lucky-state");
    if (saved) {
      setEmployees(JSON.parse(saved).employees || []);
    }
  }, []);

  /* save state */
  useEffect(() => {
    localStorage.setItem("lucky-state", JSON.stringify({ employees }));
  }, [employees]);

  /* load employees */
  useEffect(() => {
    if (employees.length) return;

    fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/sheet2!A2:D?key=${API_KEY}`,
    )
      .then((r) => r.json())
      .then((res) => {
        setEmployees(
          (res.values || []).map((r: string[]) => ({
            no: Number(r[0]),
            code: r[1],
            name: r[2],
            dept: r[3],
            used: false,
          })),
        );
      });
  }, []);

  /* start spinning */
  const draw = () => {
    const available = employees.filter((e) => !e.used);
    if (!available.length) return alert("จับรางวัลครบแล้ว");

    setSpinning(true);

    intervalRef.current = window.setInterval(() => {
      const pool = employees.filter((e) => !e.used);
      if (!pool.length) return;

      const temp = pool[Math.floor(Math.random() * pool.length)];
      setCurrent(temp);
    }, 25); // 🔥 เร็วระดับสล็อต
  };

  /* stop + confirm */
  const stop = () => {
    if (!current) return;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setSpinning(false);

    setEmployees((prev) =>
      prev.map((e) => (e.no === current.no ? { ...e, used: true } : e)),
    );
  };

  /* cleanup */
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const remaining = employees.filter((e) => !e.used).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-black flex items-center justify-center text-white">
      <div className="w-full max-w-4xl text-center px-6">
        {/* LOGO */}
        <div className="flex justify-center mb-6">
          <img
            src="https://i.ibb.co/4ZY8jgS5/logotrachtechwhite.png"
            alt="Trantech Logo"
            className="h-20 md:h-24 object-contain drop-shadow-xl"
          />
        </div>

        {/* HEADER */}
        <h1 className="text-4xl md:text-5xl font-extrabold mb-2 tracking-wide">
          🎉 Lucky Draw 🎉
        </h1>
        <p className="text-purple-200 mb-8">
          พนักงานที่ยังไม่ได้จับรางวัล {remaining} คน
        </p>

        {/* NUMBER */}
        <div
          className={`mx-auto mb-6 w-84 h-48 flex items-center justify-center rounded-2xl
          bg-black/40 border-4 border-purple-400
          text-[180px] font-extrabold tracking-widest
          transition-all duration-100
          ${spinning ? "scale-110 text-yellow-300 animate-pulse" : "text-white"}
        `}
        >
          {current?.no ?? "--"}
        </div>

        {/* INFO */}
        <div className="mb-10 min-h-[96px]">
          {current ? (
            <div className="space-y-1 text-xl">
              <div className="font-semibold text-3xl">{current.code}</div>
              <div className="text-5xl">{current.name}</div>
              <div className="text-purple-300 text-2xl">{current.dept}</div>
            </div>
          ) : (
            <div className="text-purple-300">กดปุ่มเพื่อเริ่มสุ่ม</div>
          )}
        </div>

        {/* ACTION */}
        {!spinning ? (
          <button
            onClick={draw}
            className="px-12 py-5 text-2xl font-bold rounded-full
            bg-gradient-to-r from-green-400 to-emerald-500
            hover:scale-110 transition-all shadow-xl"
          >
            🎲 เริ่มสุ่ม
          </button>
        ) : (
          <button
            onClick={stop}
            className="px-12 py-5 text-2xl font-bold rounded-full
            bg-gradient-to-r from-red-500 to-pink-600
            hover:scale-110 transition-all shadow-xl animate-bounce"
          >
            ✋ หยุด!
          </button>
        )}
      </div>
    </div>
  );
}
