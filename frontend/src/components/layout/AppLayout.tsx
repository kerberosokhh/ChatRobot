import { useState } from "react";
import { Outlet } from "react-router-dom";
import { ParticleBackground } from "../ui/ParticleBackground";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-layout">
      <ParticleBackground scope="sidebar" />
      <button
        type="button"
        className="app-layout__menu-btn"
        aria-label="打开菜单"
        onClick={() => setMobileOpen(true)}
      >
        ☰
      </button>
      {mobileOpen && (
        <button
          type="button"
          className="app-layout__backdrop"
          aria-label="关闭菜单"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div className={`app-layout__sidebar ${mobileOpen ? "app-layout__sidebar--open" : ""}`}>
        <Sidebar />
      </div>
      <main className="app-layout__main">
        <Outlet />
      </main>
    </div>
  );
}
