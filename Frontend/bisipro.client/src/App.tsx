import { BrowserRouter,Navigate,  Routes, Route, useParams } from "react-router-dom";
import { lazy, Suspense } from "react";

import ProtectedRoute from "./routes/ProtectedRoute";
import { AuthProvider } from "./context/authContext";
import { useAuth } from "./context/authContext";
import { MainLayout } from "./layouts/MainLayout";
import { normaliseRole } from "./layouts/NavConfig";

// Lazy-loaded pages
const LoginPage = lazy(() => import("./pages/LoginPage"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AuthCallback = lazy(() => import("./context/AuthCallback"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AgentDashboardPage = lazy(() => import("./pages/AgentDashboardPage"));
const UserDashboardPage = lazy(() => import("./pages/UserDashboardPage"));
const GroupsPage = lazy(() => import("./pages/GroupsPage"));
const MyGroupsPage = lazy(() => import("./pages/MyGroupsPage"));
const GroupDetailsPage = lazy(() => import("./pages/GroupDetailsPage"));
const GroupMemberPage = lazy(() => import("./pages/GroupMemberPage"));
const GroupMemberDetails = lazy(() => import("./pages/GroupMemberDetails"));
const MembersPage = lazy(() => import("./pages/MembersPage"));
const JoinRequestsPage = lazy(() => import("./pages/JoinRequestsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const KycPage = lazy(() => import("./pages/KycPage"));
const KycRequestsPage = lazy(() => import("./pages/KycRequestsPage"));
const AuctionGroupsPage = lazy(() => import("./pages/AuctionGroupsPage"));
const AuctionPage = lazy(() => import("./pages/AuctionPage"));
const UserAuctionPage = lazy(() => import("./pages/UserAuctionPage"));

function App() {

    return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                <Route path="/dashboard" element={<DashboardRoute />}/>
                <Route path="/groups" element={<GroupsPage />}/>
                <Route path="/groups/my" element={<MyGroupsPage />}/>
                <Route path="/members" element={<MembersPage role="Users" />}/>
                <Route path="/agents" element={<MembersPage role="Agent" />}/>
                <Route path="/group/members" element={<GroupMemberPage/>}/>
                <Route path="/group/members/:userId" element={<GroupMemberDetails />}/>
                <Route path="/join-requests" element={<JoinRequestsPage />}/>
                <Route path="/groups/:groupId" element={<GroupDetailsPage />}/>
                <Route path="/profile" element={<ProfilePage />}/>
                <Route path="/kyc" element={<KycRoute />}/>
                <Route path="/auctions" element={<AuctionRoute />}/>
                <Route path="/auctions/:groupId" element={<AuctionRoute />}/>
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
    );
}

function DashboardRoute() {
  const { user } = useAuth();
  const role = normaliseRole(user?.role)

  if (role === "agent") return <AgentDashboardPage />
  if (role === "user") return <UserDashboardPage />

  return <Dashboard />
}

/** The admin reviews KYC, a user submits it, and an agent has no part in it. */
function KycRoute() {
  const { user } = useAuth();
  const role = normaliseRole(user?.role)

  if (role === "admin") return <KycRequestsPage />
  if (role === "user") return <KycPage />

  return <Navigate to="/dashboard" replace />
}

/**
 * The list of auctions, or the auction of one group. The admin runs it and a
 * user places bolis in it. There is no agent page yet.
 */
function AuctionRoute() {
  const { user } = useAuth();
  const { groupId } = useParams();
  const role = normaliseRole(user?.role)

  if (role === "agent") return <Navigate to="/dashboard" replace />
  if (!groupId) return <AuctionGroupsPage />

  // The key gives every group its own page state and connection.
  return role === "admin"
    ? <AuctionPage key={groupId} groupId={groupId} />
    : <UserAuctionPage key={groupId} groupId={groupId} />
}

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />

        <p className="mt-4 text-sm text-muted-foreground">
          Loading...
        </p>
      </div>
    </div>
  );
}


export default App;
