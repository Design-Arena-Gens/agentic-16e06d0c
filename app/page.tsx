import dynamic from "next/dynamic";

const ParkStudio = dynamic(() => import("../components/ParkStudio"), { ssr: false });

export default function Page() {
  return (
    <main className="container">
      <div className="header">
        <h1 className="title">Video di Taman</h1>
        <p className="sub">Buat animasi taman dan rekam menjadi video WebM.</p>
      </div>
      <div className="card">
        <ParkStudio />
      </div>
      <p className="footer">Tip: Anda dapat memilih durasi dan kualitas frame rate.</p>
    </main>
  );
}
