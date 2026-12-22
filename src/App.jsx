import { Routes, Route, Navigate } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import { scheduleDetailChunksPreload } from './utils/detailCache'
import AppNavbar     from './components/layout/Navbar'
import Footer        from './components/layout/Footer'
import ProtectedRoute from './components/common/ProtectedRoute'
import GuestOnlyRoute from './components/common/GuestOnlyRoute'
import ScrollToTop   from './components/common/ScrollToTop'
import BackToTop     from './components/common/BackToTop'
import FloatingBottomNav from './components/layout/FloatingBottomNav'
import ErrorBoundary from './components/common/ErrorBoundary'
import GlobalDialog from './components/common/GlobalDialog'
import { Toaster } from 'react-hot-toast'
import AdminRoute    from './components/admin/AdminRoute'
import DoctorRoute   from './components/admin/DoctorRoute'
import HospitalRoute from './components/admin/HospitalRoute'
import AgentRoute    from './components/agent/AgentRoute'
import AgentLayout   from './components/agent/AgentLayout'
import AdminLayout   from './components/admin/AdminLayout'
import SubscriptionGate from './components/admin/SubscriptionGate'
import DashboardRedirect from './components/common/DashboardRedirect'
import SystemNoticeOverlay from './components/common/SystemNoticeOverlay'

// Public pages
const HomePage            = lazy(() => import('./pages/HomePage'))
const DoctorsPage         = lazy(() => import('./pages/DoctorsPage'))
const DoctorDetailPage    = lazy(() => import('./pages/DoctorDetailPage'))
const HospitalsPage       = lazy(() => import('./pages/HospitalsPage'))
const HospitalDetailPage  = lazy(() => import('./pages/HospitalDetailPage'))
const SpecialtiesPage     = lazy(() => import('./pages/SpecialtiesPage'))
const SpecialtyDetailPage = lazy(() => import('./pages/SpecialtyDetailPage'))
const SearchPage          = lazy(() => import('./pages/SearchPage'))
const BookAppointmentPage = lazy(() => import('./pages/BookAppointmentPage'))
const QuickAppointmentPage = lazy(() => import('./pages/QuickAppointmentPage'))
const MyAppointmentsPage    = lazy(() => import('./pages/MyAppointmentsPage'))
const AppointmentTicketPage = lazy(() => import('./pages/AppointmentTicketPage'))
const ProfilePage           = lazy(() => import('./pages/ProfilePage'))
const ForgotPasswordPage    = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage     = lazy(() => import('./pages/ResetPasswordPage'))
const TopDoctorsPage        = lazy(() => import('./pages/TopDoctorsPage'))
const TopHospitalsPage      = lazy(() => import('./pages/TopHospitalsPage'))
const LoginPage             = lazy(() => import('./pages/LoginPage'))
const RegisterPage          = lazy(() => import('./pages/RegisterPage'))
const JoinPartnerLandingPage = lazy(() => import('./pages/JoinPartnerLandingPage'))
const ServicesPage          = lazy(() => import('./pages/ServicesPage'))
const ServiceDetailPage      = lazy(() => import('./pages/ServiceDetailPage'))
const ContactPage           = lazy(() => import('./pages/ContactPage'))
const BloodDonorsPage       = lazy(() => import('./pages/BloodDonorsPage'))
const BloodDonorRegisterPage = lazy(() => import('./pages/BloodDonorRegisterPage'))
const PharmacyRegisterPage   = lazy(() => import('./pages/PharmacyRegisterPage'))
const PharmacyListPage       = lazy(() => import('./pages/PharmacyListPage'))
const AmbulancesPage         = lazy(() => import('./pages/AmbulancesPage'))
const AmbulanceRegisterPage  = lazy(() => import('./pages/AmbulanceRegisterPage'))

// Auth pages (NEW — dual patient/doctor system)
const RegistrationChoicePage = lazy(() => import('./pages/auth/RegistrationChoicePage'))
const OtpVerificationPage    = lazy(() => import('./pages/auth/OtpVerificationPage'))
const PatientRegisterPage    = lazy(() => import('./pages/auth/PatientRegisterPage'))
const DoctorRegisterPage     = lazy(() => import('./pages/auth/DoctorRegisterPage'))
const PublicDisplayBoardPage = lazy(() => import('./pages/PublicDisplayBoardPage'))
const LoginChoicePage        = lazy(() => import('./pages/auth/LoginChoicePage'))
const PatientLoginPage       = lazy(() => import('./pages/auth/PatientLoginPage'))
const DoctorLoginPage        = lazy(() => import('./pages/auth/DoctorLoginPage'))
const HospitalLoginPage      = lazy(() => import('./pages/auth/HospitalLoginPage'))
const AdminSecureLoginPage   = lazy(() => import('./pages/auth/AdminSecureLoginPage'))
const AgentLoginPage         = lazy(() => import('./pages/auth/AgentLoginPage'))
const HospitalRegisterPage   = lazy(() => import('./pages/auth/HospitalRegisterPage'))
const PendingVerificationPage = lazy(() => import('./pages/auth/PendingVerificationPage'))

// Info Pages
const AboutPage             = lazy(() => import('./pages/info/AboutPage'))
const LegalPage             = lazy(() => import('./pages/info/LegalPage'))
const SupportPage           = lazy(() => import('./pages/info/SupportPage'))
const DoctorInfoPage        = lazy(() => import('./pages/info/DoctorInfoPage'))
const HospitalInfoPage      = lazy(() => import('./pages/info/HospitalInfoPage'))
const PublicPackagesPage    = lazy(() => import('./pages/PublicPackagesPage'))
const PatientInfoPage       = lazy(() => import('./pages/info/PatientInfoPage'))
const NotFoundPage          = lazy(() => import('./pages/info/NotFoundPage'))

