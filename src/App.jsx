import { lazy, Suspense } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { Layout } from "./components/Layout.jsx";
import { useTitle } from "./lib/hooks.js";
import { homeFor, useSession } from "./lib/session.jsx";

const Login = lazy(() => import("./pages/Login.jsx"));
const Users = lazy(() => import("./pages/Users.jsx"));
const Products = lazy(() => import("./pages/Products.jsx"));
const Lines = lazy(() => import("./pages/Lines.jsx"));
const Inspections = lazy(() => import("./pages/Inspections.jsx"));
const Notifications = lazy(() => import("./pages/Notifications.jsx"));
const AdminReasons = lazy(() => import("./pages/AdminReasons.jsx"));
const OperatorReasons = lazy(() => import("./pages/OperatorReasons.jsx"));
const Overview = lazy(() => import("./pages/Overview.jsx"));
const Start = lazy(() => import("./pages/Start.jsx"));
const Inspection = lazy(() => import("./pages/Inspection.jsx"));

function RequireAuth() {
  const { user } = useSession();
  const location = useLocation();
  // Remember deep links (including ?requestId=) across sign-in.
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Layout />;
}

function Role({ is }) {
  const { user } = useSession();
  return user.role === is ? <Outlet /> : <Navigate to={homeFor(user)} replace />;
}

function Home() {
  const { user } = useSession();
  return <Navigate to={user ? homeFor(user) : "/login"} replace />;
}

function Reasons() {
  const { user } = useSession();
  return user.role === "admin" ? <AdminReasons /> : <OperatorReasons />;
}

function Legacy({ to }) {
  const { search } = useLocation();
  const [path, fixed] = to.split("?");
  const params = new URLSearchParams(search);
  new URLSearchParams(fixed).forEach((value, key) => params.set(key, value));
  return <Navigate to={{ pathname: path, search: params.toString() }} replace />;
}

function NotFound() {
  useTitle("Page not found");
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link className="btn btn-primary" to="/">Go to the home page</Link>
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<p role="status" className="py-10 text-center text-sm">Loading…</p>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Legacy to="/inspections" />} />
        <Route path="/schedule" element={<Legacy to="/lines" />} />
        <Route path="/product-templates" element={<Legacy to="/products?tab=templates" />} />
        <Route path="/inspection-masters" element={<Legacy to="/inspections?tab=masters" />} />
        <Route element={<RequireAuth />}>
          <Route path="/exceptions" element={<Reasons />} />
          <Route element={<Role is="admin" />}>
            <Route path="/users" element={<Users />} />
            <Route path="/products" element={<Products />} />
            <Route path="/lines" element={<Lines />} />
            <Route path="/inspections" element={<Inspections />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>
          <Route element={<Role is="operator" />}>
            <Route path="/overview" element={<Overview />} />
            <Route path="/start" element={<Start />} />
            <Route path="/inspection" element={<Inspection />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
