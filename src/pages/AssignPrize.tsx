import { useEffect, useState } from "react";

/* ===== TYPES ===== */
type PrizeRow = {
  rowKey: string; // ⭐ ใช้ string เท่านั้น
  name: string;
};

type Employee = {
  no: number;
  code: string;
  name: string;
  dept: string;
  used: boolean;
};

type Result = {
  empNo: number;
  prizeRowKey: string | null;
  prizeName: string | null;
  status: "WIN" | "ABSENT";
};

const SHEET_ID = import.meta.env.VITE_GOOGLE_SHEET_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;

export default function AssignPrize() {
  const [prizes, setPrizes] = useState<PrizeRow[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  // คนทั้งหมดที่เข้าร่วม
  const totalEmployees = employees.filter((e) => e.used).length;

  /* ===== LOAD STATE ===== */
  useEffect(() => {
    const stateStr = localStorage.getItem("lucky-state");
    if (stateStr) {
      try {
        const parsed = JSON.parse(stateStr) as { employees?: Employee[] };
        if (Array.isArray(parsed.employees)) {
          setEmployees(parsed.employees);
        } else {
          setEmployees([]);
        }
      } catch (err) {
        console.error("Failed to parse lucky-state", err);
        setEmployees([]);
      }
    }

    const savedResults = localStorage.getItem("lucky-result");
    if (savedResults) {
      try {
        const parsedResults = JSON.parse(savedResults) as Result[];
        if (Array.isArray(parsedResults)) setResults(parsedResults);
      } catch (err) {
        console.error("Failed to parse lucky-result", err);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("lucky-result", JSON.stringify(results));
  }, [results]);

  /* ===== LOAD PRIZES (ROW-BASED) ===== */
  useEffect(() => {
    fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/sheet1!A2:B?key=${API_KEY}`,
    )
      .then((r) => r.json())
      .then((res) => {
        setPrizes(
          (res.values || []).map((r: string[], idx: number) => ({
            rowKey: String(idx), // ⭐ แปลงเป็น string ตั้งแต่ต้น
            name: r[1],
          })),
        );
      });
  }, []);

  /* ===== AVAILABLE PRIZES ===== */
  const usedRowKeys = results
    .filter((r) => r.status === "WIN" && r.prizeRowKey)
    .map((r) => r.prizeRowKey);

  const getAvailablePrizesForEmp = (empNo: number) => {
    const myResult = results.find((r) => r.empNo === empNo);

    return prizes.filter((p) => {
      // ถ้าเป็นของที่ "ฉันเลือกอยู่" ให้แสดง
      if (myResult?.prizeRowKey === p.rowKey) return true;

      // ของคนอื่นเลือกไปแล้ว -> ไม่ให้แสดง
      return !usedRowKeys.includes(p.rowKey);
    });
  };

  /* ===== ASSIGN ===== */
  const assignPrize = (emp: Employee, rowKey: string) => {
    const prize = prizes.find((p) => p.rowKey === rowKey);
    if (!prize) return;

    setResults((prev) => [
      ...prev.filter((r) => r.empNo !== emp.no),
      {
        empNo: emp.no,
        prizeRowKey: prize.rowKey,
        prizeName: prize.name,
        status: "WIN",
      },
    ]);
  };

  /* ===== ABSENT ===== */
  const markAbsent = (emp: Employee) => {
    setResults((prev) => [
      ...prev.filter((r) => r.empNo !== emp.no),
      {
        empNo: emp.no,
        prizeRowKey: null,
        prizeName: null,
        status: "ABSENT",
      },
    ]);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">🎁 รายชื่อพนักงาน</h1>
      <div className="mb-4 flex gap-6 text-sm">
        <div>
          🎲 จับรางวัลแล้ว: <b>{totalEmployees}</b>
        </div>
      </div>

      <table className="w-full border text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="border p-2">No</th>
            <th className="border p-2">ชื่อ</th>
            <th className="border p-2">แผนก</th>
            <th className="border p-2">ของรางวัล</th>
            <th className="border p-2">สถานะ</th>
          </tr>
        </thead>

        <tbody>
          {employees
            .filter((e) => e.used)
            .map((emp) => {
              const result = results.find((r) => r.empNo === emp.no);

              return (
                <tr key={emp.no}>
                  <td className="border p-2 text-center">{emp.no}</td>
                  <td className="border p-2">{emp.name}</td>
                  <td className="border p-2">{emp.dept}</td>

                  {/* PRIZE */}
                  <td className="border p-2">
                    {result?.status === "ABSENT" ? (
                      <span className="text-gray-400">—</span>
                    ) : (
                      <select
                        value={result?.prizeRowKey ?? ""}
                        onChange={(e) => assignPrize(emp, e.target.value)}
                        className="border rounded p-1 w-full"
                      >
                        <option value="">-- เลือกของรางวัล --</option>

                        {getAvailablePrizesForEmp(emp.no).map((p) => (
                          <option key={p.rowKey} value={p.rowKey}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>

                  {/* STATUS */}
                  <td className="border p-2 text-center">
                    {result?.status === "ABSENT" ? (
                      <span className="text-red-600 font-semibold">
                        สละสิทธิ์
                      </span>
                    ) : (
                      <button
                        onClick={() => markAbsent(emp)}
                        className="text-red-600 underline"
                      >
                        สละสิทธิ์
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
}
