import { useNavigate } from "react-router";
import { apiPost } from "../api/client";
import type { Company } from "../companies/Company";
import { CompanyForm, type CompanyFormValues } from "../companies/CompanyForm";

export function CompanyNewPage() {
  const navigate = useNavigate();

  async function handleSubmit(values: CompanyFormValues) {
    const company = await apiPost<Company>("/companies", values);
    void navigate(`/companies/${company.id}`, { replace: true });
  }

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <h1 className="text-2xl font-bold">New company</h1>
        <CompanyForm
          initialValues={{ name: "", website: "", notes: "" }}
          submitLabel="Create"
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
