import { Outlet } from "react-router-dom";

import AnnouncementBar from '../components/Layout/AnnouncementBar';
import Navbar from "../components/Layout/Navbar";
import Footer from "../components/Layout/Footer";

const MainLayout = () =>{
    return(
        <div className="min-h-screen flex flex-col bg-white text-grey-900">
            <AnnouncementBar />

            <Navbar/>

            <main className="flex-1 w-full">
                <Outlet/>
            </main>

            <Footer />
        </div>
    )
}

export default MainLayout;
