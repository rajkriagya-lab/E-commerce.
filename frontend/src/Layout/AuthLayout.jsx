import { Outlet, Link } from "react-router-dom";

const AuthLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8]">
      <header className="w-full px-6 py-5 md:px-12">
        <Link
          to="/"
          className="inline-flex items-center gap-2"
          aria-label="Nexa Market home"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-xl font-bold text-white">
            N
          </div>

          <span className="text-2xl font-bold tracking-tight text-gray-900">
            Nexa<span className="text-orange-500">Market</span>
          </span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>

      <footer className="px-6 py-6 text-center text-sm text-gray-500">
        <p>© {new Date().getFullYear()} Nexa Market. All rights reserved.</p>

        <div className="mt-2 flex justify-center gap-5">
          <Link
            to="/privacy-policy"
            className="transition hover:text-orange-500"
          >
            Privacy Policy
          </Link>

          <Link to="/terms" className="transition hover:text-orange-500">
            Terms & Conditions
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
