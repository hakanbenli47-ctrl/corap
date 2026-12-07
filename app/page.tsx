// Oyunun kendisi public/oyun/ klasöründe duran bağımsız bir HTML/JS uygulamasıdır.
// Bu sayfa onu tam ekran gösterir.
export default function Home() {
  return (
    <iframe
      src="/oyun/index.html"
      title="Futbol Fetih Çarkı"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        border: "none",
        background: "#08111e",
      }}
    />
  );
}