// Admin pages
const DashboardPage       = lazy(() => import('./pages/admin/DashboardPage'))
const DoctorListPage      = lazy(() => import('./pages/admin/doctors/DoctorListPage'))
const DoctorFormPage      = lazy(() => import('./pages/admin/doctors/DoctorFormPage'))
const DoctorDetailPageAdmin = lazy(() => import('./pages/admin/doctors/DoctorDetailPage'))
const HospitalListPage    = lazy(() => import('./pages/admin/hospitals/HospitalListPage'))
const HospitalFormPage    = lazy(() => import('./pages/admin/hospitals/HospitalFormPage'))
const HospitalDetailPageAdmin = lazy(() => import('./pages/admin/hospitals/HospitalDetailPage'))
const SpecialtyListPage   = lazy(() => import('./pages/admin/specialties/SpecialtyListPage'))
const SpecialtyFormPage   = lazy(() => import('./pages/admin/specialties/SpecialtyFormPage'))
const DivisionListPage    = lazy(() => import('./pages/admin/divisions/DivisionListPage'))
const DivisionFormPage    = lazy(() => import('./pages/admin/divisions/DivisionFormPage'))
const DistrictListPage    = lazy(() => import('./pages/admin/districts/DistrictListPage'))
const DistrictFormPage    = lazy(() => import('./pages/admin/districts/DistrictFormPage'))
const UpazilaListPage     = lazy(() => import('./pages/admin/upazilas/UpazilaListPage'))
const UpazilaFormPage     = lazy(() => import('./pages/admin/upazilas/UpazilaFormPage'))
const UnionListPage       = lazy(() => import('./pages/admin/unions/UnionListPage'))
const UnionFormPage       = lazy(() => import('./pages/admin/unions/UnionFormPage'))
const ChamberListPage     = lazy(() => import('./pages/admin/chambers/ChamberListPage'))
const ChamberFormPage     = lazy(() => import('./pages/admin/chambers/ChamberFormPage'))
const AppointmentListPage = lazy(() => import('./pages/admin/appointments/AppointmentListPage'))
const AppointmentFormPage = lazy(() => import('./pages/admin/appointments/AppointmentFormPage'))
const AppointmentViewPage = lazy(() => import('./pages/admin/appointments/AppointmentViewPage'))
const PrescriptionListPage = lazy(() => import('./pages/admin/prescriptions/PrescriptionListPage'))
const HighlightManagementPage = lazy(() => import('./pages/admin/highlights/HighlightManagementPage'))
const PrescriptionFormPage = lazy(() => import('./pages/admin/prescriptions/PrescriptionFormPage'))
const PrescriptionViewPage = lazy(() => import('./pages/admin/prescriptions/PrescriptionViewPage'))
const PrescriptionVerifyPage = lazy(() => import('./pages/PrescriptionVerifyPage'))
const DoctorNotesPage      = lazy(() => import('./pages/admin/prescriptions/DoctorNotesPage'))
const MedicineListPage    = lazy(() => import('./pages/admin/medicines/MedicineListPage'))
const MedicineFormPage    = lazy(() => import('./pages/admin/medicines/MedicineFormPage'))
const InvestigationListPage = lazy(() => import('./pages/admin/investigations/InvestigationListPage'))
const ClinicalAdviceListPage = lazy(() => import('./pages/admin/advices/ClinicalAdviceListPage'))
const ChiefComplaintListPage = lazy(() => import('./pages/admin/clinical/ChiefComplaintListPage'))
const DosagePresetListPage = lazy(() => import('./pages/admin/clinical/DosagePresetListPage'))
const DoctorCredentialListPage = lazy(() => import('./pages/admin/credentials/DoctorCredentialListPage'))
const CompanyListPage = lazy(() => import('./pages/admin/pharma/CompanyListPage'))
const DosageTypeListPage = lazy(() => import('./pages/admin/pharma/DosageTypeListPage'))
const UserListPage        = lazy(() => import('./pages/admin/users/UserListPage'))
const AdminManagementPage = lazy(() => import('./pages/admin/AdminManagementPage'))
const PatientProfilePage  = lazy(() => import('./pages/admin/users/PatientProfilePage'))
const PaymentListPage     = lazy(() => import('./pages/admin/payments/PaymentListPage'))
const ContentManagerPage  = lazy(() => import('./pages/admin/content/ContentManagerPage'))
const ServiceListPage    = lazy(() => import('./pages/admin/services/ServiceListPage'))
const ServiceFormPage    = lazy(() => import('./pages/admin/services/ServiceFormPage'))
const ContactMessageListPage = lazy(() => import('./pages/admin/contact/ContactMessageListPage'))
const PatientListPage     = lazy(() => import('./pages/admin/patients/PatientListPage'))
const PatientFormPage     = lazy(() => import('./pages/admin/patients/PatientFormPage'))
const AdminBloodDonorsPage = lazy(() => import('./pages/admin/AdminBloodDonorsPage'))
const AdminPharmaciesPage  = lazy(() => import('./pages/admin/AdminPharmaciesPage'))
const AdminAmbulancesPage  = lazy(() => import('./pages/admin/AdminAmbulancesPage'))

// Doctor Leave pages
const DoctorLeavePage      = lazy(() => import('./pages/admin/leaves/DoctorLeavePage'))
const AdminDoctorLeavePage = lazy(() => import('./pages/admin/leaves/AdminDoctorLeavePage'))

// Subscription pages
const SubscriptionPage       = lazy(() => import('./pages/admin/subscription/SubscriptionPage'))
const DoctorSubscriptionExperiencePage = lazy(() => import('./pages/admin/subscription/DoctorSubscriptionExperiencePage'))
const HospitalSubscriptionExperiencePage = lazy(() => import('./pages/admin/subscription/HospitalSubscriptionExperiencePage'))
const CheckoutPage           = lazy(() => import('./pages/admin/subscription/CheckoutPage'))
const SubscriptionHistoryPage = lazy(() => import('./pages/admin/subscription/SubscriptionHistoryPage'))

