import { BrowserRouter, Routes, Route } from "react-router-dom";
import LuckyDraw from "./pages/LuckyDraw";
import AssignPrize from "./pages/AssignPrize";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LuckyDraw />} />
        <Route path="/prize" element={<AssignPrize />} />
      </Routes>
    </BrowserRouter>
  );
}
