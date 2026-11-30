import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ApiError, apiGet, apiPost } from "../api/client";
import type { Company } from "../companies/Company";
import type { Contact } from "../contacts/Contact";
import { ContactForm, type ContactFormValues } from "../contacts/ContactForm";

export function ContactNewPage() {
  const [searchParams] = useSearchParams();
  const companyId = searchParams.get("companyId");
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) {
      return;
    }

    let active = true;

    apiGet<Company>(`/companies/${companyId}`)
      .then((result) => {
        if (active) {
          setCompany(result);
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

  async function handleSubmit(values: ContactFormValues) {
    const contact = await apiPost<Contact>("/contacts", {
      ...values,
      companyId,
    });
    void navigate(`/contacts/${contact.id}`, { replace: true });
  }

  if (!companyId) {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <p role="alert" className="alert alert-error">
            Missing company.
          </p>
        </div>
      </div>
    );
  }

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

  if (!company) {
    return null;
  }

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <h1 className="text-2xl font-bold">New contact for {company.name}</h1>
        <ContactForm
          initialValues={{
            name: "",
            email: "",
            phone: "",
            title: "",
            notes: "",
          }}
          submitLabel="Create"
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
