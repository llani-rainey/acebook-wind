import { Sidebar } from "../components/Sidebar";
import { Outlet } from "react-router";
import "./MainLayout.css"

export const MainLayout = () => {
  return (
    <div className="main-layout">
      <Sidebar />
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
};
