import { Outlet } from "react-router-dom";
import Navbar from "../components/Layout/Navbar";
import Footer from "../components/Layout/Footer";
import MobileNavbar from "../components/Layout/MobileNavbar";

const CustomerLayout =() =>{
    return(
        <div className="min-h-screen flex flex-col bg-grey-50">
        <Navbar/>

        <main className="flex-1 w-full">
            <div className="mx-auto w-full max-w-7x1 px-4 py-6 sm:pm-6 lg:px-8">
                <Outlet />
            </div>
        </main>

        <Footer />

        <div className="md:hidden">
            <MobileNavbar />
        </div>
        </div>
    )
}

export default CustomerLayout;