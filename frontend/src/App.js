import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { SiteProvider } from "@/context/SiteContext";
import Home from "@/pages/Home";
import Admin from "@/pages/Admin";
import Prospectus from "@/pages/Prospectus";
import Admission from "@/pages/Admission";
import NotFound from "@/pages/NotFound";

function App() {
  return (
    <div className="App">
      <SiteProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/prospectus" element={<Prospectus />} />
            <Route path="/admission" element={<Admission />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </SiteProvider>
    </div>
  );
}

export default App;
