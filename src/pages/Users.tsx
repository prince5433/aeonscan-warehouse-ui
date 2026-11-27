import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  LayoutDashboard,
  Package,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { Dialog, ErrorMessage } from "../components/Common";
import { titleCase } from "../format";
import type { User } from "../types";
function UserDialog({
  user,
  onClose,
  onSuccess,
}: {
  user?: User;
  onClose: () => void;
  onSuccess: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const data: Record<string, unknown> = {
      username: form.get("username"),
      first_name: form.get("first_name"),
      role: form.get("role"),
      is_active: form.get("is_active") === "on",
    };
    if (form.get("password")) data.password = form.get("password");
    try {
      await api(user ? `/users/${user.id}/` : "/users/", {
        method: user ? "PATCH" : "POST",
        body: JSON.stringify(data),
      });
      onSuccess(user ? "User access updated." : "User created.");
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={user ? "Manage user access" : "Create user"}
      onClose={() => !busy && onClose()}
    >
      <p className="dialog-description">
        Assign access appropriate to this person's warehouse responsibilities.
      </p>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            Username
            <input
              name="username"
              defaultValue={user?.username}
              required
              maxLength={150}
              autoComplete="off"
            />
          </label>
          <label>
            Display name
            <input
              name="first_name"
              defaultValue={user?.first_name}
              maxLength={150}
            />
          </label>
        </div>
        <label>
          Role
          <select name="role" defaultValue={user?.role || "technician"}>
            <option value="technician">Technician · stock operations</option>
            <option value="auditor">Auditor · read-only insights</option>
            <option value="admin">Admin · full access</option>
          </select>
        </label>
        <label>
          {user ? "New password (leave blank to keep current)" : "Password"}
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required={!user}
            aria-describedby="password-help"
          />
        </label>
        <p className="field-help password-help" id="password-help">
          12–128 characters, no whitespace. Avoid common passwords.
        </p>
        <label className="checkbox-label">
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={user?.is_active ?? true}
          />
          Account is active
        </label>
        <ErrorMessage error={error} />
        <div className="dialog-actions">
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? "Saving…" : user ? "Save changes" : "Create user"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default function UsersView({
  onChange,
}: {
  onChange: (text: string) => void;
}) {
  const query = useQuery({
    queryKey: ["users"],
    queryFn: () => api<User[]>("/users/"),
  });
  const [editing, setEditing] = useState<User | "new" | null>(null);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ADMINISTRATION / WORKSPACE</div>
          <h1>User management</h1>
          <p>The right access for every person on your team.</p>
        </div>
        <button className="button primary" onClick={() => setEditing("new")}>
          <Plus size={18} />
          Add user
        </button>
      </div>
      <ErrorMessage error={query.error} />
      <div className="permission-cards">
        <div>
          <ShieldCheck />
          <strong>Admin</strong>
          <p>All features and user administration.</p>
        </div>
        <div>
          <LayoutDashboard />
          <strong>Auditor</strong>
          <p>Read-only inspection and insights.</p>
        </div>
        <div>
          <Package />
          <strong>Technician</strong>
          <p>Load, unload and inspect the floor.</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>
            Workspace members{" "}
            <span className="count-badge">{query.data?.length ?? "…"}</span>
          </h2>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Access</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {query.data?.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="user-cell">
                      <span className="avatar small">
                        {(user.first_name || user.username)
                          .slice(0, 1)
                          .toUpperCase()}
                      </span>
                      <div>
                        <strong>{user.first_name || user.username}</strong>
                        <small>{user.username}</small>
                      </div>
                    </div>
                  </td>
                  <td>{titleCase(user.role)}</td>
                  <td>
                    <span
                      className={`badge ${user.is_active ? "green-badge" : "neutral-badge"}`}
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="button text-button"
                      aria-label={`Manage ${user.username}`}
                      onClick={() => setEditing(user)}
                    >
                      Manage
                      <ChevronRight size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="footnote">
        <ShieldCheck size={16} /> Deactivating access preserves movement
        history. Password resets revoke existing sessions.
      </p>
      {editing && (
        <UserDialog
          user={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSuccess={onChange}
        />
      )}
    </>
  );
}