const AdminSubscriptionListPage = lazy(() => import('./pages/admin/subscription/AdminSubscriptionListPage'))
const NotificationsPage      = lazy(() => import('./pages/admin/subscription/NotificationsPage'))
const AdminPackagesPage      = lazy(() => import('./pages/admin/subscription/AdminPackagesPage'))
const AdminPromoCodesPage    = lazy(() => import('./pages/admin/subscription/AdminPromoCodesPage'))
const AdminTrialDaysPage     = lazy(() => import('./pages/admin/subscription/AdminTrialDaysPage'))
const AdminMessagesPage      = lazy(() => import('./pages/admin/subscription/AdminMessagesPage'))

// Enterprise Admin Billing Management (Phase 3)
const AdminBillingDashboardPage  = lazy(() => import('./pages/admin/billing/AdminBillingDashboardPage'))
const AdminPlansPage             = lazy(() => import('./pages/admin/billing/AdminPlansPage'))
const AdminFeatureMatrixPage     = lazy(() => import('./pages/admin/billing/AdminFeatureMatrixPage'))
const AdminSubscribersPage       = lazy(() => import('./pages/admin/billing/AdminSubscribersPage'))
const AdminInvoicesPage          = lazy(() => import('./pages/admin/billing/AdminInvoicesPage'))
const AdminTransactionsPage      = lazy(() => import('./pages/admin/billing/AdminTransactionsPage'))
const AdminCouponsPage           = lazy(() => import('./pages/admin/billing/AdminCouponsPage'))
const AdminBillingSettingsPage   = lazy(() => import('./pages/admin/billing/AdminBillingSettingsPage'))
const AdminGatewaySettingsPage   = lazy(() => import('./pages/admin/billing/AdminGatewaySettingsPage'))
const AdminSmsSettingsPage       = lazy(() => import('./pages/admin/AdminSmsSettingsPage'))

// Commission & Service Management
const ServiceEnablementPage  = lazy(() => import('./pages/admin/commission/ServiceEnablementPage'))

// Reports
const CommissionReportPage   = lazy(() => import('./pages/admin/reports/CommissionReportPage'))
const HospitalCommissionReportPage = lazy(() => import('./pages/admin/reports/HospitalCommissionReportPage'))
const DoctorCommissionReportPage = lazy(() => import('./pages/admin/reports/DoctorCommissionReportPage'))
const PurchaseReportPage     = lazy(() => import('./pages/admin/reports/PurchaseReportPage'))

// Admin Profile & Password
const AdminProfilePage       = lazy(() => import('./pages/admin/AdminProfilePage'))
const AdminPasswordPage      = lazy(() => import('./pages/admin/AdminPasswordPage'))
const AdminSecurityPage      = lazy(() => import('./pages/admin/AdminSecurityPage'))

// Audit Log
const AuditLogPage           = lazy(() => import('./pages/admin/audit/AuditLogPage'))
const SystemHealthPage       = lazy(() => import('./pages/admin/SystemHealthPage'))
const AdminSystemSettingsPage = lazy(() => import('./pages/admin/AdminSystemSettingsPage'))

// Review Moderation, Dispute Reports & Portals
const ReviewModerationPage   = lazy(() => import('./pages/admin/reviews/ReviewModerationPage'))
const ReviewReportsPage      = lazy(() => import('./pages/admin/reviews/ReviewReportsPage'))
const DoctorReviewsPage      = lazy(() => import('./pages/admin/doctors/DoctorReviewsPage'))
const HospitalReviewsPage    = lazy(() => import('./pages/admin/hospitals/HospitalReviewsPage'))

// Serial Display & Live Queue Management
const SerialDisplayManagerPage = lazy(() => import('./pages/admin/display/SerialDisplayManagerPage'))

// Field Agent Pages
const AgentDashboardPage = lazy(() => import('./pages/agent/AgentDashboardPage'))
const DoctorOnboardWizardPage = lazy(() => import('./pages/agent/DoctorOnboardWizardPage'))
const HospitalOnboardWizardPage = lazy(() => import('./pages/agent/HospitalOnboardWizardPage'))
const SubmissionsTrackerPage = lazy(() => import('./pages/agent/SubmissionsTrackerPage'))
const AgentWalletPage = lazy(() => import('./pages/agent/AgentWalletPage'))

// Admin Field Agent Governance Desk
const AgentDirectoryPage = lazy(() => import('./pages/admin/agent/AgentDirectoryPage'))
const OnboardingVerificationDeskPage = lazy(() => import('./pages/admin/agent/OnboardingVerificationDeskPage'))
const PayoutApprovalDeskPage = lazy(() => import('./pages/admin/agent/PayoutApprovalDeskPage'))
const AgentCommissionSettingsPage = lazy(() => import('./pages/admin/agent/AgentCommissionSettingsPage'))
const AgentApplicationsPage = lazy(() => import('./pages/admin/agent/AgentApplicationsPage'))
const CareerLandingPage = lazy(() => import('./pages/public/CareerLandingPage'))
const AgentCareerPortalPage = lazy(() => import('./pages/public/AgentCareerPortalPage'))


