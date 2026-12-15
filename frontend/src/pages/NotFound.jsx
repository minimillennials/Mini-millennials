import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="bg-navy-dark min-h-screen flex items-center justify-center p-6" data-testid="not-found-page">
      <div className="bg-white rounded-3xl p-10 sm:p-14 max-w-lg w-full text-center">
        <p className="font-display font-semibold text-6xl text-navy">404</p>
        <h1 className="mt-4 font-display font-semibold text-2xl text-navy">This page wandered off to play</h1>
        <p className="mt-3 text-slate-500">We couldn't find the page you were looking for. Let's get you back to the classroom.</p>
        <Link
          to="/"
          className="inline-block mt-8 bg-navy-dark text-white font-bold px-6 py-3 rounded-xl hover:opacity-90 transition-opacity"
          data-testid="not-found-home-link"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
