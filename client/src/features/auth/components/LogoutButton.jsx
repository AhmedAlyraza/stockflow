
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../auth.slice";

export default function LogoutButton() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={status === "logging-out"}
      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
    >
      Sign out
    </button>
  );
}