function PageLoader() {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 999999,
      background: '#FFFFFF',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      userSelect: 'none',
      overflow: 'hidden'
    }}>
      <div style={{
        position: 'absolute',
        width: 340,
        height: 340,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0, 230, 153, 0.16) 0%, rgba(5, 19, 37, 0.03) 60%, transparent 75%)',
        animation: 'ambientPulse 3s ease-in-out infinite alternate',
        pointerEvents: 'none'
      }} />
      <div style={{ position: 'relative', width: 120, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
        <svg style={{ width: 120, height: 120, display: 'block', overflow: 'visible' }} viewBox="16 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path className="svg-d-base" d="M 56 44 H 120 A 56 56 0 0 1 120 156 H 56" />
          <path className="svg-d-light-glow" d="M 56 44 H 120 A 56 56 0 0 1 120 156 H 56" />
          <path className="svg-d-light-beam" d="M 56 44 H 120 A 56 56 0 0 1 120 156 H 56" />
          <g className="svg-plus-cross">
            <line className="svg-plus-arm" x1="88" y1="76" x2="88" y2="124" />
            <line className="svg-plus-arm" x1="64" y1="100" x2="112" y2="100" />
          </g>
        </svg>
      </div>

      <style>{`
        .svg-d-base {
          stroke: #051325;
          stroke-width: 26;
          stroke-linecap: round;
          stroke-linejoin: round;
          filter: drop-shadow(0 8px 20px rgba(5, 19, 37, 0.15));
        }
        .svg-d-light-beam {
          stroke: #00FFB0;
          stroke-width: 5;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 90 220;
          stroke-dashoffset: 310;
          filter: drop-shadow(0 0 8px #00FFB0) drop-shadow(0 0 14px rgba(0, 255, 176, 0.8));
          animation: lightBeamSweep 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .svg-d-light-glow {
          stroke: rgba(0, 255, 176, 0.4);
          stroke-width: 12;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 100 210;
          stroke-dashoffset: 310;
          filter: blur(4px);
          animation: lightBeamSweep 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .svg-plus-cross {
          filter: drop-shadow(0 0 12px rgba(0, 230, 153, 0.75)) drop-shadow(0 0 20px rgba(0, 230, 153, 0.4));
          animation: crossGlowPulse 2.2s ease-in-out infinite alternate;
          transform-box: view-box;
          transform-origin: 88px 100px;
        }
        .svg-plus-arm {
          stroke: #00B875;
          stroke-width: 18;
          stroke-linecap: round;
        }
        @keyframes lightBeamSweep {
          0% { stroke-dashoffset: 310; opacity: 0.2; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { stroke-dashoffset: -310; opacity: 0.2; }
        }
        @keyframes crossGlowPulse {
          0% { transform: scale(0.97); filter: drop-shadow(0 0 6px rgba(0, 230, 153, 0.4)); }
          100% { transform: scale(1.04); filter: drop-shadow(0 0 16px rgba(0, 230, 153, 0.95)) drop-shadow(0 0 24px rgba(0, 255, 176, 0.6)); }
        }
        @keyframes ambientPulse {
          0% { transform: scale(0.92); opacity: 0.4; }
          100% { transform: scale(1.15); opacity: 0.9; }
        }
      `}</style>
    </div>
  )
}

