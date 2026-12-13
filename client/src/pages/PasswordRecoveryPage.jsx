import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../services/api";

const PasswordRecoveryPage = ({ reset = false }) => {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token");
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const invalidLink = reset && !/^[a-f0-9]{64}$/.test(token ?? "");

  const submit = async (event) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = reset
        ? await api.post("/auth/reset-password", { token, password: value })
        : await api.post("/auth/forgot-password", { email: value });
      setMessage(response.data.message);
      setValue("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not complete the request. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <h2 className="text-3xl font-bold text-slate-900">Reset your password</h2>
      {invalidLink && <p role="alert" className="mt-4 text-red-700">This reset link is invalid.</p>}
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      {message && <p role="status" className="mt-4 text-slate-700">{message}</p>}
      {!invalidLink && !message && (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            {reset ? "New password" : "Email address"}
            <input
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
              type={reset ? "password" : "email"}
              autoComplete={reset ? "new-password" : "email"}
              minLength={reset ? 8 : undefined}
              maxLength={reset ? 72 : 254}
              required
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </label>
          <button disabled={pending} className="w-full rounded-xl bg-emerald-700 px-4 py-3 font-medium text-white disabled:opacity-60">
            {pending ? "Submitting…" : reset ? "Update password" : "Send reset link"}
          </button>
        </form>
      )}
      <div className="mt-6 flex flex-wrap gap-4 text-sm font-medium text-emerald-700">
        <Link to="/login" className="hover:underline">Back to sign in</Link>
        {reset && <Link to="/forgot-password" className="hover:underline">Request a new link</Link>}
      </div>
    </div>
  );
};

export default PasswordRecoveryPage;
