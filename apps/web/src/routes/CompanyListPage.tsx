import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ApiError, apiGet } from "../api/client";
import type { Company } from "../companies/Company";

export function CompanyListPage() {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [companies, setCompanies] = useState<Company[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    apiGet<Company[]>("/companies")
      .then((result) => {
        if (active) {
          setCompanies(result);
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
  }, []);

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
          <h1 className="text-2xl font-bold">Companies</h1>
          <Link to="/companies/new" className="btn btn-primary btn-sm">
            New company
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Name</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id}>
                  <td>
                    <Link to={`/companies/${company.id}`} className="link">
                      {company.name}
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
