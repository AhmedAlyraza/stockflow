
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";

import { bootstrapAuth } from "./auth.slice";

export default function AuthInitializer({ children }) {
  const dispatch = useDispatch();
  const started = useRef(false);

  const status = useSelector((state) => state.auth.status);

  useEffect(() => {
    if (started.current) return;

    started.current = true;
    dispatch(bootstrapAuth());
  }, [dispatch]);

  if (status === "idle" || status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-cyan-500" />
          <p className="mt-4 text-sm text-slate-500">
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  return children;
}