function App() {
  useEffect(() => {
    scheduleDetailChunksPreload()
  }, [])

  return (
    <ErrorBoundary message="পেজটি লোড হতে সাময়িক সমস্যা হয়েছে। নিচের বাটনে ক্লিক করে আবার চেষ্টা করুন।">
      <ScrollToTop />
      <SystemNoticeOverlay />

      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ===== ADMIN PANEL ROUTES ===== */}
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />

            {/* Doctors */}
            <Route path="doctors" element={<DoctorListPage />} />
            <Route path="doctors/create" element={<DoctorFormPage />} />
            <Route path="doctors/edit/:id" element={<DoctorFormPage />} />
            <Route path="doctors/view/:id" element={<DoctorDetailPageAdmin />} />

            {/* Hospitals */}
            <Route path="hospitals" element={<HospitalListPage />} />
            <Route path="hospitals/create" element={<HospitalFormPage />} />
            <Route path="hospitals/edit/:id" element={<HospitalFormPage />} />
            <Route path="hospitals/view/:id" element={<HospitalDetailPageAdmin />} />

            {/* Specialties */}
            <Route path="specialties" element={<SpecialtyListPage />} />
            <Route path="specialties/create" element={<SpecialtyFormPage />} />
            <Route path="specialties/edit/:id" element={<SpecialtyFormPage />} />

            {/* Divisions */}
            <Route path="divisions" element={<DivisionListPage />} />
            <Route path="divisions/create" element={<DivisionFormPage />} />
            <Route path="divisions/edit/:id" element={<DivisionFormPage />} />

            {/* Districts */}
            <Route path="districts" element={<DistrictListPage />} />
            <Route path="districts/create" element={<DistrictFormPage />} />
            <Route path="districts/edit/:id" element={<DistrictFormPage />} />

            {/* Upazilas */}
            <Route path="upazilas" element={<UpazilaListPage />} />
            <Route path="upazilas/create" element={<UpazilaFormPage />} />
            <Route path="upazilas/edit/:id" element={<UpazilaFormPage />} />

            {/* Unions */}
            <Route path="unions" element={<UnionListPage />} />
            <Route path="unions/create" element={<UnionFormPage />} />
            <Route path="unions/edit/:id" element={<UnionFormPage />} />

            {/* Chambers */}
            <Route path="chambers" element={<ChamberListPage />} />
            <Route path="chambers/create" element={<ChamberFormPage />} />
            <Route path="chambers/edit/:id" element={<ChamberFormPage />} />

            {/* Doctor Leaves */}
            <Route path="my-leaves" element={<DoctorLeavePage />} />
            <Route path="leaves" element={<DoctorLeavePage />} />
            <Route path="doctor-leaves" element={<AdminDoctorLeavePage />} />

            {/* Appointments & Live Serial Queue */}
            <Route path="appointments" element={<AppointmentListPage />} />
            <Route path="appointments/create" element={<AppointmentFormPage />} />
            <Route path="appointments/edit/:id" element={<AppointmentFormPage />} />
            <Route path="appointments/view/:id" element={<AppointmentViewPage />} />
            <Route path="serial-display" element={<SerialDisplayManagerPage />} />
            <Route path="queue-display" element={<SerialDisplayManagerPage />} />

            {/* Prescriptions */}
            <Route path="prescriptions" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionListPage /></SubscriptionGate>} />
            <Route path="prescriptions/create" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionFormPage /></SubscriptionGate>} />
            <Route path="prescriptions/edit/:id" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionFormPage /></SubscriptionGate>} />
            <Route path="prescriptions/view/:id" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionViewPage /></SubscriptionGate>} />
            <Route path="notes" element={<SubscriptionGate moduleName="My Notes"><DoctorNotesPage /></SubscriptionGate>} />

            {/* Patients (NEW — separate registration table) */}
            <Route path="patients" element={<PatientListPage />} />
            <Route path="patients/create" element={<PatientFormPage />} />
            <Route path="patients/edit/:id" element={<PatientFormPage />} />
            <Route path="patients/view/:id" element={<PatientProfilePage />} />
            <Route path="patients/:id" element={<PatientProfilePage />} />

            {/* Blood Donors Management (Admin) */}
            <Route path="blood-donors" element={<AdminBloodDonorsPage />} />

            {/* Pharmacies Management (Admin) */}
            <Route path="pharmacies" element={<AdminPharmaciesPage />} />

            {/* Ambulances Management (Admin) */}
            <Route path="ambulances" element={<AdminAmbulancesPage />} />

            {/* Users & Admins */}
            <Route path="users" element={<UserListPage />} />
            <Route path="users/:id" element={<PatientProfilePage />} />
            <Route path="admins" element={<AdminManagementPage />} />

            {/* Medicines */}
            <Route path="medicines" element={<SubscriptionGate moduleName="Medicines"><MedicineListPage /></SubscriptionGate>} />
            <Route path="medicines/create" element={<SubscriptionGate moduleName="Medicines"><MedicineFormPage /></SubscriptionGate>} />
            <Route path="medicines/edit/:id" element={<SubscriptionGate moduleName="Medicines"><MedicineFormPage /></SubscriptionGate>} />

            {/* Clinical & Pharma Masters */}
            <Route path="investigations" element={<InvestigationListPage />} />
            <Route path="clinical-advices" element={<ClinicalAdviceListPage />} />
            <Route path="chief-complaints" element={<ChiefComplaintListPage />} />
            <Route path="dosage-presets" element={<DosagePresetListPage />} />
            <Route path="doctor-credentials" element={<DoctorCredentialListPage />} />
            <Route path="companies" element={<CompanyListPage />} />
            <Route path="dosage-types" element={<DosageTypeListPage />} />

            {/* Payments */}
            <Route path="payments" element={<PaymentListPage />} />

            {/* Content Management */}
            <Route path="content" element={<ContentManagerPage />} />
            <Route path="services" element={<ServiceListPage />} />
            <Route path="services/create" element={<ServiceFormPage />} />
            <Route path="services/edit/:id" element={<ServiceFormPage />} />
            <Route path="contact-messages" element={<ContactMessageListPage />} />

            {/* Subscription System */}
            <Route path="subscription" element={<DoctorSubscriptionExperiencePage />} />
            <Route path="hospital-subscription" element={<HospitalSubscriptionExperiencePage />} />
            <Route path="subscription/packages" element={<SubscriptionPage />} />
            <Route path="subscription/checkout" element={<CheckoutPage />} />
            <Route path="subscription/checkout/:packageId" element={<CheckoutPage />} />
            <Route path="subscription/history" element={<SubscriptionHistoryPage />} />
            <Route path="notifications" element={<NotificationsPage />} />


            {/* Admin Subscription Management */}
            <Route path="subscriptions" element={<AdminSubscriptionListPage />} />
            <Route path="subscription-packages" element={<AdminPackagesPage />} />
            <Route path="promo-codes" element={<AdminPromoCodesPage />} />
            <Route path="trial-days" element={<AdminTrialDaysPage />} />
            <Route path="highlights" element={<HighlightManagementPage />} />
            <Route path="messages" element={<AdminMessagesPage />} />

            {/* Enterprise Admin Billing Management (Phase 3) */}
            <Route path="billing" element={<Navigate to="/admin/billing/dashboard" replace />} />
            <Route path="billing/dashboard" element={<AdminBillingDashboardPage />} />
            <Route path="billing/plans" element={<AdminPlansPage />} />
            <Route path="billing/matrix" element={<AdminFeatureMatrixPage />} />
            <Route path="billing/subscribers" element={<AdminSubscribersPage />} />
            <Route path="billing/invoices" element={<AdminInvoicesPage />} />
            <Route path="billing/transactions" element={<AdminTransactionsPage />} />
            <Route path="billing/coupons" element={<AdminCouponsPage />} />
            <Route path="billing/settings" element={<AdminBillingSettingsPage />} />
            <Route path="billing/gateways" element={<AdminGatewaySettingsPage />} />
            <Route path="sms-settings" element={<AdminSmsSettingsPage />} />
            <Route path="sms-logs" element={<Navigate to="/admin/sms-settings?tab=logs" replace />} />


            {/* Commission & Service Management */}
            <Route path="commission" element={<ServiceEnablementPage />} />

            {/* Reports */}
            <Route path="reports/commission" element={<CommissionReportPage />} />
            <Route path="reports/doctor-commission" element={<DoctorCommissionReportPage />} />
            <Route path="reports/hospital-commission" element={<HospitalCommissionReportPage />} />
            <Route path="commission-report" element={<CommissionReportPage />} />
            <Route path="doctor-commission-report" element={<DoctorCommissionReportPage />} />
            <Route path="hospital-commission-report" element={<HospitalCommissionReportPage />} />
            <Route path="reports/purchase" element={<PurchaseReportPage />} />

            {/* Profile & Password */}
            <Route path="profile" element={<AdminProfilePage />} />
            <Route path="password" element={<AdminPasswordPage />} />
            <Route path="security" element={<AdminSecurityPage />} />

            {/* Review Moderation & Dispute Reports (Admin) */}
            <Route path="reviews/moderation" element={<ReviewModerationPage />} />
            <Route path="reviews/reports" element={<ReviewReportsPage />} />

            {/* Doctor & Hospital Review Portals */}
            <Route path="doctor-reviews" element={<DoctorReviewsPage />} />
            <Route path="hospital-reviews" element={<HospitalReviewsPage />} />

            {/* Audit Log */}
            <Route path="audit-logs" element={<AuditLogPage />} />

            {/* Enterprise System Health & Observability */}
            <Route path="system-health" element={<SystemHealthPage />} />
            <Route path="system-settings" element={<AdminSystemSettingsPage />} />

            {/* Field Agent & Provider Governance Desk */}
            <Route path="agents" element={<AgentDirectoryPage />} />
            <Route path="agent-applications" element={<AgentApplicationsPage />} />
            <Route path="onboarding-desk" element={<OnboardingVerificationDeskPage />} />
            <Route path="agent-payouts" element={<PayoutApprovalDeskPage />} />
            <Route path="agent-commissions" element={<AgentCommissionSettingsPage />} />
          </Route>

          {/* ===== DOCTOR PORTAL ROUTES ===== */}
          <Route
            path="/doctor/*"
            element={
              <DoctorRoute>
                <AdminLayout />
              </DoctorRoute>
            }
          >
            <Route index element={<Navigate to="/doctor/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />

            {/* Doctor Profile & Chambers */}
            <Route path="my-profile" element={<DoctorListPage />} />
            <Route path="profile" element={<DoctorListPage />} />
            <Route path="doctors" element={<Navigate to="/doctor/my-profile" replace />} />
            <Route path="my-profile/edit/:id" element={<DoctorFormPage />} />
            <Route path="profile/edit/:id" element={<DoctorFormPage />} />
            <Route path="doctors/edit/:id" element={<DoctorFormPage />} />
            <Route path="doctors/view/:id" element={<DoctorDetailPageAdmin />} />
            <Route path="chambers" element={<ChamberListPage />} />
            <Route path="my-chambers" element={<ChamberListPage />} />
            <Route path="chambers/create" element={<ChamberFormPage />} />
            <Route path="chambers/edit/:id" element={<ChamberFormPage />} />

            {/* Doctor Leaves */}
            <Route path="my-leaves" element={<DoctorLeavePage />} />
            <Route path="leaves" element={<DoctorLeavePage />} />

            {/* Appointments & Live Serial Queue */}
            <Route path="appointments" element={<AppointmentListPage />} />
            <Route path="appointments/create" element={<AppointmentFormPage />} />
            <Route path="appointments/edit/:id" element={<AppointmentFormPage />} />
            <Route path="appointments/view/:id" element={<AppointmentViewPage />} />
            <Route path="serial-display" element={<SerialDisplayManagerPage />} />
            <Route path="queue-display" element={<SerialDisplayManagerPage />} />

            {/* Prescriptions & Clinical Notes */}
            <Route path="prescriptions" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionListPage /></SubscriptionGate>} />
            <Route path="prescriptions/create" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionFormPage /></SubscriptionGate>} />
            <Route path="prescriptions/edit/:id" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionFormPage /></SubscriptionGate>} />
            <Route path="prescriptions/view/:id" element={<SubscriptionGate moduleName="Prescriptions"><PrescriptionViewPage /></SubscriptionGate>} />
            <Route path="notes" element={<SubscriptionGate moduleName="My Notes"><DoctorNotesPage /></SubscriptionGate>} />

            {/* Patients */}
            <Route path="patients" element={<PatientListPage />} />
            <Route path="patients/create" element={<PatientFormPage />} />
            <Route path="patients/edit/:id" element={<PatientFormPage />} />
            <Route path="patients/view/:id" element={<PatientProfilePage />} />
            <Route path="patients/:id" element={<PatientProfilePage />} />

            {/* Medicines */}
            <Route path="medicines" element={<SubscriptionGate moduleName="Medicines"><MedicineListPage /></SubscriptionGate>} />
            <Route path="medicines/create" element={<SubscriptionGate moduleName="Medicines"><MedicineFormPage /></SubscriptionGate>} />
            <Route path="medicines/edit/:id" element={<SubscriptionGate moduleName="Medicines"><MedicineFormPage /></SubscriptionGate>} />

            {/* Clinical & Pharma Masters */}
            <Route path="investigations" element={<InvestigationListPage />} />
            <Route path="clinical-advices" element={<ClinicalAdviceListPage />} />
            <Route path="chief-complaints" element={<ChiefComplaintListPage />} />
            <Route path="dosage-presets" element={<DosagePresetListPage />} />
            <Route path="doctor-credentials" element={<DoctorCredentialListPage />} />
            <Route path="companies" element={<CompanyListPage />} />
            <Route path="dosage-types" element={<DosageTypeListPage />} />

            {/* Payments */}
            <Route path="payments" element={<PaymentListPage />} />

            {/* Doctor Earnings & Commission Statement */}
            <Route path="commission-report" element={<DoctorCommissionReportPage />} />
            <Route path="earnings" element={<DoctorCommissionReportPage />} />

            {/* Subscription Experience */}
            <Route path="subscription" element={<DoctorSubscriptionExperiencePage />} />
            <Route path="subscription/packages" element={<SubscriptionPage />} />
            <Route path="subscription/checkout" element={<CheckoutPage />} />
            <Route path="subscription/checkout/:packageId" element={<CheckoutPage />} />
            <Route path="subscription/history" element={<SubscriptionHistoryPage />} />
            <Route path="notifications" element={<NotificationsPage />} />

            {/* Reviews */}
            <Route path="doctor-reviews" element={<DoctorReviewsPage />} />

            {/* Profile & Password */}
            <Route path="account-profile" element={<AdminProfilePage />} />
            <Route path="password" element={<AdminPasswordPage />} />
            <Route path="security" element={<AdminSecurityPage />} />
          </Route>

          {/* ===== HOSPITAL PORTAL ROUTES ===== */}
          <Route
            path="/hospital/*"
            element={
              <HospitalRoute>
                <AdminLayout />
              </HospitalRoute>
            }
          >
            <Route index element={<Navigate to="/hospital/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />

            {/* Hospital Facility Profile */}
            <Route path="my-hospital" element={<HospitalListPage />} />
            <Route path="hospital-profile" element={<HospitalListPage />} />
            <Route path="hospitals" element={<Navigate to="/hospital/my-hospital" replace />} />
            <Route path="my-hospital/edit/:id" element={<HospitalFormPage />} />
            <Route path="hospitals/create" element={<Navigate to="/hospital/my-hospital" replace />} />
            <Route path="hospitals/edit/:id" element={<HospitalFormPage />} />
            <Route path="hospitals/view/:id" element={<HospitalDetailPageAdmin />} />

            {/* Hospital Doctors & Chambers */}
            <Route path="doctors" element={<DoctorListPage />} />
            <Route path="doctors/create" element={<DoctorFormPage />} />
            <Route path="doctors/edit/:id" element={<DoctorFormPage />} />
            <Route path="doctors/view/:id" element={<DoctorDetailPageAdmin />} />
            <Route path="chambers" element={<ChamberListPage />} />
            <Route path="chambers/create" element={<ChamberFormPage />} />
            <Route path="chambers/edit/:id" element={<ChamberFormPage />} />

            {/* Appointments & Live Serial Queue */}
            <Route path="appointments" element={<AppointmentListPage />} />
            <Route path="appointments/create" element={<AppointmentFormPage />} />
            <Route path="appointments/edit/:id" element={<AppointmentFormPage />} />
            <Route path="appointments/view/:id" element={<AppointmentViewPage />} />
            <Route path="serial-display" element={<SerialDisplayManagerPage />} />
            <Route path="queue-display" element={<SerialDisplayManagerPage />} />

            {/* Patients */}
            <Route path="patients" element={<PatientListPage />} />
            <Route path="patients/create" element={<PatientFormPage />} />
            <Route path="patients/edit/:id" element={<PatientFormPage />} />
            <Route path="patients/view/:id" element={<PatientProfilePage />} />
            <Route path="patients/:id" element={<PatientProfilePage />} />

            {/* Payments */}
            <Route path="payments" element={<PaymentListPage />} />

            {/* Hospital Subscription & Seats */}
            <Route path="hospital-subscription" element={<HospitalSubscriptionExperiencePage />} />
            <Route path="subscription" element={<HospitalSubscriptionExperiencePage />} />
            <Route path="subscription/packages" element={<SubscriptionPage />} />
            <Route path="subscription/checkout" element={<CheckoutPage />} />
            <Route path="subscription/checkout/:packageId" element={<CheckoutPage />} />
            <Route path="subscription/history" element={<SubscriptionHistoryPage />} />
            <Route path="notifications" element={<NotificationsPage />} />

            {/* Reviews */}
            <Route path="hospital-reviews" element={<HospitalReviewsPage />} />

            {/* Hospital Commission & Settlements */}
            <Route path="commission-report" element={<HospitalCommissionReportPage />} />
            <Route path="settlements" element={<HospitalCommissionReportPage />} />
            <Route path="hospital-commission-report" element={<HospitalCommissionReportPage />} />
            <Route path="doctor-commission-report" element={<Navigate to="/hospital/commission-report" replace />} />

            {/* Profile & Password */}
            <Route path="profile" element={<AdminProfilePage />} />
            <Route path="password" element={<AdminPasswordPage />} />
            <Route path="security" element={<AdminSecurityPage />} />
          </Route>

          {/* ===== FIELD AGENT PORTAL ROUTES (Standalone Enterprise Shell) ===== */}
          <Route
            path="/agent/*"
            element={
              <AgentRoute>
                <AgentLayout />
              </AgentRoute>
            }
          >
            <Route index element={<AgentDashboardPage />} />
            <Route path="dashboard" element={<Navigate to="/agent" replace />} />
            <Route path="onboard/doctor" element={<DoctorOnboardWizardPage />} />
            <Route path="onboard/hospital" element={<HospitalOnboardWizardPage />} />
            <Route path="tracker" element={<SubmissionsTrackerPage />} />
            <Route path="submissions" element={<Navigate to="/agent/tracker" replace />} />
            <Route path="wallet" element={<AgentWalletPage />} />
            <Route path="notifications" element={<div className="container-lg py-3 py-md-4 px-3 px-md-4" style={{ maxWidth: 1120 }}><NotificationsPage /></div>} />
          </Route>

          {/* ===== TV DISPLAY ROUTES & ADMIN SECURE ACCESS (Completely standalone) ===== */}
          <Route path="/admin-secure-access" element={<GuestOnlyRoute><AdminSecureLoginPage /></GuestOnlyRoute>} />
          <Route path="/display/:token" element={<PublicDisplayBoardPage />} />
          <Route path="/display/hospital/:hospitalId" element={<PublicDisplayBoardPage />} />
          <Route path="/queue-display/:token" element={<PublicDisplayBoardPage />} />
          <Route path="/queue-display/hospital/:hospitalId" element={<PublicDisplayBoardPage />} />

          {/* ===== GLOBAL ROLE-AWARE DASHBOARD REDIRECT ===== */}
          <Route path="/dashboard" element={<DashboardRedirect />} />

          {/* ===== PUBLIC / PATIENT / AUTH ROUTES ===== */}
          <Route
            path="*"
            element={
              <>
                <AppNavbar />
                <Routes>
                  {/* Auth Routes (Responsive: desktop clean card, mobile top & bottom nav) */}
                  <Route path="/login"                      element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
                  <Route path="/login/patient"              element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
                  <Route path="/login/doctor"               element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
                  <Route path="/login/hospital"             element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
                  <Route path="/login/agent"                element={<GuestOnlyRoute><AgentLoginPage /></GuestOnlyRoute>} />
                  <Route path="/agent/login"                element={<GuestOnlyRoute><AgentLoginPage /></GuestOnlyRoute>} />
                  <Route path="/agent-login"                element={<GuestOnlyRoute><AgentLoginPage /></GuestOnlyRoute>} />
                  <Route path="/login/choice"               element={<GuestOnlyRoute><LoginChoicePage /></GuestOnlyRoute>} />

                  <Route path="/join"                       element={<JoinPartnerLandingPage />} />
                  <Route path="/partner/:agentCode"         element={<JoinPartnerLandingPage />} />
                  <Route path="/register"                   element={<RegisterPage />} />
                  <Route path="/register/patient"           element={<RegisterPage />} />
                  <Route path="/register/doctor"            element={<RegisterPage />} />
                  <Route path="/register/hospital"          element={<RegisterPage />} />
                  <Route path="/register/agent"             element={<AgentCareerPortalPage defaultTab="apply" />} />
                  <Route path="/careers"                    element={<CareerLandingPage />} />
                  <Route path="/career"                     element={<CareerLandingPage />} />
                  <Route path="/careers/agent"              element={<AgentCareerPortalPage defaultTab="apply" />} />
                  <Route path="/careers/agent/track"        element={<AgentCareerPortalPage defaultTab="track" />} />
                  <Route path="/register/choice"            element={<RegistrationChoicePage />} />
                  <Route path="/register/doctor/verify"     element={<OtpVerificationPage />} />
                  <Route path="/register/hospital/verify"   element={<OtpVerificationPage />} />
                  <Route path="/register/patient/verify"    element={<OtpVerificationPage />} />

                  <Route path="/pending-verification"       element={<PendingVerificationPage />} />
                  <Route path="/account-pending"            element={<PendingVerificationPage />} />
                  <Route path="/forgot-password"            element={<ForgotPasswordPage />} />
                  <Route path="/reset-password"             element={<ResetPasswordPage />} />

                  <Route path="/"           element={<HomePage />} />
                  <Route path="/doctors"    element={<DoctorsPage />} />
                  <Route path="/doctors/:district/:upazila/:slug" element={<DoctorDetailPage />} />
                  <Route path="/doctors/:district/:upazila" element={<DoctorsPage />} />
                  <Route path="/doctors/:district" element={<DoctorsPage />} />
                  <Route path="/doctors/:id" element={<DoctorDetailPage />} />
                  <Route path="/hospitals"  element={<HospitalsPage />} />
                  <Route path="/hospitals/:district/:upazila/:slug" element={<HospitalDetailPage />} />
                  <Route path="/hospitals/:district/:upazila" element={<HospitalsPage />} />
                  <Route path="/hospitals/:district" element={<HospitalsPage />} />
                  <Route path="/hospitals/:id" element={<HospitalDetailPage />} />
                  <Route path="/specialties" element={<SpecialtiesPage />} />
                  <Route path="/specialties/:slug/:district/:upazila" element={<SpecialtyDetailPage />} />
                  <Route path="/specialties/:slug/:district" element={<SpecialtyDetailPage />} />
                  <Route path="/specialties/:slug" element={<SpecialtyDetailPage />} />
                  <Route path="/search"      element={<SearchPage />} />
                  <Route path="/quick-appointment" element={<QuickAppointmentPage />} />
                  <Route path="/book-appointment"  element={<QuickAppointmentPage />} />

                  <Route path="/top-10-doctors" element={<TopDoctorsPage />} />
                  <Route path="/top-10-hospitals" element={<TopHospitalsPage />} />
                  
                  <Route path="/services"        element={<ServicesPage />} />
                  <Route path="/services/:id"    element={<ServiceDetailPage />} />
                  <Route path="/contact"         element={<ContactPage />} />
                  <Route path="/blood-donors"    element={<BloodDonorsPage />} />
                  <Route path="/blood-donors/register" element={<ProtectedRoute><BloodDonorRegisterPage /></ProtectedRoute>} />
                  <Route path="/pharmacies"      element={<PharmacyListPage />} />
                  <Route path="/pharmacy-register" element={<ProtectedRoute><PharmacyRegisterPage /></ProtectedRoute>} />
                  <Route path="/ambulances"      element={<AmbulancesPage />} />
                  <Route path="/ambulance-register" element={<ProtectedRoute><AmbulanceRegisterPage /></ProtectedRoute>} />
                  
                  {/* Info Routes */}
                  <Route path="/about"           element={<AboutPage />} />
                  <Route path="/legal"           element={<LegalPage />} />
                  <Route path="/support"         element={<SupportPage />} />
                  <Route path="/register-doctor"   element={<DoctorInfoPage />} />
                  <Route path="/register-hospital" element={<HospitalInfoPage />} />
                  <Route path="/packages"          element={<PublicPackagesPage />} />
                  <Route path="/pricing"           element={<PublicPackagesPage />} />
                  <Route path="/register-patient"  element={<PatientInfoPage />} />
                  <Route path="/register-paitent"  element={<PatientInfoPage />} />

                  <Route path="/book-appointment" element={<BookAppointmentPage />} />
                  <Route path="/book-appointment/:doctorId" element={<BookAppointmentPage />} />
                  <Route path="/my-appointments"      element={<ProtectedRoute><MyAppointmentsPage /></ProtectedRoute>} />
                  <Route path="/my-appointments/:id"  element={<ProtectedRoute><AppointmentTicketPage /></ProtectedRoute>} />
                  <Route path="/appointment-ticket/:id" element={<ProtectedRoute><AppointmentTicketPage /></ProtectedRoute>} />
                  <Route path="/prescriptions/view/:id" element={<ProtectedRoute><PrescriptionViewPage /></ProtectedRoute>} />
                  <Route path="/rx/view/:id"            element={<PrescriptionVerifyPage />} />
                  <Route path="/rx/verify/:id"          element={<PrescriptionVerifyPage />} />
                  <Route path="/profile"              element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                  <Route path="/notifications"        element={<ProtectedRoute><div className="page-wrapper" style={{ paddingBottom: 90 }}><div className="container py-3 py-md-4" style={{ maxWidth: 980 }}><NotificationsPage /></div></div></ProtectedRoute>} />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
                <Footer />
                <BackToTop />
                <FloatingBottomNav />
              </>
            }
          />
        </Routes>
        <GlobalDialog />
        <Toaster 
          position="top-right" 
          containerStyle={{ zIndex: 999999 }}
          toastOptions={{ 
            duration: 3500,
            style: {
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '600',
              boxShadow: '0 10px 25px rgba(0,0,0,0.12)'
            },
            success: {
              iconTheme: {
                primary: '#00B875',
                secondary: '#ffffff'
              }
            },
            error: {
              iconTheme: {
                primary: '#EF4444',
                secondary: '#ffffff'
              }
            }
          }} 
        />
      </Suspense>
    </ErrorBoundary>
  )
}

export default App
