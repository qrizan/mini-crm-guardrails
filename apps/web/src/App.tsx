import { BrowserRouter, Route, Routes } from "react-router";
import { CurrentUserProvider } from "./auth/CurrentUserContext";
import { CompanyDetailPage } from "./routes/CompanyDetailPage";
import { CompanyListPage } from "./routes/CompanyListPage";
import { CompanyNewPage } from "./routes/CompanyNewPage";
import { HomePage } from "./routes/HomePage";
import { LoginPage } from "./routes/LoginPage";
import { RequireAuth } from "./routes/RequireAuth";
import { RequireGuest } from "./routes/RequireGuest";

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
          </Route>
        </Routes>
      </BrowserRouter>
    </CurrentUserProvider>
  );
}
