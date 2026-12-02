import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-white">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
        <img src="/logo.jpg" alt="TablePe" className="w-20 h-20 rounded-2xl mx-auto shadow-lg" />
        <h1 className="text-3xl font-extrabold">TablePe</h1>
        <p className="text-sm text-slate-300">
          हॉटेल व रेस्टॉरंटसाठी स्मार्ट QR ऑर्डरिंग आणि रिअल-टाइम मॅनेजमेंट प्लॅटफॉर्म.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link href="/menu/swaad/Table%205" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-sm">
            🍽️ Order Menu (Demo)
          </Link>
          <Link href="/dashboard" className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-3 px-4 rounded-xl text-sm">
            📊 Hotel Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
