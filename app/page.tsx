import ScrapDashboard from "./components/ScrapDashboard";

export const metadata = {
  title: "Scrap MIS Dashboard",
  description: "Real-time management information system for scrap data tracking.",
};

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      <ScrapDashboard />
    </main>
  );
}
