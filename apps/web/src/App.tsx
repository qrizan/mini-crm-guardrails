import { BrowserRouter, Route, Routes } from "react-router";
import { CurrentUserProvider } from "./auth/CurrentUserContext";
import { CompanyDetailPage } from "./routes/CompanyDetailPage";
import { CompanyListPage } from "./routes/CompanyListPage";
import { CompanyNewPage } from "./routes/CompanyNewPage";
import { ContactDetailPage } from "./routes/ContactDetailPage";
import { ContactListPage } from "./routes/ContactListPage";
import { ContactNewPage } from "./routes/ContactNewPage";
import { DealDetailPage } from "./routes/DealDetailPage";
import { DealListPage } from "./routes/DealListPage";
import { DealNewPage } from "./routes/DealNewPage";
import { HomePage } from "./routes/HomePage";
import { LoginPage } from "./routes/LoginPage";
import { RequireAuth } from "./routes/RequireAuth";
import { RequireGuest } from "./routes/RequireGuest";
import { UserDetailPage } from "./routes/UserDetailPage";
import { UserListPage } from "./routes/UserListPage";
import { UserNewPage } from "./routes/UserNewPage";

export function App() {
  return (
    <CurrentUserProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<RequireGuest />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/companies" element={<CompanyListPage />} />
            <Route path="/companies/new" element={<CompanyNewPage />} />
            <Route path="/companies/:id" element={<CompanyDetailPage />} />
            <Route path="/contacts" element={<ContactListPage />} />
            <Route path="/contacts/new" element={<ContactNewPage />} />
            <Route path="/contacts/:id" element={<ContactDetailPage />} />
            <Route path="/deals" element={<DealListPage />} />
            <Route path="/deals/new" element={<DealNewPage />} />
            <Route path="/deals/:id" element={<DealDetailPage />} />
            <Route path="/users" element={<UserListPage />} />
            <Route path="/users/new" element={<UserNewPage />} />
            <Route path="/users/:id" element={<UserDetailPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CurrentUserProvider>
  );
}
