import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError, apiGet } from "../api/client";
import type { Contact } from "../contacts/Contact";

export function ContactListPage() {
  const [searchParams] = useSearchParams();
  const companyId = searchParams.get("companyId");
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const path = companyId ? `/contacts?companyId=${companyId}` : "/contacts";

    apiGet<Contact[]>(path)
      .then((result) => {
        if (active) {
          setContacts(result);
          setStatus("ready");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Something went wrong. Try again.",
          );
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [companyId]);

  if (status === "loading") {
    return <p className="p-4">Loading…</p>;
  }

  if (status === "error") {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <p role="alert" className="alert alert-error">
            {error}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Contacts</h1>
          {companyId && (
            <Link
              to={`/contacts/new?companyId=${companyId}`}
              className="btn btn-primary btn-sm"
            >
              New contact
            </Link>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Name</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id}>
                  <td>
                    <Link to={`/contacts/${contact.id}`} className="link">
                      {contact.name}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
