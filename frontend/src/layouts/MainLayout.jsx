import { Outlet } from "react-router-dom";
import AnnouncementBar from "../components/Layout/AnnouncementBar";
import Navbar from "../components/Layout/Navbar";
import Footer from "../components/Layout/Footer";
import MobileNavbar from "../components/Layout/MobileNavbar";

export default function MainLayout() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <Outlet />
      <Footer />
      <MobileNavbar />
    </>
  );
}
