import { useState } from "react";
import { FiCalendar, FiEdit2, FiMail, FiSave, FiUser, FiX } from "react-icons/fi";
import useAuthStore from "../store/useAuthStore";

const fields = [
  { name: "firstName", label: "First name", autoComplete: "given-name" },
  { name: "lastName", label: "Last name", autoComplete: "family-name" },
  { name: "username", label: "Username", autoComplete: "username" },
  { name: "phoneNumber", label: "Phone number", autoComplete: "tel" },
];

const getProfileForm = (user) => Object.fromEntries(
  fields.map(({ name }) => [name, user?.[name] || ""]),
);

const ProfilePage = () => {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => getProfileForm(user));
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const initials = `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase()
    || user?.username?.[0]?.toUpperCase()
    || "U";
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })
    : "Not available";

  const handleCancel = () => {
    setForm(getProfileForm(user));
    setFeedback(null);
    setIsEditing(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setIsSaving(true);
    try {
      await updateProfile(form);
      setIsEditing(false);
      setFeedback({ type: "success", text: "Your profile has been updated." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error.response?.data?.message || "Unable to update your profile. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Account</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Your profile</h1>
        <p className="mt-2 text-slate-500">Manage the personal details connected to your ClouD account.</p>
      </header>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 bg-emerald-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-2xl font-semibold text-white ring-4 ring-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-bold text-slate-900">{fullName || user?.username}</h2>
            <p className="mt-1 truncate text-slate-600">{user?.email}</p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-200"
            >
              <FiEdit2 aria-hidden="true" />
              Edit profile
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <FiUser aria-hidden="true" className="text-emerald-700" size={20} />
              <h3 className="text-lg font-semibold text-slate-900">Personal information</h3>
            </div>

            {feedback && (
              <p
                role={feedback.type === "error" ? "alert" : "status"}
                className={`mb-5 rounded-xl px-4 py-3 text-sm ${
                  feedback.type === "error"
                    ? "bg-red-50 text-red-700"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                {feedback.text}
              </p>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              {fields.map(({ name, label, autoComplete }) => (
                <label key={name} className="block text-sm font-medium text-slate-700">
                  {label}
                  {isEditing ? (
                    <input
                      name={name}
                      value={form[name]}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        [name]: event.target.value,
                      }))}
                      autoComplete={autoComplete}
                      maxLength={50}
                      required
                      className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  ) : (
                    <span className="mt-2 block rounded-xl bg-slate-50 px-4 py-3 text-slate-900">
                      {user?.[name] || "Not provided"}
                    </span>
                  )}
                </label>
              ))}

              <div className="block text-sm font-medium text-slate-700">
                Email address
                <div className="mt-2 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-slate-900">
                  <FiMail aria-hidden="true" className="shrink-0 text-slate-400" />
                  <span className="min-w-0 truncate">{user?.email}</span>
                </div>
                <p className="mt-1.5 text-xs font-normal text-slate-500">Email is used to sign in and cannot be changed here.</p>
              </div>

              <div className="block text-sm font-medium text-slate-700">
                Member since
                <div className="mt-2 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-slate-900">
                  <FiCalendar aria-hidden="true" className="shrink-0 text-slate-400" />
                  <span>{memberSince}</span>
                </div>
                <p className="mt-1.5 text-xs font-normal text-slate-500">The month your ClouD account was created.</p>
              </div>
            </div>

            {isEditing && (
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <FiX aria-hidden="true" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FiSave aria-hidden="true" />
                  {isSaving ? "Saving..." : "Save changes"}
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};

export default ProfilePage;
