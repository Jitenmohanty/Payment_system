import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import Navbar from "./components/Navbar";

// ✅ Lazy load all route components
const Login = lazy(() => import("./components/Login"));
const Register = lazy(() => import("./components/Register"));
const Dashboard = lazy(() => import("./components/Dashboard"));
const Topup = lazy(() => import("./components/Topup"));
const ImageClick = lazy(() => import("./components/ImageClick"));
const Subscribe = lazy(() => import("./components/Subscribe"));

// ✅ Loading fallback component
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 to-indigo-50">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600 mb-4"></div>
        <p className="text-gray-600 font-medium">Loading...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/topup" element={<Topup />} />
          <Route path="/click" element={<ImageClick />} />
          <Route path="/subscribe" element={<Subscribe />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
