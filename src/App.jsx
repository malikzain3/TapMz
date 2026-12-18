import { useEffect, useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import ProductCatalog from "./components/ProductCatalog.jsx";
import CustomizationShowcase from "./components/CustomizationShowcase.jsx";
import HowItWorks from "./components/HowItWorks.jsx";
import TrustSection from "./components/TrustSection.jsx";
import OrderBuilder from "./components/OrderBuilder.jsx";
import OrderTrackPage from "./components/OrderTrackPage.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import Footer from "./components/Footer.jsx";
import WhatsAppFab from "./components/WhatsAppFab.jsx";
import Loader from "./components/Loader.jsx";
import NotFound from "./components/NotFound.jsx";
import { useRoute, navigate } from "./lib/router.js";
import { useCheckoutState } from "./lib/useCheckoutState.js";

export default function App() {
  const route = useRoute();
  // Cart + wizard state lives here so it survives leaving /customize.
  const checkout = useCheckoutState();
  const [loading, setLoading] = useState(true);

  // Branded splash on first paint.
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 850);
    return () => clearTimeout(t);
  }, []);

  // Event-based navigation (used by buttons across the site) delegates to the router.
  useEffect(() => {
    const goBuilder = (e) => navigate("builder", e.detail?.productId || null);
    const goHome = () => navigate("home");
    window.addEventListener("tapmz:open-builder", goBuilder);
    window.addEventListener("tapmz:go-home", goHome);
    return () => {
      window.removeEventListener("tapmz:open-builder", goBuilder);
      window.removeEventListener("tapmz:go-home", goHome);
    };
  }, []);

  const isDistractionFree =
    route.view === "builder" ||
    route.view === "track" ||
    route.view === "admin" ||
    route.view === "not-found";

  return (
    <div className="min-h-screen bg-matte text-white">
      <Loader show={loading} />
      {/* Distraction-free: no site header, footer or floating chat on
          customize / checkout / track / admin / 404. */}
      {!isDistractionFree && <Navbar view={route.view} />}
      {route.view === "track" ? (
        <main key="track" className="animate-fade-in">
          <OrderTrackPage initialId={route.id} />
        </main>
      ) : route.view === "admin" ? (
        <main key="admin" className="animate-fade-in">
          <AdminDashboard />
        </main>
      ) : route.view === "not-found" ? (
        <main key="not-found" className="animate-fade-in">
          <NotFound />
        </main>
      ) : !isDistractionFree ? (
        <main key="home" className="animate-fade-in">
          <Hero />
          <ProductCatalog />
          <CustomizationShowcase />
          <HowItWorks />
          <TrustSection />
        </main>
      ) : (
        <main key="builder" className="animate-fade-in">
          <OrderBuilder preselect={route.card} checkout={checkout} />
        </main>
      )}
      {!isDistractionFree && <Footer />}
      {!isDistractionFree && <WhatsAppFab />}
    </div>
  );
}
